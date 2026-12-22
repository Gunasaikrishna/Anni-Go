import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Avatar, Badge, Button, Card, Icon, Row, Screen, StatCard, StatusPill, Toggle,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { setRiderOnline } from '../../store/slices/partnersSlice';
import { colors, layout, radius, shadow, spacing } from '../../theme';
import { formatINR } from '../../utils/format';
import { isToday, lastAt, selectActiveRiderOrder, selectDeliveredRiderOrders, useMeRider, useMyWallet } from './shared';

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** Pulsing radar rings — native driver, runs only while online. */
function Radar({ active }: { active: boolean }) {
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      a.setValue(0);
      b.setValue(0);
      return;
    }
    const mk = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 1800, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      );
    const l1 = mk(a, 0);
    const l2 = mk(b, 900);
    l1.start();
    l2.start();
    return () => {
      l1.stop();
      l2.stop();
    };
  }, [active, a, b]);
  const ring = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
    transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 2.2] }) }],
  });
  return (
    <View style={styles.radar}>
      {active ? (
        <>
          <Animated.View style={[styles.ring, ring(a)]} />
          <Animated.View style={[styles.ring, ring(b)]} />
        </>
      ) : null}
      <View style={[styles.radarCore, { backgroundColor: active ? colors.accent : 'rgba(255,255,255,0.18)' }]}>
        <Icon name={active ? 'moped' : 'power-sleep'} size={30} color={active ? colors.primaryDark : colors.white} />
      </View>
    </View>
  );
}

