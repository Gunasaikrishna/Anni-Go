import React, { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../theme';
import { Order } from '../types';

/**
 * Live-tracking map (drawn locally, no API key needed).
 *
 * TO USE GOOGLE MAPS: npm i react-native-maps, add your key to AndroidManifest:
 *   <meta-data android:name="com.google.android.geo.API_KEY" android:value="YOUR_KEY"/>
 * then render <MapView provider={PROVIDER_GOOGLE}> with <Marker> for store / home /
 * rider and a <Polyline> for the route. Rider lat/lng arrives from
 * the backend (rider app POSTs /rider/location every 5-10s; customer subscribes via socket).
 * Keep this component as a fallback while the map loads, so the screen never shows blank.
 */

const W = 360;
const H = 240;
// route: store (top-left) -> home (bottom-right) along roads
const ROUTE: [number, number][] = [
  [62, 58], [62, 112], [150, 112], [150, 168], [250, 168], [250, 196], [300, 196],
];

function segLengths() {
  const lens: number[] = [];
  for (let i = 1; i < ROUTE.length; i++) {
    const [x1, y1] = ROUTE[i - 1];
    const [x2, y2] = ROUTE[i];
    lens.push(Math.hypot(x2 - x1, y2 - y1));
  }
  return lens;
}
const LENS = segLengths();
const TOTAL = LENS.reduce((a, b) => a + b, 0);

function pointAt(t: number): [number, number] {
  let d = Math.min(Math.max(t, 0), 1) * TOTAL;
  for (let i = 0; i < LENS.length; i++) {
    if (d <= LENS[i]) {
      const f = d / LENS[i];
      const [x1, y1] = ROUTE[i];
      const [x2, y2] = ROUTE[i + 1];
      return [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
    }
    d -= LENS[i];
  }
  return ROUTE[ROUTE.length - 1];
}

/** where the rider is (0 = at store, 1 = at customer) based on order status + time */
export function riderProgress(o: Order, now = Date.now()) {
  const at = (s: string) => o.timeline.find(t => t.status === s)?.at;
  if (o.status === 'delivered') return 1;
  if (o.status === 'picked_up') {
    const start = at('picked_up') ?? now;
    const etaMs = Math.max(4, o.distanceKm * 4) * 60000; // ~4 min per km
    return Math.min(0.95, (now - start) / etaMs);
  }
  return 0;
}

/** rider approaching store before pickup: starts off-route and moves toward store */
function approachPoint(o: Order, now: number): [number, number] {
  const start = o.timeline.find(t => t.status === 'rider_assigned')?.at ?? now;
  const f = Math.min(1, (now - start) / (6 * 60000));
  const from: [number, number] = [20, 200];
  const [sx, sy] = ROUTE[0];
  return [from[0] + (sx - from[0]) * f, from[1] + (sy - from[1]) * f];
}

function TrackingMap({ order, height = 240 }: { order: Order; height?: number }) {
  const [now, setNow] = useState(Date.now());
  const live = order.status === 'picked_up' || order.status === 'rider_assigned';
  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setNow(Date.now()), 2000);
    return () => clearInterval(t);
  }, [live]);

  const showRider = !!order.riderId && ['rider_assigned', 'picked_up', 'delivered'].includes(order.status);
  const p = riderProgress(order, now);
  const [rx, ry] = order.status === 'rider_assigned' ? approachPoint(order, now) : pointAt(p);

  const routeD = useMemo(() => 'M' + ROUTE.map(([x, y]) => `${x} ${y}`).join(' L'), []);
  const doneD = useMemo(() => {
    if (order.status !== 'picked_up' && order.status !== 'delivered') return '';
    const pts: [number, number][] = [];
    let d = p * TOTAL;
    pts.push(ROUTE[0]);
    for (let i = 0; i < LENS.length && d > 0; i++) {
      if (d >= LENS[i]) {
        pts.push(ROUTE[i + 1]);
        d -= LENS[i];
      } else {
        pts.push(pointAt(p));
        d = 0;
      }
    }
    return 'M' + pts.map(([x, y]) => `${x} ${y}`).join(' L');
  }, [order.status, p]);

  return (
    <View style={[styles.wrap, { height }]}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <Rect x={0} y={0} width={W} height={H} fill="#EEF3EF" />
        {/* blocks */}
        {[
          [80, 10, 60, 90], [170, 10, 70, 88], [262, 10, 90, 70], [10, 130, 125, 50], [170, 128, 65, 30],
          [270, 92, 82, 62], [10, 200, 125, 40], [170, 186, 65, 54], [318, 214, 40, 26],
        ].map(([x, y, w, h], i) => (
          <Rect key={i} x={x} y={y} width={w} height={h} rx={6} fill={i % 3 === 0 ? '#DCEBDD' : '#E3E9E5'} />
        ))}
        {/* park + lake */}
        <Rect x={270} y={20} width={70} height={48} rx={10} fill="#CDE7CF" />
        <Path d="M180 200 q20 -14 40 0 q16 12 0 26 q-22 12 -40 0 q-14 -12 0 -26z" fill="#CFE3F5" />
        {/* roads */}
        {['M0 112 H360', 'M0 168 H360', 'M62 0 V240', 'M150 0 V240', 'M250 0 V240', 'M0 58 H360', 'M250 196 H360'].map(d => (
          <Path key={d} d={d} stroke="#FFFFFF" strokeWidth={10} strokeLinecap="round" />
        ))}
        {/* route */}
        <Path d={routeD} stroke={colors.primary} strokeOpacity={0.25} strokeWidth={6} fill="none" strokeLinejoin="round" strokeDasharray="1 9" strokeLinecap="round" />
        {doneD ? <Path d={doneD} stroke={colors.primary} strokeWidth={5} fill="none" strokeLinejoin="round" strokeLinecap="round" /> : null}
        {/* store */}
        <G>
          <Circle cx={62} cy={58} r={15} fill={colors.white} stroke={colors.accent} strokeWidth={3} />
          <SvgText x={62} y={63} fontSize={14} textAnchor="middle">{order.storeEmoji}</SvgText>
          <Rect x={30} y={28} width={64} height={14} rx={7} fill={colors.primaryDark} />
          <SvgText x={62} y={38} fontSize={8} fill="#fff" fontFamily={fonts.semibold} textAnchor="middle">STORE</SvgText>
        </G>
        {/* home */}
        <G>
          <Circle cx={300} cy={196} r={20} fill={colors.primary} fillOpacity={0.12} />
          <Circle cx={300} cy={196} r={13} fill={colors.primary} />
          <SvgText x={300} y={201} fontSize={13} textAnchor="middle">🏠</SvgText>
        </G>
        {/* rider */}
        {showRider ? (
          <G>
            <Circle cx={rx} cy={ry} r={20} fill={colors.accent} fillOpacity={0.25} />
            <Circle cx={rx} cy={ry} r={14} fill={colors.accent} stroke="#fff" strokeWidth={2.5} />
            <SvgText x={rx} y={ry + 5} fontSize={13} textAnchor="middle">🛵</SvgText>
          </G>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { width: '100%', overflow: 'hidden', backgroundColor: '#EEF3EF' } });

export default memo(TrackingMap);
