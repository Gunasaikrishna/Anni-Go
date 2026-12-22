import { createSelector } from '@reduxjs/toolkit';
import { useNavigation } from '@react-navigation/native';
import React, { memo, useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, BarChart, Card, Donut, EmojiTile, HBar, Icon, Row, Screen, SectionHeader, Segmented, StatCard, StatusPill,
} from '../../components';
import { ADMIN_ANALYTICS } from '../../data/orders';
import { RootState, useAppSelector } from '../../store';
import { formatINR } from '../../services/pricing';
import { colors, layout, radius } from '../../theme';
import { Order } from '../../types';
import { formatDate, timeAgo } from '../../utils/format';
import { CATEGORY_COLORS, isLive, selectTodayStats, useColumns } from './helpers';

const selectLiveFeed = createSelector([(s: RootState) => s.orders.list], orders => orders.filter(isLive).slice(0, 5));

const selectAlerts = createSelector(
  [(s: RootState) => s.orders.list, (s: RootState) => s.partners.vendors, (s: RootState) => s.partners.riders, (s: RootState) => s.partners.wallet],
  (orders, vendors, riders, wallet) => {
    const codByRider: Record<string, number> = {};
    for (const t of wallet) {
      if (t.type === 'cod_collected') codByRider[t.riderId] = (codByRider[t.riderId] ?? 0) + t.amount;
      if (t.type === 'cod_deposit') codByRider[t.riderId] = (codByRider[t.riderId] ?? 0) - t.amount;
    }
    // include historical sample balances for riders without live wallet history
    for (const r of ADMIN_ANALYTICS.pendingPayouts.riders) {
      if (codByRider[r.id] === undefined) codByRider[r.id] = r.codHeld;
    }
    return {
      noRiders: orders.filter(o => o.status === 'packed' && o.dispatch.state === 'no_riders').length,
      findingRider: orders.filter(o => o.status === 'packed').length,
      pendingVendors: vendors.filter(v => v.status === 'pending').length,
      pendingRiders: riders.filter(r => r.status === 'pending').length,
      codOwed: Object.values(codByRider).filter(v => v > 1000).length,
    };
  },
);

const selectRiderCounts = createSelector([(s: RootState) => s.partners.riders], riders => ({
  online: riders.filter(r => r.online && r.status === 'approved').length,
  total: riders.filter(r => r.status === 'approved').length,
}));

const FeedRow = memo(({ o, onPress }: { o: Order; onPress: () => void }) => (
  <Pressable onPress={onPress} style={styles.feedRow} android_ripple={{ color: colors.primaryLight }}>
    <EmojiTile emoji={o.storeEmoji} size={42} />
    <View style={styles.flex}>
      <AppText variant="title" numberOfLines={1}>
        {o.storeName}
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
        #{o.id} · {o.address.area} · {timeAgo(o.createdAt)}
      </AppText>
      <StatusPill status={o.status} style={styles.feedPill} />
    </View>
    <AppText variant="title" weight="bold">
      {formatINR(o.pricing.total)}
    </AppText>
  </Pressable>
));

function AlertRow({ icon, color, bg, text, onPress }: { icon: string; color: string; bg: string; text: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.alertRow}>
      <View style={[styles.alertIcon, { backgroundColor: bg }]}>
        <Icon name={icon} size={18} color={color} />
      </View>
      <AppText variant="body" style={styles.flex}>
        {text}
      </AppText>
      {onPress ? <Icon name="chevron-right" size={20} color={colors.muted} /> : null}
    </Pressable>
  );
}

