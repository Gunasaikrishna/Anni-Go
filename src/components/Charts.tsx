import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Rect, Text as SvgText } from 'react-native-svg';
import { colors, fonts } from '../theme';
import AppText from './AppText';

/** Simple vertical bar chart (no chart library = small bundle, instant render). */
export const BarChart = memo(
  ({ data, width, height = 170, color = colors.primary, highlightLast = true, format = (n: number) => String(n) }: {
    data: { label: string; value: number }[]; width: number; height?: number; color?: string;
    highlightLast?: boolean; format?: (n: number) => string;
  }) => {
    const padTop = 22;
    const padBottom = 22;
    const max = Math.max(...data.map(d => d.value), 1);
    const slot = width / data.length;
    const barW = Math.min(28, slot * 0.55);
    const chartH = height - padTop - padBottom;
    return (
      <Svg width={width} height={height}>
        {[0.25, 0.5, 0.75, 1].map(f => (
          <Line key={f} x1={0} x2={width} y1={padTop + chartH * (1 - f)} y2={padTop + chartH * (1 - f)} stroke={colors.divider} strokeWidth={1} />
        ))}
        {data.map((d, i) => {
          const h = Math.max(3, (d.value / max) * chartH);
          const x = i * slot + (slot - barW) / 2;
          const y = padTop + chartH - h;
          const hl = highlightLast && i === data.length - 1;
          return (
            <G key={d.label}>
              <Rect x={x} y={y} width={barW} height={h} rx={6} fill={hl ? colors.accent : color} opacity={hl ? 1 : 0.85} />
              <SvgText x={x + barW / 2} y={y - 6} fontSize={9} fontFamily={fonts.medium} fill={colors.textSecondary} textAnchor="middle">
                {format(d.value)}
              </SvgText>
              <SvgText x={x + barW / 2} y={height - 6} fontSize={10} fontFamily={fonts.medium} fill={colors.muted} textAnchor="middle">
                {d.label}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    );
  },
);

/** Donut chart with legend */
export const Donut = memo(
  ({ data, size = 130, thickness = 18 }: {
    data: { label: string; value: number; color: string }[]; size?: number; thickness?: number;
  }) => {
    const total = data.reduce((a, d) => a + d.value, 0) || 1;
    const r = (size - thickness) / 2;
    const c = 2 * Math.PI * r;
    let offset = 0;
    return (
      <View style={styles.donutRow}>
        <Svg width={size} height={size}>
          <G rotation={-90} origin={`${size / 2}, ${size / 2}`}>
            <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.divider} strokeWidth={thickness} fill="none" />
            {data.map(d => {
              const len = (d.value / total) * c;
              const el = (
                <Circle
                  key={d.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  stroke={d.color}
                  strokeWidth={thickness}
                  fill="none"
                  strokeDasharray={`${Math.max(0, len - 2)} ${c}`}
                  strokeDashoffset={-offset}
                />
              );
              offset += len;
              return el;
            })}
          </G>
        </Svg>
        <View style={styles.legend}>
          {data.map(d => (
            <View key={d.label} style={styles.legendRow}>
              <View style={[styles.dot, { backgroundColor: d.color }]} />
              <AppText variant="caption" color={colors.textSecondary} style={styles.legendLabel}>
                {d.label}
              </AppText>
              <AppText variant="caption" weight="semibold">
                {Math.round((d.value / total) * 100)}%
              </AppText>
            </View>
          ))}
        </View>
      </View>
    );
  },
);

/** Horizontal progress bar list (areas, top vendors) */
export const HBar = memo(({ label, value, max, right, color = colors.primary }: {
  label: string; value: number; max: number; right: string; color?: string;
}) => (
  <View style={styles.hbar}>
    <View style={styles.hbarHead}>
      <AppText variant="caption" weight="medium">
        {label}
      </AppText>
      <AppText variant="caption" weight="semibold" color={colors.textSecondary}>
        {right}
      </AppText>
    </View>
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.max(4, (value / (max || 1)) * 100)}%`, backgroundColor: color }]} />
    </View>
  </View>
));

const styles = StyleSheet.create({
  donutRow: { flexDirection: 'row', alignItems: 'center' },
  legend: { flex: 1, marginLeft: 18 },
  legendRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 5 },
  legendLabel: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  hbar: { marginBottom: 12 },
  hbarHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.divider, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
});
