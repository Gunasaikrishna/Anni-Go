/**
 * Weekly settlements.
 *
 * Going live: use RazorpayX Payouts (or Razorpay Route for split settlements).
 *   Backend: POST /admin/payouts { partnerType, partnerId, amount, weekStart }
 *     -> server calls RazorpayX POST /v1/payouts with the partner's fund_account_id
 *        (bank account or UPI VPA created at registration), mode IMPS/UPI,
 *        purpose "payout", and an idempotency key = partnerId + weekStart.
 *   Webhook payout.processed / payout.reversed updates the status shown here.
 * Rider COD cash: a negative net is collected via the AnniGo UPI QR (rider app > Wallet)
 * or netted off next week's payout automatically.
 */
import React, { memo, useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Avatar, Badge, Button, Card, Chip, EmojiTile, Header, InfoBanner, KV, Row, Screen, Segmented,
} from '../../components';
import { ADMIN_ANALYTICS } from '../../data/orders';
import { RootState, useAppSelector } from '../../store';
import { formatINR } from '../../services/pricing';
import { colors, layout, shadow } from '../../theme';
import { WEEK_MS } from './helpers';
import { createSelector } from '@reduxjs/toolkit';

type Week = 'this' | 'last';

interface VendorPayout { id: string; name: string; emoji: string; amount: number; orders: number }
interface RiderPayout { id: string; name: string; color: string; earnings: number; codHeld: number; net: number }

const selectVendorLive = createSelector(
  [(s: RootState) => s.orders.list],
  orders => {
    const from = Date.now() - WEEK_MS;
    const m: Record<string, { amount: number; orders: number }> = {};
    for (const o of orders) {
      if (o.status !== 'delivered' || o.createdAt < from) continue;
      const e = (m[o.vendorId] ??= { amount: 0, orders: 0 });
      e.amount += o.pricing.vendorPayout;
      e.orders += 1;
    }
    return m;
  },
);

const selectRiderLive = createSelector([(s: RootState) => s.partners.wallet], wallet => {
  const from = Date.now() - WEEK_MS;
  const m: Record<string, { earnings: number; codHeld: number }> = {};
  for (const t of wallet) {
    if (t.at < from) continue;
    const e = (m[t.riderId] ??= { earnings: 0, codHeld: 0 });
    if (t.type === 'earning' || t.type === 'incentive') e.earnings += t.amount;
    if (t.type === 'cod_collected') e.codHeld += t.amount;
    if (t.type === 'cod_deposit') e.codHeld -= t.amount;
  }
  return m;
});

const VendorRow = memo(({ p, paid, onPay }: { p: VendorPayout; paid: boolean; onPay: (p: VendorPayout) => void }) => (
  <Card style={styles.card}>
    <Row>
      <EmojiTile emoji={p.emoji} size={44} />
      <View style={styles.body}>
        <AppText variant="title" numberOfLines={1}>
          {p.name}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          {p.id} · {p.orders} delivered orders
        </AppText>
      </View>
      <AppText variant="h3">{formatINR(p.amount, 0)}</AppText>
    </Row>
    <Row between style={styles.footer}>
      <AppText variant="small" color={colors.muted}>
        Bank · IMPS
      </AppText>
      {paid ? (
        <Badge label="Paid" icon="check-circle" color={colors.success} bg={colors.successLight} />
      ) : (
        <Button title={`Pay ${formatINR(p.amount)}`} size="sm" full={false} onPress={() => onPay(p)} />
      )}
    </Row>
  </Card>
));