export default function AdminDashboard() {
  const nav = useNavigation<any>();
  const today = useAppSelector(selectTodayStats);
  const riders = useAppSelector(selectRiderCounts);
  const feed = useAppSelector(selectLiveFeed);
  const alerts = useAppSelector(selectAlerts);
  const cols = useColumns(2);
  const [metric, setMetric] = useState<'gmv' | 'profit' | 'orders'>('gmv');
  const [chartW, setChartW] = useState(0);

  const days = ADMIN_ANALYTICS.last7Days;
  const lastDay = days[days.length - 1];
  const chartData = useMemo(() => days.map(d => ({ label: d.day, value: d[metric] })), [days, metric]);
  const donut = useMemo(
    () => ADMIN_ANALYTICS.categorySplit.map(c => ({ label: c.label, value: c.orders, color: CATEGORY_COLORS[c.key as 'food'] })),
    [],
  );
  const maxArea = Math.max(...ADMIN_ANALYTICS.areas.map(a => a.orders));
  const weekGmv = days.reduce((a, d) => a + d.gmv, 0);
  const weekProfit = days.reduce((a, d) => a + d.profit, 0);

  const kpis = [
    { label: 'Orders today', value: String(lastDay.orders + today.orders), icon: 'receipt-text-outline', color: colors.info, bg: colors.infoLight, delta: '+8% vs last week' },
    { label: 'GMV today', value: formatINR(lastDay.gmv + today.gmv), icon: 'cash-multiple', color: colors.primary, bg: colors.primaryLight, delta: '+11%' },
    { label: 'Profit today', value: formatINR(lastDay.profit + today.profit), icon: 'trending-up', color: colors.success, bg: colors.successLight, delta: '+6%' },
    { label: 'Riders online', value: `${riders.online} / ${riders.total}`, icon: 'moped', color: colors.accentDark, bg: colors.accentLight },
    { label: 'Live orders', value: String(today.live), icon: 'access-point', color: colors.purple, bg: colors.purpleLight },
    { label: 'Avg delivery', value: '27 min', icon: 'timer-outline', color: colors.warning, bg: colors.warningLight, delta: '-2 min' },
  ];

  const hasAlerts = alerts.noRiders + alerts.pendingVendors + alerts.pendingRiders + alerts.codOwed + alerts.findingRider > 0;

  return (
    <Screen bg={colors.bg} barColor={colors.primary} light>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={styles.hero}>
          <Row between>
            <View style={styles.flex}>
              <AppText variant="caption" color="rgba(255,255,255,0.75)">
                {formatDate(Date.now())} · Hyderabad
              </AppText>
              <AppText variant="h2" color={colors.white}>
                AnniGo Admin
              </AppText>
            </View>
            <Image source={require('../../assets/images/icon.png')} style={styles.logo} fadeDuration={0} />
          </Row>
          <Row style={styles.heroStats}>
            <View style={styles.flex}>
              <AppText variant="small" color="rgba(255,255,255,0.7)">
                7-DAY GMV
              </AppText>
              <AppText variant="h3" color={colors.white}>
                {formatINR(weekGmv)}
              </AppText>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.flex}>
              <AppText variant="small" color="rgba(255,255,255,0.7)">
                7-DAY PROFIT
              </AppText>
              <AppText variant="h3" color={colors.accent}>
                {formatINR(weekProfit)}
              </AppText>
            </View>
          </Row>
        </View>

        <View style={styles.body}>
          <View style={styles.grid}>
            {kpis.map(k => (
              <View key={k.label} style={[styles.cell, { width: `${100 / cols}%` }]}>
                <StatCard {...k} style={styles.stat} />
              </View>
            ))}
          </View>

          {hasAlerts ? (
            <>
              <SectionHeader title="Needs attention" />
              <Card padded={false}>
                {alerts.noRiders > 0 ? (
                  <AlertRow icon="moped-outline" color={colors.danger} bg={colors.dangerLight} text={`${alerts.noRiders} order(s) have no rider available`} onPress={() => nav.navigate('AdminOrders')} />
                ) : null}
                {alerts.findingRider > 0 ? (
                  <AlertRow icon="radar" color={colors.purple} bg={colors.purpleLight} text={`${alerts.findingRider} packed order(s) finding a rider`} onPress={() => nav.navigate('AdminOrders')} />
                ) : null}
                {alerts.pendingVendors > 0 ? (
                  <AlertRow icon="storefront-outline" color={colors.info} bg={colors.infoLight} text={`${alerts.pendingVendors} vendor registration(s) to approve`} onPress={() => nav.navigate('AdminPartners')} />
                ) : null}
                {alerts.pendingRiders > 0 ? (
                  <AlertRow icon="card-account-details-outline" color={colors.info} bg={colors.infoLight} text={`${alerts.pendingRiders} rider registration(s) to verify`} onPress={() => nav.navigate('AdminPartners')} />
                ) : null}
                {alerts.codOwed > 0 ? (
                  <AlertRow icon="cash-lock" color={colors.warning} bg={colors.warningLight} text={`${alerts.codOwed} rider(s) holding over ₹1,000 COD cash`} onPress={() => nav.navigate('Payouts')} />
                ) : null}
              </Card>
            </>
          ) : null}

          <SectionHeader title="Last 7 days" />
          <Card>
            <Segmented
              style={styles.segInner}
              value={metric}
              onChange={setMetric}
              options={[
                { key: 'gmv', label: 'GMV' },
                { key: 'profit', label: 'Profit' },
                { key: 'orders', label: 'Orders' },
              ]}
            />
            <View onLayout={e => setChartW(e.nativeEvent.layout.width)}>
              {chartW > 0 ? (
                <BarChart
                  data={chartData}
                  width={chartW}
                  color={metric === 'profit' ? colors.success : colors.primary}
                  format={n => (metric === 'orders' ? String(n) : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))}
                />
              ) : (
                <View style={styles.chartPh} />
              )}
            </View>
          </Card>

          <SectionHeader title="Category split" subtitle="Orders this week" />
          <Card>
            <Donut data={donut} />
            <View style={styles.catRow}>
              {ADMIN_ANALYTICS.categorySplit.map(c => (
                <View key={c.key} style={styles.catCell}>
                  <AppText variant="small" color={colors.textSecondary}>
                    {c.label}
                  </AppText>
                  <AppText variant="title">{formatINR(c.gmv)}</AppText>
                </View>
              ))}
            </View>
          </Card>

          <SectionHeader title="Where orders are placed" subtitle="Top areas this week" />
          <Card>
            {ADMIN_ANALYTICS.areas.map((a, i) => (
              <HBar
                key={a.area}
                label={a.area}
                value={a.orders}
                max={maxArea}
                right={`${a.orders} orders · ${formatINR(a.gmv)}`}
                color={i === 0 ? colors.accent : colors.primary}
              />
            ))}
          </Card>

          <SectionHeader title="Live orders" action="View all" onAction={() => nav.navigate('AdminOrders')} />
          <Card padded={false}>
            {feed.length === 0 ? (
              <AppText variant="body" color={colors.muted} style={styles.emptyFeed}>
                No live orders right now
              </AppText>
            ) : (
              feed.map(o => <FeedRow key={o.id} o={o} onPress={() => nav.navigate('AdminOrderDetail', { orderId: o.id })} />)
            )}
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: 32 },
  hero: { backgroundColor: colors.primary, paddingHorizontal: layout.hPad, paddingTop: 12, paddingBottom: 44, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  logo: { width: 44, height: 44, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  heroStats: { marginTop: 18, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg, padding: 14 },
  heroDivider: { width: 1, alignSelf: 'stretch', backgroundColor: 'rgba(255,255,255,0.2)', marginHorizontal: 14 },
  body: { paddingHorizontal: layout.hPad, marginTop: -28 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  cell: { padding: 5 },
  stat: { flex: 1, minWidth: 0 },
  segInner: { paddingHorizontal: 0, paddingTop: 0 },
  chartPh: { height: 170 },
  catRow: { flexDirection: 'row', marginTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border, paddingTop: 12 },
  catCell: { flex: 1 },
  feedRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  feedPill: { marginTop: 4 },
  emptyFeed: { padding: 20, textAlign: 'center' },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  alertIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