export default function RiderHome() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const rider = useMeRider();
  const active = useAppSelector(selectActiveRiderOrder);
  const delivered = useAppSelector(selectDeliveredRiderOrders);
  const wallet = useMyWallet();
  const online = !!rider?.online;

  const today = useMemo(() => {
    const list = delivered.filter(o => isToday(lastAt(o)));
    return { count: list.length, earnings: list.reduce((a, o) => a + o.pricing.riderPayout, 0) };
  }, [delivered]);

  const toggle = (v: boolean) => rider && dispatch(setRiderOnline({ riderId: rider.id, online: v })); // TODO: PUT /rider/status

  return (
    <Screen bg={colors.bg} barColor={online ? colors.primary : '#3B4A45'} light>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { backgroundColor: online ? colors.primary : '#3B4A45' }]}>
          <Row between>
            <Row style={styles.flex}>
              <Avatar name={rider?.name ?? 'Rider'} color={colors.accent} size={42} />
              <View style={styles.heroName}>
                <AppText variant="caption" color="rgba(255,255,255,0.75)">
                  {greeting()},
                </AppText>
                <AppText variant="h3" color={colors.white} numberOfLines={1}>
                  {rider?.name.split(' ')[0] ?? 'Partner'}
                </AppText>
              </View>
            </Row>
            <Badge label={rider?.id ?? ''} color={colors.white} bg="rgba(255,255,255,0.15)" icon="card-account-details-outline" />
          </Row>

          <View style={styles.statusBox}>
            <Radar active={online} />
            <AppText variant="h2" color={colors.white} align="center" style={styles.statusTitle}>
              {online ? "You're online" : "You're offline"}
            </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.8)" align="center">
              {online
                ? active
                  ? 'Finish your current delivery to get the next one'
                  : 'Waiting for orders near ' + (rider?.area ?? 'you')
                : 'Go online to start receiving orders'}
            </AppText>
            <Pressable onPress={() => toggle(!online)} style={[styles.toggleRow, online && styles.toggleRowOn]}>
              <AppText variant="title" color={online ? colors.primaryDark : colors.white} style={styles.flex}>
                {online ? 'ONLINE' : 'GO ONLINE'}
              </AppText>
              <Toggle value={online} onChange={toggle} activeColor={colors.primary} width={54} />
            </Pressable>
          </View>
        </View>

        <View style={styles.body}>
          {active ? (
            <Card onPress={() => nav.navigate('RiderDelivery', { orderId: active.id })} style={styles.active}>
              <Row between>
                <AppText variant="caption" weight="semibold" color={colors.primary}>
                  CURRENT DELIVERY
                </AppText>
                <StatusPill status={active.status} />
              </Row>
              <Row style={styles.route}>
                <View style={styles.routeRail}>
                  <View style={[styles.routeDot, { backgroundColor: colors.accent }]} />
                  <View style={styles.routeLine} />
                  <View style={[styles.routeDot, { backgroundColor: colors.primary }]} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="title" numberOfLines={1}>
                    {active.storeEmoji} {active.storeName}
                  </AppText>
                  <AppText variant="small" color={colors.muted}>
                    Pickup · {active.storeArea}
                  </AppText>
                  <View style={styles.routeGap} />
                  <AppText variant="title" numberOfLines={1}>
                    {active.customerName.split(' ')[0]} · {active.address.area}
                  </AppText>
                  <AppText variant="small" color={colors.muted}>
                    Drop · {active.distanceKm.toFixed(1)} km
                  </AppText>
                </View>
              </Row>
              <Row between style={styles.activeFoot}>
                <AppText variant="title" color={colors.success}>
                  Earn {formatINR(active.pricing.riderPayout)}
                </AppText>
                {active.paymentMethod === 'cod' ? (
                  <Badge label={`Collect ${formatINR(active.pricing.total)}`} icon="cash" color={colors.accentDark} bg={colors.accentLight} />
                ) : (
                  <Badge label="Prepaid" icon="check-decagram" color={colors.success} bg={colors.successLight} />
                )}
              </Row>
              <Button title="Open delivery" iconRight="arrow-right" onPress={() => nav.navigate('RiderDelivery', { orderId: active.id })} style={styles.mt12} />
            </Card>
          ) : online ? (
            <Card style={styles.searching}>
              <Icon name="map-search-outline" size={28} color={colors.primary} />
              <View style={styles.searchText}>
                <AppText variant="title">Searching for orders near you</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Keep the app open. New requests pop up here with a 30-second timer.
                </AppText>
              </View>
            </Card>
          ) : null}

          {wallet.codHeld > 0 ? (
            <Card style={styles.cod} onPress={() => nav.navigate('PayDues')}>
              <Row>
                <View style={styles.codIcon}>
                  <Icon name="cash-multiple" size={22} color={colors.accentDark} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="title">Cash in hand: {formatINR(wallet.codHeld)}</AppText>
                  <AppText variant="small" color={colors.textSecondary}>
                    COD cash belongs to AnniGo. Deposit via QR.
                  </AppText>
                </View>
                <Button title="Pay now" size="sm" variant="accent" full={false} onPress={() => nav.navigate('PayDues')} />
              </Row>
            </Card>
          ) : null}

          <AppText variant="h3" style={styles.sectionTitle}>
            Today
          </AppText>
          <Row style={styles.statsRow}>
            <StatCard label="Deliveries" value={String(today.count)} icon="package-variant-closed-check" />
            <StatCard label="Earnings" value={formatINR(today.earnings)} icon="cash-plus" color={colors.success} bg={colors.successLight} />
          </Row>
          <Row style={styles.statsRow}>
            <StatCard label="Online hours" value={online ? '3h 20m' : '0h 00m'} icon="clock-outline" color={colors.info} bg={colors.infoLight} />
            <StatCard label="Rating" value={(rider?.rating ?? 0).toFixed(1) + ' ★'} icon="star-outline" color={colors.accentDark} bg={colors.accentLight} />
          </Row>

          <Card style={styles.tip}>
            <Row>
              <Icon name="lightbulb-on-outline" size={20} color={colors.primary} />
              <AppText variant="caption" color={colors.textSecondary} style={styles.tipText}>
                Peak hours 12–3 PM & 7–11 PM bring more orders and ₹10 extra per delivery.
              </AppText>
            </Row>
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mt12: { marginTop: 12 },
  content: { paddingBottom: 32 },
  hero: {
    paddingHorizontal: layout.hPad, paddingTop: 10, paddingBottom: 22,
    borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl,
  },
  heroName: { marginLeft: 12, flex: 1 },
  statusBox: { alignItems: 'center', marginTop: 16 },
  statusTitle: { marginTop: 8 },
  radar: { width: 120, height: 120, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: 70, height: 70, borderRadius: 35, backgroundColor: colors.accent },
  radarCore: { width: 70, height: 70, borderRadius: 35, alignItems: 'center', justifyContent: 'center' },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', alignSelf: 'stretch', marginTop: 18, paddingHorizontal: 18, paddingVertical: 12,
    borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.12)',
  },
  toggleRowOn: { backgroundColor: colors.accent },
  body: { paddingHorizontal: layout.hPad, marginTop: spacing.lg },
  active: { borderWidth: 1.5, borderColor: colors.primary, marginBottom: spacing.md },
  route: { marginTop: 12, alignItems: 'stretch' },
  routeRail: { width: 18, alignItems: 'center', paddingVertical: 6, marginRight: 10 },
  routeDot: { width: 10, height: 10, borderRadius: 5 },
  routeLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 2 },
  routeGap: { height: 10 },
  activeFoot: { marginTop: 12 },
  searching: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  searchText: { flex: 1, marginLeft: 12 },
  cod: { marginBottom: spacing.md, backgroundColor: colors.accentLight, ...shadow(0) },
  codIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginRight: 10,
  },
  sectionTitle: { marginTop: 6, marginBottom: 10 },
  statsRow: { gap: 12, marginBottom: 12 },
  tip: { backgroundColor: colors.primarySoft, ...shadow(0) },
  tipText: { flex: 1, marginLeft: 10 },
});
