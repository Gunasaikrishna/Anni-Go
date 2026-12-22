import { useNavigation, useRoute } from '@react-navigation/native';
import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Avatar, Badge, Button, Card, DashedDivider, Divider, EmojiTile, EmptyState, Header, Icon, InfoBanner, KV,
  OrderTimeline, Row, Screen, SectionHeader, StatusPill, TrackingMap, VegMark,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { cancelOrder, restartDispatch } from '../../store/slices/ordersSlice';
import { formatINR } from '../../services/pricing';
import { colors, layout, radius } from '../../theme';
import { formatDateTime } from '../../utils/format';
import { CATEGORY_LABEL } from './helpers';

function Party({ icon, title, name, sub, color }: { icon: string; title: string; name: string; sub: string; color: string }) {
  return (
    <Row style={styles.party}>
      <View style={[styles.partyIcon, { backgroundColor: color + '1A' }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <View style={styles.flex}>
        <AppText variant="small" color={colors.muted}>
          {title.toUpperCase()}
        </AppText>
        <AppText variant="title" numberOfLines={1}>
          {name}
        </AppText>
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
          {sub}
        </AppText>
      </View>
    </Row>
  );
}

export default function AdminOrderDetail() {
  const nav = useNavigation<any>();
  const { orderId } = useRoute<any>().params as { orderId: string };
  const dispatch = useAppDispatch();
  const order = useAppSelector(s => s.orders.list.find(o => o.id === orderId));
  const rider = useAppSelector(s => (order?.riderId ? s.partners.riders.find(r => r.id === order.riderId) : undefined));
  const offeredRider = useAppSelector(s =>
    order?.dispatch.offeredTo ? s.partners.riders.find(r => r.id === order.dispatch.offeredTo) : undefined,
  );
  const vendor = useAppSelector(s => (order ? s.partners.vendors.find(v => v.id === order.vendorId) : undefined));

  if (!order) {
    return (
      <Screen>
        <Header title="Order" />
        <EmptyState emoji="🧾" title="Order not found" action="Go back" onAction={() => nav.goBack()} />
      </Screen>
    );
  }

  const p = order.pricing;
  const dead = order.status === 'cancelled' || order.status === 'rejected';
  const live = order.status === 'rider_assigned' || order.status === 'picked_up';
  const canCancel = order.status === 'placed' || order.status === 'accepted';
  const canRedispatch = order.status === 'packed';

  const onCancel = () =>
    Alert.alert('Cancel order?', `#${order.id} will be cancelled${order.paymentStatus === 'paid' ? ' and refunded' : ''}.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => dispatch(cancelOrder({ id: order.id, reason: 'Cancelled by AnniGo support' })) },
    ]);

  const dispatchText =
    order.dispatch.state === 'offered'
      ? `Offered to ${offeredRider?.name ?? 'rider'} · attempt ${order.dispatch.attempts}`
      : order.dispatch.state === 'no_riders'
        ? 'No riders available — retrying automatically'
        : 'Searching nearest online rider…';

  return (
    <Screen>
      <Header title={`Order #${order.id}`} subtitle={formatDateTime(order.createdAt)} right={<StatusPill status={order.status} />} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {live ? (
          <Card padded={false} style={styles.mb}>
            <TrackingMap order={order} height={200} />
          </Card>
        ) : null}

        {canRedispatch ? (
          <InfoBanner
            icon="radar"
            text={`${dispatchText}. Declined by ${order.dispatch.declinedBy.length} rider(s).`}
            color={colors.purple}
            bg={colors.purpleLight}
            style={styles.mb}
          />
        ) : null}

        <Card style={styles.mb}>
          <OrderTimeline order={order} />
        </Card>

        <SectionHeader title="Parties" style={styles.sec} />
        <Card>
          <Party icon="account-outline" title="Customer" name={order.customerName} sub={`${order.customerPhoneMasked}\n${order.address.line}, ${order.address.area}`} color={colors.info} />
          <Divider />
          <Party
            icon="storefront-outline"
            title={`Vendor · ${CATEGORY_LABEL[order.category]}`}
            name={order.storeName}
            sub={`${vendor?.ownerName ?? ''} · ${order.storeArea} · ${order.vendorId}`}
            color={colors.primary}
          />
          <Divider />
          {rider ? (
            <Row style={styles.party}>
              <Avatar name={rider.name} size={40} color={rider.avatarColor} />
              <View style={styles.flex}>
                <AppText variant="small" color={colors.muted}>
                  DELIVERY PARTNER
                </AppText>
                <AppText variant="title">{rider.name}</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {rider.vehicle} · {rider.vehicleNo} · ★ {rider.rating.toFixed(1)}
                </AppText>
              </View>
            </Row>
          ) : (
            <Party icon="moped-outline" title="Delivery partner" name="Not assigned yet" sub={order.status === 'packed' ? dispatchText : '—'} color={colors.accentDark} />
          )}
        </Card>

        <SectionHeader title={`Items (${order.items.reduce((a, i) => a + i.qty, 0)})`} style={styles.sec} />
        <Card>
          {order.items.map(i => (
            <Row key={i.productId + (i.size ?? '')} style={styles.item}>
              <EmojiTile emoji={i.emoji} size={36} rounded={10} />
              <View style={styles.itemBody}>
                <Row>
                  <VegMark veg={i.veg} />
                  <AppText variant="body" weight="medium" numberOfLines={1} style={styles.itemName}>
                    {i.name}
                  </AppText>
                </Row>
                <AppText variant="caption" color={colors.textSecondary}>
                  {i.qty} × {formatINR(i.price)} · vendor {formatINR(i.vendorPrice)}
                  {i.size ? ` · Size ${i.size}` : ''}
                  {i.unit ? ` · ${i.unit}` : ''}
                </AppText>
              </View>
              <AppText variant="title">{formatINR(i.price * i.qty)}</AppText>
            </Row>
          ))}
          {order.instructions ? <InfoBanner icon="note-text-outline" text={order.instructions} style={styles.note} /> : null}
        </Card>

        <SectionHeader title="Money breakdown" style={styles.sec} />
        <Card>
          <AppText variant="small" color={colors.muted} style={styles.groupTitle}>
            CUSTOMER PAID
          </AppText>
          <KV k="Item total" v={formatINR(p.itemTotal)} />
          <KV k="Delivery fee" v={p.deliveryFee === 0 ? 'FREE' : formatINR(p.deliveryFee)} color={p.deliveryFee === 0 ? colors.success : undefined} />
          <KV k="Platform fee" v={formatINR(p.platformFee)} />
          {p.discount > 0 ? <KV k="Discount" v={`-${formatINR(p.discount)}`} color={colors.success} /> : null}
          <KV k="Grand total" v={formatINR(p.total)} bold />
          <DashedDivider />
          <AppText variant="small" color={colors.muted} style={styles.groupTitle}>
            WHERE THE MONEY GOES
          </AppText>
          <KV k={`Vendor payout${p.vendorCommission ? ` (after ${formatINR(p.vendorCommission)} commission)` : ''}`} v={formatINR(p.vendorPayout, 2)} />
          <KV k="Rider payout" v={formatINR(p.riderPayout)} />
          <KV k="Razorpay fee" v={formatINR(p.gatewayFee, 2)} />
          <KV k="Markup earned" v={formatINR(p.markup)} />
          <View style={[styles.profit, { backgroundColor: dead ? colors.divider : p.platformProfit >= 0 ? colors.successLight : colors.dangerLight }]}>
            <AppText variant="title" color={dead ? colors.textSecondary : p.platformProfit >= 0 ? colors.success : colors.danger}>
              {dead ? 'No revenue (order not completed)' : 'AnniGo profit'}
            </AppText>
            {!dead ? (
              <AppText variant="h3" color={p.platformProfit >= 0 ? colors.success : colors.danger}>
                {formatINR(p.platformProfit, 2)}
              </AppText>
            ) : null}
          </View>
          <Divider />
          <Row between>
            <Row>
              <Icon name={order.paymentMethod === 'cod' ? 'cash' : 'credit-card-check-outline'} size={18} color={colors.textSecondary} />
              <AppText variant="caption" color={colors.textSecondary} style={styles.payText}>
                {order.paymentMethod === 'cod' ? 'Cash on delivery' : `Razorpay · ${order.razorpayPaymentId ?? '—'}`}
              </AppText>
            </Row>
            <Badge
              label={order.paymentStatus.toUpperCase()}
              color={order.paymentStatus === 'refunded' ? colors.danger : order.paymentStatus === 'pending' ? colors.warning : colors.success}
              bg={order.paymentStatus === 'refunded' ? colors.dangerLight : order.paymentStatus === 'pending' ? colors.warningLight : colors.successLight}
            />
          </Row>
        </Card>

        {order.rating ? (
          <>
            <SectionHeader title="Customer rating" style={styles.sec} />
            <Card>
              <KV k="Store" v={'★'.repeat(order.rating.store) + '☆'.repeat(5 - order.rating.store)} color={colors.accentDark} />
              <KV k="Delivery partner" v={'★'.repeat(order.rating.rider) + '☆'.repeat(5 - order.rating.rider)} color={colors.accentDark} />
              {order.rating.comment ? (
                <AppText variant="caption" color={colors.textSecondary} style={styles.comment}>
                  “{order.rating.comment}”
                </AppText>
              ) : null}
            </Card>
          </>
        ) : null}

        {canCancel || canRedispatch ? (
          <View style={styles.actions}>
            {canRedispatch ? (
              <Button title="Re-dispatch to riders" icon="radar" variant="primary" onPress={() => dispatch(restartDispatch(order.id))} style={styles.actionBtn} />
            ) : null}
            {canCancel ? <Button title="Cancel order" icon="close-circle-outline" variant="outline" onPress={onCancel} style={styles.cancelBtn} /> : null}
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: layout.hPad, paddingBottom: 40 },
  mb: { marginBottom: 12 },
  sec: { marginTop: 8 },
  party: { gap: 12 },
  partyIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  item: { marginVertical: 6 },
  itemBody: { flex: 1, marginHorizontal: 10 },
  itemName: { marginLeft: 6, flex: 1 },
  note: { marginTop: 8 },
  groupTitle: { marginBottom: 4, letterSpacing: 0.5 },
  profit: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: radius.md, marginTop: 8 },
  payText: { marginLeft: 6 },
  comment: { marginTop: 6, fontStyle: 'italic' },
  actions: { marginTop: 20, gap: 10 },
  actionBtn: { marginBottom: 0 },
  cancelBtn: { borderColor: colors.danger },
});