const RiderRow = memo(({ p, paid, onSettle }: { p: RiderPayout; paid: boolean; onSettle: (p: RiderPayout) => void }) => {
  const owes = p.net < 0;
  return (
    <Card style={styles.card}>
      <Row>
        <Avatar name={p.name} size={44} color={p.color} />
        <View style={styles.body}>
          <AppText variant="title" numberOfLines={1}>
            {p.name}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {p.id}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="h3" color={owes ? colors.danger : colors.text}>
            {formatINR(Math.abs(p.net))}
          </AppText>
          <AppText variant="small" color={owes ? colors.danger : colors.success}>
            {owes ? 'rider owes AnniGo' : 'payable to rider'}
          </AppText>
        </View>
      </Row>
      <View style={styles.breakup}>
        <KV k="Delivery earnings + incentives" v={formatINR(p.earnings)} />
        <KV k="COD cash held by rider" v={`-${formatINR(p.codHeld)}`} color={p.codHeld > 1000 ? colors.danger : undefined} />
      </View>
      <Row between style={styles.footer}>
        <AppText variant="small" color={colors.muted}>
          {owes ? 'Collect via UPI QR or deduct next week' : 'UPI payout'}
        </AppText>
        {paid ? (
          <Badge label={owes ? 'Collected' : 'Paid'} icon="check-circle" color={colors.success} bg={colors.successLight} />
        ) : (
          <Button
            title={owes ? `Collect ${formatINR(-p.net)}` : `Pay ${formatINR(p.net)}`}
            size="sm"
            variant={owes ? 'accent' : 'primary'}
            full={false}
            onPress={() => onSettle(p)}
          />
        )}
      </Row>
    </Card>
  );
});

