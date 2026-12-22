import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Avatar, Badge, Button, Card, Divider, EmptyState, Header, Icon, InfoBanner, KV, OrderTimeline,
  RatingBadge, Row, Screen, Sheet, StatusPill, TrackingMap, VegMark,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import {
  markPacked, markPickedUp, restartDispatch, vendorAccept, vendorReject,
} from '../../store/slices/ordersSlice';
import { colors, layout, radius, shadow, spacing } from '../../theme';
import { formatDateTime, formatINR } from '../../utils/format';
import { DispatchLine, firstName, REJECT_REASONS, WORDING } from './shared';

export default function VendorOrderDetail() {
  const nav = useNavigation<any>();
  const { orderId } = useRoute<any>().params as { orderId: string };
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const order = useAppSelector(s => s.orders.list.find(o => o.id === orderId));
  const rider = useAppSelector(s => (order?.riderId ? s.partners.riders.find(r => r.id === order.riderId) : undefined));
  const [rejectOpen, setRejectOpen] = useState(false);

  if (!order) {
    return (
      <Screen>
        <Header title="Order" />
        <EmptyState title="Order not found" />
      </Screen>
    );
  }

  const words = WORDING[order.category];
  const p = order.pricing;
  const showActions = ['placed', 'accepted', 'packed', 'rider_assigned'].includes(order.status);

  return (
    <Screen>
      <Header title={`Order #${order.id}`} subtitle={formatDateTime(order.createdAt)} right={<StatusPill status={order.status} />} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Dispatch live status */}
        {order.status === 'packed' ? (
          <Card style={styles.block}>
            <Row between>
              <AppText variant="h3">Delivery partner</AppText>
              <Badge label={`Attempt ${Math.max(1, order.dispatch.attempts)}`} />
            </Row>
            <DispatchLine order={order} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.mt8}>
              Nearest online partners get the request one by one. If someone declines, it moves to the next partner automatically.
            </AppText>
            {order.dispatch.state === 'no_riders' ? (
              <Button title="Retry search now" variant="light" icon="refresh" onPress={() => dispatch(restartDispatch(order.id))} style={styles.mt12} />
            ) : null}
          </Card>
        ) : null}

        {/* Rider */}
        {rider && ['rider_assigned', 'picked_up', 'delivered'].includes(order.status) ? (
          <Card style={styles.block} padded={false}>
            {order.status !== 'delivered' ? <TrackingMap order={order} height={160} /> : null}
            <View style={styles.pad}>
              <Row>
                <Avatar name={rider.name} color={rider.avatarColor} />
                <View style={styles.riderInfo}>
                  <AppText variant="title">{rider.name}</AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {rider.vehicle} · {rider.vehicleNo}
                  </AppText>
                </View>
                <RatingBadge value={rider.rating} />
              </Row>
              {order.status !== 'delivered' ? (
                <Row style={styles.mt12}>
                  <Button
                    title="Call rider"
                    variant="light"
                    size="sm"
                    icon="phone-outline"
                    style={styles.flex}
                    onPress={() => nav.navigate('Call', { orderId: order.id, peerRole: 'rider', peerName: rider.name })}
                  />
                </Row>
              ) : null}
              <AppText variant="small" color={colors.muted} style={styles.mt8}>
                Free in-app call · phone numbers stay hidden
              </AppText>
            </View>
          </Card>
        ) : null}

        {/* Items */}
        <Card style={styles.block}>
          <AppText variant="h3">Items</AppText>
          {order.items.map(i => (
            <Row key={i.productId + (i.size ?? '')} style={styles.item}>
              <View style={styles.qty}>
                <AppText variant="caption" weight="bold" color={colors.primary}>
                  {i.qty}×
                </AppText>
              </View>
              <AppText style={styles.emoji}>{i.emoji}</AppText>
              <View style={styles.flex}>
                <Row>
                  <VegMark veg={i.veg} />
                  <AppText variant="body" weight="medium" style={styles.itemName} numberOfLines={2}>
                    {i.name}
                  </AppText>
                </Row>
                {i.size || i.unit ? (
                  <AppText variant="small" color={colors.muted}>
                    {[i.unit, i.size ? `Size ${i.size}` : null].filter(Boolean).join(' · ')}
                  </AppText>
                ) : null}
              </View>
              <AppText variant="body" weight="semibold">
                {formatINR(i.vendorPrice * i.qty)}
              </AppText>
            </Row>
          ))}
          {order.instructions ? (
            <InfoBanner text={`Customer note: ${order.instructions}`} icon="note-text-outline" color={colors.accentDark} bg={colors.accentLight} style={styles.mt12} />
          ) : null}
        </Card>

        {/* Customer (privacy-safe) */}
        <Card style={styles.block}>
          <AppText variant="h3">Customer</AppText>
          <Row style={styles.mt8}>
            <Icon name="account-outline" size={18} color={colors.textSecondary} />
            <AppText variant="body" style={styles.ml8}>
              {firstName(order.customerName)}
            </AppText>
          </Row>
          <Row style={styles.mt8}>
            <Icon name="map-marker-outline" size={18} color={colors.textSecondary} />
            <AppText variant="body" style={styles.ml8}>
              {order.address.area}, {order.address.city}
            </AppText>
          </Row>
          <AppText variant="small" color={colors.muted} style={styles.mt8}>
            Full address and phone are shared only with the delivery partner.
          </AppText>
        </Card>

        {/* Payout */}
        <Card style={styles.block}>
          <AppText variant="h3">Your payout</AppText>
          <KV k="Item total (your prices)" v={formatINR(p.vendorItemTotal)} />
          <KV k="AnniGo commission" v={p.vendorCommission ? '- ' + formatINR(p.vendorCommission, 2) : formatINR(0)} color={p.vendorCommission ? colors.danger : colors.success} />
          <Divider />
          <KV k="Net payout" v={formatINR(p.vendorPayout, 2)} bold color={colors.primary} />
          <Row style={styles.mt8}>
            <Badge
              label={order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Paid online'}
              icon={order.paymentMethod === 'cod' ? 'cash' : 'check-decagram'}
              color={order.paymentMethod === 'cod' ? colors.warning : colors.success}
              bg={order.paymentMethod === 'cod' ? colors.warningLight : colors.successLight}
            />
          </Row>
          <AppText variant="small" color={colors.muted} style={styles.mt8}>
            Settled weekly to your bank account. Delivery charges are handled by AnniGo.
          </AppText>
        </Card>

        <Card style={styles.block}>
          <AppText variant="h3" style={styles.mb12}>
            Order status
          </AppText>
          <OrderTimeline order={order} />
        </Card>
      </ScrollView>

      {showActions ? (
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {order.status === 'placed' ? (
            <Row>
              <Button title="Reject" variant="outline" icon="close" onPress={() => setRejectOpen(true)} style={styles.flex} />
              <View style={styles.gap} />
              <Button title="Accept order" icon="check" onPress={() => dispatch(vendorAccept(order.id))} style={styles.flex2} />
            </Row>
          ) : order.status === 'accepted' ? (
            <Button
              title={words.doneBtn}
              variant="accent"
              size="lg"
              icon="package-variant-closed-check"
              onPress={() => {
                dispatch(markPacked(order.id));
                Alert.alert('Delivery partners notified', 'Nearby delivery partners have been alerted.');
              }}
            />
          ) : order.status === 'packed' ? (
            <Row style={styles.waiting}>
              <Icon name="radar" size={20} color={colors.purple} />
              <AppText variant="title" color={colors.purple} style={styles.ml8only}>
                Assigning a delivery partner…
              </AppText>
            </Row>
          ) : (
            <Button
              title="Handed over to rider"
              icon="hand-extended-outline"
              size="lg"
              onPress={() =>
                Alert.alert('Hand over order?', `Confirm ${rider?.name ?? 'the rider'} has picked up the order.`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Confirm', onPress: () => dispatch(markPickedUp(order.id)) },
                ])
              }
            />
          )}
        </View>
      ) : null}

      <Sheet visible={rejectOpen} onClose={() => setRejectOpen(false)} title="Reason for rejecting">
        {REJECT_REASONS.map(r => (
          <Pressable
            key={r}
            style={styles.reason}
            onPress={() => {
              dispatch(vendorReject({ id: order.id, reason: r }));
              setRejectOpen(false);
            }}>
            <AppText variant="body" style={styles.flex}>
              {r}
            </AppText>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
        ))}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex2: { flex: 2 },
  gap: { width: 10 },
  content: { padding: layout.hPad, paddingBottom: 120 },
  block: { marginBottom: spacing.md },
  pad: { padding: spacing.lg },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mb12: { marginBottom: 12 },
  ml8: { marginLeft: 8, flex: 1 },
  ml8only: { marginLeft: 8 },
  riderInfo: { flex: 1, marginLeft: 12 },
  item: { marginTop: 12 },
  qty: {
    minWidth: 32, height: 26, borderRadius: 6, backgroundColor: colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginRight: 8,
  },
  emoji: { fontSize: 20, marginRight: 8 },
  itemName: { marginLeft: 6, flex: 1 },
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.white,
    paddingHorizontal: layout.hPad, paddingTop: 12, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, ...shadow(12),
  },
  waiting: { justifyContent: 'center', paddingVertical: 12, backgroundColor: colors.purpleLight, borderRadius: radius.md },
  reason: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
});
