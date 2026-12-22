import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { shallowEqual } from 'react-redux';
import {
  AppText, Avatar, Button, Card, DashedDivider, EmojiTile, EmptyState, Header, Icon, KV, OrderTimeline,
  RatingBadge, Row, Screen, StatusPill, STATUS_META, TrackingMap, riderProgress,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { cancelOrder } from '../../store/slices/ordersSlice';
import { colors, layout, ms, radius, shadow } from '../../theme';
import { Order } from '../../types';
import { formatDateTime, formatINR, formatTime } from '../../utils/format';

function etaText(o: Order, storeEta: number) {
  const placedAt = o.timeline[0]?.at ?? o.createdAt;
  switch (o.status) {
    case 'placed':
      return { big: `${storeEta}`, unit: 'mins', line: 'Waiting for the store to accept' };
    case 'accepted':
      return { big: `${Math.max(5, storeEta - 5)}`, unit: 'mins', line: 'Your order is being prepared' };
    case 'packed':
      return { big: `${Math.max(5, storeEta - 10)}`, unit: 'mins', line: 'Packed! Finding the nearest delivery partner' };
    case 'rider_assigned':
      return { big: `${Math.max(4, Math.round(o.distanceKm * 4) + 4)}`, unit: 'mins', line: 'Delivery partner is heading to the store' };
    case 'picked_up': {
      const left = Math.max(1, Math.round(o.distanceKm * 4 * (1 - riderProgress(o))));
      return { big: `${left}`, unit: left === 1 ? 'min' : 'mins', line: 'Your order is on the way' };
    }
    case 'delivered': {
      const at = o.timeline.find(t => t.status === 'delivered')?.at ?? Date.now();
      return { big: '✓', unit: '', line: `Delivered at ${formatTime(at)} · ${Math.max(1, Math.round((at - placedAt) / 60000))} mins` };
    }
    default:
      return { big: '✕', unit: '', line: STATUS_META[o.status].label };
  }
}

export default function OrderTracking() {
  const nav = useNavigation<any>();
  const { orderId, justPlaced } = useRoute<any>().params as { orderId: string; justPlaced?: boolean };
  const dispatch = useAppDispatch();
  const order = useAppSelector(s => s.orders.list.find(o => o.id === orderId));
  const rider = useAppSelector(s => (order?.riderId ? s.partners.riders.find(r => r.id === order.riderId) : undefined), shallowEqual);
  const storeEta = useAppSelector(s => s.partners.stores.find(x => x.id === order?.storeId)?.etaMins ?? 30);
  const [, tick] = useState(0);
  const [showPlaced, setShowPlaced] = useState(!!justPlaced);
  const bannerAnim = useRef(new Animated.Value(justPlaced ? 1 : 0)).current;
  const prevStatus = useRef(order?.status);

  // live ETA refresh while moving
  useEffect(() => {
    if (order?.status !== 'picked_up') return;
    const t = setInterval(() => tick(x => x + 1), 15000);
    return () => clearInterval(t);
  }, [order?.status]);

  // celebratory banner for a just-placed order
  useEffect(() => {
    if (!justPlaced) return;
    const t = setTimeout(() => {
      Animated.timing(bannerAnim, { toValue: 0, duration: 300, useNativeDriver: true }).start(() => setShowPlaced(false));
    }, 3200);
    return () => clearTimeout(t);
  }, [justPlaced, bannerAnim]);

  // ask for rating once, the moment the order turns delivered while watching
  const status = order?.status;
  const rated = !!order?.rating;
  useEffect(() => {
    const was = prevStatus.current;
    prevStatus.current = status;
    if (was && was !== 'delivered' && status === 'delivered' && !rated) {
      const t = setTimeout(() => nav.navigate('RateOrder', { orderId }), 1200);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  if (!order) {
    return (
      <Screen>
        <Header title="Order" />
        <EmptyState emoji="🧾" title="Order not found" action="Go home" onAction={() => nav.navigate('CustomerTabs')} />
      </Screen>
    );
  }

  const eta = etaText(order, storeEta);
  const live = ['placed', 'accepted', 'packed', 'rider_assigned', 'picked_up'].includes(order.status);
  const canCancel = order.status === 'placed' || order.status === 'accepted';
  const ended = order.status === 'cancelled' || order.status === 'rejected';
  const goBack = () => (justPlaced ? nav.navigate('CustomerTabs', { screen: 'Home' }) : nav.goBack());

  const confirmCancel = () =>
    Alert.alert('Cancel order?', order.paymentMethod === 'razorpay' ? 'Your payment will be refunded to the original source in 3-5 days.' : 'Are you sure you want to cancel this order?', [
      { text: 'Keep order', style: 'cancel' },
      { text: 'Cancel order', style: 'destructive', onPress: () => dispatch(cancelOrder({ id: order.id, reason: 'Cancelled by customer' })) },
    ]);

  return (
    <Screen bg={colors.bg}>
      <Header
        title={order.storeName}
        subtitle={`Order #${order.id} · ${formatDateTime(order.createdAt)}`}
        onBack={goBack}
        right={
          <Pressable
            hitSlop={8}
            style={styles.help}
            onPress={() => nav.navigate('Call', { orderId: order.id, peerRole: 'support', peerName: 'AnniGo Support' })}>
            <Icon name="headset" size={16} color={colors.primary} />
            <AppText variant="small" weight="semibold" color={colors.primary} style={styles.ml4}>
              Help
            </AppText>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* map + status overlay */}
        {!ended ? (
          <View style={styles.mapWrap}>
            <TrackingMap order={order} height={ms(220)} />
            <View style={styles.mapOverlay}>
              <StatusPill status={order.status} />
            </View>
          </View>
        ) : null}

        {/* ETA */}
        <View style={[styles.eta, ended && styles.etaEnded]}>
          <View style={styles.etaBig}>
            <AppText variant="h1" color={colors.white} style={styles.etaNum}>
              {eta.big}
            </AppText>
            {eta.unit ? (
              <AppText variant="small" color={colors.accent} weight="semibold">
                {eta.unit}
              </AppText>
            ) : null}
          </View>
          <View style={styles.flex}>
            <AppText variant="title" color={colors.white}>
              {order.status === 'delivered' ? 'Order delivered' : ended ? 'Order closed' : 'Arriving in'}
            </AppText>
            <AppText variant="caption" color="rgba(255,255,255,0.8)" numberOfLines={2}>
              {eta.line}
            </AppText>
          </View>
        </View>

        {/* rate CTA */}
        {order.status === 'delivered' && !order.rating ? (
          <Card style={styles.rateCard} onPress={() => nav.navigate('RateOrder', { orderId: order.id })}>
            <Row>
              <AppText style={styles.rateEmoji}>⭐</AppText>
              <View style={styles.flex}>
                <AppText variant="title">How was your order?</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Rate the store & delivery partner
                </AppText>
              </View>
              <Icon name="chevron-right" size={22} color={colors.primary} />
            </Row>
          </Card>
        ) : null}
        {order.rating ? (
          <Row style={styles.rated}>
            <Icon name="star" size={16} color={colors.accent} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.ml6}>
              You rated the store {order.rating.store}★ and rider {order.rating.rider}★ — thank you!
            </AppText>
          </Row>
        ) : null}

        {/* rider */}
        {rider && order.status !== 'delivered' && !ended ? (
          <Card style={styles.mb14}>
            <Row>
              <Avatar name={rider.name} color={rider.avatarColor} size={50} />
              <View style={styles.riderBody}>
                <AppText variant="title" numberOfLines={1}>
                  {rider.name}
                </AppText>
                <Row>
                  <RatingBadge value={rider.rating} />
                  <AppText variant="small" color={colors.muted} style={styles.ml6} numberOfLines={1}>
                    {rider.vehicle} · {rider.vehicleNo}
                  </AppText>
                </Row>
              </View>
              <Pressable
                style={styles.callBtn}
                onPress={() => nav.navigate('Call', { orderId: order.id, peerRole: 'rider', peerName: rider.name })}>
                <Icon name="phone" size={22} color={colors.white} />
              </Pressable>
            </Row>
            <Row style={styles.privacy}>
              <Icon name="shield-account-outline" size={15} color={colors.primary} />
              <AppText variant="small" color={colors.primary} style={styles.ml6}>
                Free in-app call · your number stays hidden
              </AppText>
            </Row>
          </Card>
        ) : null}

        {/* OTP */}
        {live ? (
          <Row style={styles.otp} between>
            <View style={styles.flex}>
              <AppText variant="title">Delivery OTP</AppText>
              <AppText variant="small" color={colors.textSecondary}>
                Share with the delivery partner only at your doorstep
              </AppText>
            </View>
            <View style={styles.otpDigits}>
              {order.deliveryOtp.split('').map((d, i) => (
                <View key={i} style={styles.otpDigit}>
                  <AppText variant="h3" color={colors.primary}>
                    {d}
                  </AppText>
                </View>
              ))}
            </View>
          </Row>
        ) : null}

        {/* timeline */}
        <Card style={styles.mb14}>
          <AppText variant="h3" style={styles.mb12}>
            Order status
          </AppText>
          <OrderTimeline order={order} />
        </Card>

        {/* store + items + bill */}
        <Card style={styles.mb14}>
          <Row>
            <EmojiTile emoji={order.storeEmoji} size={46} />
            <View style={styles.riderBody}>
              <AppText variant="title" numberOfLines={1}>
                {order.storeName}
              </AppText>
              <AppText variant="small" color={colors.muted}>
                {order.storeArea}
              </AppText>
            </View>
          </Row>
          <DashedDivider />
          {order.items.map(i => (
            <Row key={i.productId + (i.size ?? '')} between style={styles.itemRow}>
              <AppText variant="body" style={styles.flex} numberOfLines={1}>
                <AppText variant="body" weight="semibold" color={colors.primary}>
                  {i.qty} ×{' '}
                </AppText>
                {i.name}
                {i.size ? ` (${i.size})` : ''}
              </AppText>
              <AppText variant="body" weight="medium">
                {formatINR(i.price * i.qty)}
              </AppText>
            </Row>
          ))}
          <DashedDivider />
          <KV k="Item total" v={formatINR(order.pricing.itemTotal)} />
          <KV k="Delivery fee" v={order.pricing.deliveryFee ? formatINR(order.pricing.deliveryFee) : 'FREE'} color={order.pricing.deliveryFee ? undefined : colors.success} />
          <KV k="Platform fee" v={formatINR(order.pricing.platformFee)} />
          {order.pricing.discount ? <KV k="Discount" v={'-' + formatINR(order.pricing.discount)} color={colors.success} /> : null}
          <DashedDivider />
          <KV k="Total" v={formatINR(order.pricing.total)} bold />
          <Row style={styles.payRow}>
            <Icon name={order.paymentMethod === 'cod' ? 'cash' : 'credit-card-check-outline'} size={18} color={colors.textSecondary} />
            <AppText variant="caption" color={colors.textSecondary} style={styles.ml6}>
              {order.paymentMethod === 'cod'
                ? order.paymentStatus === 'collected' ? 'Paid in cash on delivery' : 'Cash on delivery — keep exact change handy'
                : order.paymentStatus === 'refunded' ? 'Refund initiated to source' : `Paid online · ${order.razorpayPaymentId ?? ''}`}
            </AppText>
          </Row>
        </Card>

        {/* address */}
        <Card style={styles.mb14}>
          <Row center={false}>
            <Icon name="map-marker-radius" size={22} color={colors.primary} />
            <View style={styles.riderBody}>
              <AppText variant="title">Delivering to {order.address.label}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {order.address.line}, {order.address.area}
              </AppText>
              {order.instructions ? (
                <AppText variant="small" color={colors.muted} style={styles.mt4}>
                  Note: {order.instructions}
                </AppText>
              ) : null}
            </View>
          </Row>
        </Card>

        {canCancel ? <Button title="Cancel order" variant="outline" icon="close-circle-outline" onPress={confirmCancel} /> : null}
      </ScrollView>

      {showPlaced ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.placed, { opacity: bannerAnim, transform: [{ scale: bannerAnim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}>
          <AppText style={styles.placedEmoji}>🎉</AppText>
          <AppText variant="h2" color={colors.white}>
            Order placed!
          </AppText>
          <AppText variant="caption" color="rgba(255,255,255,0.85)" align="center">
            {order.storeName} will confirm your order shortly
          </AppText>
        </Animated.View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ml4: { marginLeft: 4 },
  ml6: { marginLeft: 6 },
  mt4: { marginTop: 4 },
  mb12: { marginBottom: 12 },
  mb14: { marginBottom: 14 },
  scroll: { paddingBottom: 40, paddingHorizontal: layout.hPad },
  help: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
  },
  mapWrap: { marginHorizontal: -layout.hPad, overflow: 'hidden' },
  mapOverlay: { position: 'absolute', top: 12, left: layout.hPad },
  eta: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: radius.lg, padding: 14,
    marginTop: -24, marginBottom: 14, ...shadow(6), gap: 14,
  },
  etaEnded: { marginTop: 14, backgroundColor: colors.textSecondary },
  etaBig: {
    width: ms(64), height: ms(64), borderRadius: radius.md, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center',
    justifyContent: 'center',
  },
  etaNum: { lineHeight: ms(30) },
  rateCard: { marginBottom: 14, borderWidth: 1.5, borderColor: colors.accent },
  rateEmoji: { fontSize: 28, lineHeight: 36, marginRight: 12 },
  rated: { marginBottom: 14, paddingHorizontal: 4 },
  riderBody: { flex: 1, marginHorizontal: 12 },
  callBtn: {
    width: 46, height: 46, borderRadius: 23, backgroundColor: colors.success, alignItems: 'center', justifyContent: 'center', ...shadow(3),
  },
  privacy: { marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.divider },
  otp: {
    backgroundColor: colors.accentLight, borderRadius: radius.lg, padding: 14, marginBottom: 14, borderWidth: 1,
    borderColor: '#FBE3A9',
  },
  otpDigits: { flexDirection: 'row', gap: 6, marginLeft: 10 },
  otpDigit: {
    width: ms(32), height: ms(40), borderRadius: 8, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },
  itemRow: { marginVertical: 4, gap: 10 },
  payRow: { marginTop: 10, padding: 10, borderRadius: radius.sm, backgroundColor: colors.bg },
  placed: {
    position: 'absolute', top: '30%', alignSelf: 'center', backgroundColor: colors.primary, borderRadius: radius.xl,
    paddingVertical: 24, paddingHorizontal: 30, alignItems: 'center', ...shadow(14), maxWidth: '84%',
  },
  placedEmoji: { fontSize: 48, lineHeight: 60 },
});