export default function Payouts() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<'vendors' | 'riders'>('vendors');
  const [week, setWeek] = useState<Week>('this');
  const [paid, setPaid] = useState<Record<string, boolean>>({});
  const vendorsLive = useAppSelector(selectVendorLive);
  const ridersLive = useAppSelector(selectRiderLive);
  const vendors = useAppSelector(s => s.partners.vendors);
  const stores = useAppSelector(s => s.partners.stores);
  const riders = useAppSelector(s => s.partners.riders);

  const vendorRows = useMemo<VendorPayout[]>(() => {
    const emojiOf = (vendorId: string) => {
      const v = vendors.find(x => x.id === vendorId);
      return stores.find(s => s.id === v?.storeId)?.emoji ?? '🏬';
    };
    if (week === 'last') {
      // sample: last week was fully settled at ~92% of this week's run-rate
      return ADMIN_ANALYTICS.pendingPayouts.vendors.map(v => ({ ...v, emoji: emojiOf(v.id), amount: Math.round(v.amount * 0.92), orders: Math.round(v.orders * 0.92) }));
    }
    const map = new Map<string, VendorPayout>();
    for (const v of ADMIN_ANALYTICS.pendingPayouts.vendors) map.set(v.id, { ...v, emoji: emojiOf(v.id) });
    for (const [id, e] of Object.entries(vendorsLive)) {
      const cur = map.get(id);
      const name = vendors.find(v => v.id === id)?.businessName ?? id;
      map.set(id, {
        id, name, emoji: emojiOf(id),
        amount: Math.round((cur?.amount ?? 0) + e.amount),
        orders: (cur?.orders ?? 0) + e.orders,
      });
    }
    return [...map.values()].sort((a, b) => b.amount - a.amount);
  }, [week, vendorsLive, vendors, stores]);

  const riderRows = useMemo<RiderPayout[]>(() => {
    const colorOf = (id: string) => riders.find(r => r.id === id)?.avatarColor ?? colors.primary;
    return ADMIN_ANALYTICS.pendingPayouts.riders.map(r => {
      const live = week === 'this' ? ridersLive[r.id] : undefined;
      const f = week === 'last' ? 0.9 : 1;
      const earnings = Math.round(r.earnings * f + (live?.earnings ?? 0));
      const codHeld = Math.round(r.codHeld * f + (live?.codHeld ?? 0));
      return { id: r.id, name: r.name, color: colorOf(r.id), earnings, codHeld, net: earnings - codHeld };
    });
  }, [week, ridersLive, riders]);

  const key = (id: string) => `${week}:${id}`;
  const isPaid = (id: string) => week === 'last' || !!paid[key(id)];

  const onPayVendor = useCallback(
    (p: VendorPayout) =>
      Alert.alert('Confirm payout', `Send ${formatINR(p.amount)} to ${p.name}?`, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Pay now', onPress: () => setPaid(m => ({ ...m, [`${week}:${p.id}`]: true })) },
      ]),
    [week],
  );
  const onSettleRider = useCallback(
    (p: RiderPayout) =>
      Alert.alert(
        p.net < 0 ? 'Mark as collected' : 'Confirm payout',
        p.net < 0
          ? `${p.name} has paid ${formatINR(-p.net)} COD cash via the AnniGo UPI QR?`
          : `Send ${formatINR(p.net)} to ${p.name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Confirm', onPress: () => setPaid(m => ({ ...m, [`${week}:${p.id}`]: true })) },
        ],
      ),
    [week],
  );

  const pendingVendors = vendorRows.filter(v => !isPaid(v.id));
  const pendingRiders = riderRows.filter(r => !isPaid(r.id) && r.net > 0);
  const totalDue = tab === 'vendors' ? pendingVendors.reduce((a, v) => a + v.amount, 0) : pendingRiders.reduce((a, r) => a + r.net, 0);
  const toCollect = riderRows.filter(r => !isPaid(r.id) && r.net < 0).reduce((a, r) => a - r.net, 0);

  const payAll = () =>
    Alert.alert('Pay all pending', `Send ${formatINR(totalDue)} to ${tab === 'vendors' ? pendingVendors.length + ' vendors' : pendingRiders.length + ' riders'}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Pay all',
        onPress: () =>
          setPaid(m => {
            const n = { ...m };
            (tab === 'vendors' ? pendingVendors : pendingRiders).forEach(x => (n[`${week}:${x.id}`] = true));
            return n;
          }),
      },
    ]);

  const listHeader = (
    <View>
      <Row style={styles.weeks}>
        <Chip label="This week" icon="calendar-week" active={week === 'this'} onPress={() => setWeek('this')} />
        <Chip label="Last week" icon="calendar-check" active={week === 'last'} onPress={() => setWeek('last')} />
      </Row>
      {week === 'last' ? (
        <InfoBanner icon="check-decagram" text="Last week is fully settled." color={colors.success} bg={colors.successLight} style={styles.banner} />
      ) : tab === 'riders' && toCollect > 0 ? (
        <InfoBanner
          icon="cash-lock"
          text={`${formatINR(toCollect)} COD cash to collect from riders. It is deducted from next week's payout if not paid via QR.`}
          color={colors.accentDark}
          bg={colors.accentLight}
          style={styles.banner}
        />
      ) : null}
    </View>
  );

  return (
    <Screen>
      <Header title="Weekly payouts" subtitle="Settled every Monday" />
      <View>
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { key: 'vendors', label: 'Vendors', icon: 'storefront-outline' },
            { key: 'riders', label: 'Delivery partners', icon: 'moped-outline' },
          ]}
        />
      </View>
      {tab === 'vendors' ? (
        <FlatList
          data={vendorRows}
          keyExtractor={v => v.id}
          ListHeaderComponent={listHeader}
          renderItem={({ item }) => <VendorRow p={item} paid={isPaid(item.id)} onPay={onPayVendor} />}
          contentContainerStyle={styles.list}
          extraData={paid}
        />
      ) : (
        <FlatList
          data={riderRows}
          keyExtractor={r => r.id}
          ListHeaderComponent={listHeader}
          renderItem={({ item }) => <RiderRow p={item} paid={isPaid(item.id)} onSettle={onSettleRider} />}
          contentContainerStyle={styles.list}
          extraData={paid}
        />
      )}
      {week === 'this' && totalDue > 0 ? (
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.flex}>
            <AppText variant="caption" color={colors.textSecondary}>
              Pending {tab === 'vendors' ? 'vendor' : 'rider'} payouts
            </AppText>
            <AppText variant="h3">{formatINR(totalDue)}</AppText>
          </View>
          <Button title="Pay all" icon="bank-transfer-out" onPress={payAll} full={false} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { paddingHorizontal: layout.hPad, paddingBottom: 32 },
  weeks: { marginBottom: 10 },
  banner: { marginBottom: 12 },
  card: { marginBottom: 12 },
  body: { flex: 1, marginHorizontal: 12 },
  right: { alignItems: 'flex-end' },
  breakup: { marginTop: 10, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  footer: { marginTop: 10 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.white, ...shadow(10) },
});
