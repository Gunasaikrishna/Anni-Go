import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Badge, Button, Card, EmojiTile, EmptyState, Header, Icon, InfoBanner, Input, Row, Screen,
  StatusPill, TrackingMap, VegMark,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { completeDelivery } from '../../store/actions';
import { markPickedUp } from '../../store/slices/ordersSlice';
import { colors, layout, radius, shadow, spacing } from '../../theme';
import { formatINR } from '../../utils/format';

const openMaps = (query: string) => {
  const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  Linking.openURL(url).catch(() => Alert.alert('Unable to open maps'));
};

export default function RiderDelivery() {
  const nav = useNavigation<any>();
  const { orderId } = useRoute<any>().params as { orderId: string };
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const order = useAppSelector(s => s.orders.list.find(o => o.id === orderId));
  const store = useAppSelector(s => (order ? s.partners.stores.find(x => x.id === order.storeId) : undefined));
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [showItems, setShowItems] = useState(false);

  if (!order) {
    return (
      <Screen>
        <Header title="Delivery" />
        <EmptyState title="Delivery not found" />
      </Screen>
    );
  }

  const cod = order.paymentMethod === 'cod';
  const step = order.status === 'rider_assigned' ? 1 : order.status === 'picked_up' ? 2 : 3;
  const itemCount = order.items.reduce((a, i) => a + i.qty, 0);
  const firstName = order.customerName.split(' ')[0];

  // ---------- Delivered: success ----------
  if (order.status === 'delivered') {
    return (
      <Screen bg={colors.primary} barColor={colors.primary} light edges={['top']}>
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <Icon name="check-bold" size={56} color={colors.primaryDark} />
          </View>
          <AppText variant="h1" color={colors.white} align="center">
            Delivered!
          </AppText>
          <AppText variant="body" color="rgba(255,255,255,0.8)" align="center" style={styles.mt8}>
            Order #{order.id} delivered to {firstName}
          </AppText>
          <View style={styles.earnCard}>
            <AppText variant="caption" color={colors.textSecondary}>
              Earnings credited to wallet
            </AppText>
            <AppText style={styles.earn} weight="bold" color={colors.success}>
              +{formatINR(order.pricing.riderPayout)}
            </AppText>
            {cod ? (
              <InfoBanner
                icon="cash"
                color={colors.accentDark}
                bg={colors.accentLight}
                text={`${formatINR(order.pricing.total)} cash collected is added to your cash-in-hand. Deposit it to AnniGo via QR.`}
              />
            ) : null}
          </View>
          <Button title="Back to home" variant="accent" size="lg" icon="home" onPress={() => nav.navigate('RiderTabs', { screen: 'RiderHome' })} style={styles.successBtn} />
          {cod ? (
            <Button title="Deposit cash now" variant="light" onPress={() => nav.navigate('PayDues')} style={styles.successGhost} />
          ) : null}
        </View>
      </Screen>
    );
  }

  if (order.status !== 'rider_assigned' && order.status !== 'picked_up') {
    return (
      <Screen>
        <Header title={`Order #${order.id}`} />
        <EmptyState emoji="🚫" title="This delivery is no longer active" message="It may have been cancelled or reassigned." />
      </Screen>
    );
  }

  const pickUp = () =>
    Alert.alert('Picked up the order?', `Confirm you have collected ${itemCount} item(s) from ${order.storeName}.`, [
      { text: 'Not yet', style: 'cancel' },
      { text: 'Yes, picked up', onPress: () => dispatch(markPickedUp(order.id)) }, // TODO: POST /rider/orders/:id/picked-up
    ]);

  const deliver = () => {
    if (otp.length !== 4) return setOtpError('Enter the 4-digit OTP from the customer');
    if (otp !== order.deliveryOtp) return setOtpError('Incorrect OTP. Ask the customer to check the app.');
    setOtpError('');
    const done = () => dispatch(completeDelivery(order.id)); // TODO: POST /rider/orders/:id/delivered { otp }
    if (cod) {
      Alert.alert('Cash collected?', `Confirm you collected ${formatINR(order.pricing.total)} in cash from ${firstName}.`, [
        { text: 'Cancel', style: 'cancel' },
        { text: `Collected ${formatINR(order.pricing.total)}`, onPress: done },
      ]);
    } else {
      done();
    }
  };

  return (
    <Screen>
      <Header title={`Order #${order.id}`} subtitle={`${order.distanceKm.toFixed(1)} km · ${itemCount} items`} right={<StatusPill status={order.status} />} />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.mapWrap}>
            <TrackingMap order={order} height={200} />
            <View style={styles.earnPill}>
              <Icon name="cash-plus" size={16} color={colors.primaryDark} />
              <AppText variant="caption" weight="bold" color={colors.primaryDark}>
                {' '}Earn {formatINR(order.pricing.riderPayout)}
              </AppText>
            </View>
          </View>

          {/* Stepper */}
          <Row style={styles.stepper}>
            <StepDot n={1} label="Pick up" active={step === 1} done={step > 1} />
            <View style={[styles.stepLine, step > 1 && styles.stepLineDone]} />
            <StepDot n={2} label="Deliver" active={step === 2} done={step > 2} />
          </Row>

          {/* Step 1: store */}
          <Card style={[styles.block, step === 1 && styles.activeCard]}>
            <Row>
              <EmojiTile emoji={order.storeEmoji} size={48} bg={store?.color ?? colors.primarySoft} />
              <View style={styles.info}>
                <AppText variant="small" color={colors.muted}>
                  PICKUP FROM
                </AppText>
                <AppText variant="title" numberOfLines={1}>
                  {order.storeName}
                </AppText>
                <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
                  {store?.address ?? order.storeArea}
                </AppText>
              </View>
              {step > 1 ? <Icon name="check-circle" size={26} color={colors.success} /> : null}
            </Row>
            {step === 1 ? (
              <>
                <Row style={styles.btnRow}>
                  <Button title="Navigate" variant="light" size="sm" icon="navigation-variant-outline" onPress={() => openMaps(`${order.storeName}, ${store?.address ?? order.storeArea}`)} style={styles.flex} />
                  <View style={styles.gap} />
                  <Button title="Call store" variant="light" size="sm" icon="phone-outline" onPress={() => nav.navigate('Call', { orderId: order.id, peerRole: 'vendor', peerName: order.storeName })} style={styles.flex} />
                </Row>
                <Button title="Picked up order" icon="package-variant-closed-check" size="lg" onPress={pickUp} style={styles.mt12} />
              </>
            ) : null}
          </Card>

          {/* Items */}
          <Card style={styles.block}>
            <Pressable onPress={() => setShowItems(v => !v)} hitSlop={6}>
              <Row between>
                <AppText variant="title">
                  {itemCount} item{itemCount > 1 ? 's' : ''} to {step === 1 ? 'collect' : 'deliver'}
                </AppText>
                <Icon name={showItems ? 'chevron-up' : 'chevron-down'} size={22} color={colors.textSecondary} />
              </Row>
            </Pressable>
            {showItems
              ? order.items.map(i => (
                  <Row key={i.productId + (i.size ?? '')} style={styles.item}>
                    <AppText style={styles.itemEmoji}>{i.emoji}</AppText>
                    <VegMark veg={i.veg} />
                    <AppText variant="body" style={styles.itemName} numberOfLines={1}>
                      {i.name}
                      {i.size ? ` (${i.size})` : ''}
                    </AppText>
                    <AppText variant="title">×{i.qty}</AppText>
                  </Row>
                ))
              : null}
          </Card>

          {/* Step 2: customer */}
          <Card style={[styles.block, step === 2 && styles.activeCard, step === 1 && styles.dim]}>
            <Row>
              <View style={styles.homeIcon}>
                <Icon name="home-map-marker" size={24} color={colors.primary} />
              </View>
              <View style={styles.info}>
                <AppText variant="small" color={colors.muted}>
                  DELIVER TO
                </AppText>
                <AppText variant="title">{firstName}</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  {order.address.line}, {order.address.area}, {order.address.city} {order.address.pincode}
                </AppText>
              </View>
            </Row>
            {order.instructions ? (
              <InfoBanner text={`Note: ${order.instructions}`} icon="note-text-outline" color={colors.accentDark} bg={colors.accentLight} style={styles.mt12} />
            ) : null}

            {step === 2 ? (
              <>
                <Row style={styles.btnRow}>
                  <Button title="Navigate" variant="light" size="sm" icon="navigation-variant-outline" onPress={() => openMaps(`${order.address.line}, ${order.address.area}, ${order.address.city}`)} style={styles.flex} />
                  <View style={styles.gap} />
                  <Button title="Call customer" variant="light" size="sm" icon="phone-outline" onPress={() => nav.navigate('Call', { orderId: order.id, peerRole: 'customer', peerName: firstName })} style={styles.flex} />
                </Row>
                <AppText variant="small" color={colors.muted} style={styles.mt8}>
                  <Icon name="shield-lock-outline" size={12} color={colors.muted} /> Free in-app call · customer's number stays hidden
                </AppText>

                {cod ? (
                  <View style={styles.codBox}>
                    <Icon name="cash" size={26} color={colors.accentDark} />
                    <View style={styles.info}>
                      <AppText variant="caption" color={colors.accentDark}>
                        Cash on delivery — collect
                      </AppText>
                      <AppText variant="h2" color={colors.accentDark}>
                        {formatINR(order.pricing.total)}
                      </AppText>
                    </View>
                  </View>
                ) : (
                  <Badge label="Prepaid order · do not collect cash" icon="check-decagram" color={colors.success} bg={colors.successLight} style={styles.mt12} />
                )}

                <Input
                  label="Delivery OTP"
                  placeholder="Ask customer for 4-digit OTP"
                  icon="lock-outline"
                  keyboardType="number-pad"
                  maxLength={4}
                  value={otp}
                  onChangeText={t => {
                    setOtp(t.replace(/\D/g, ''));
                    setOtpError('');
                  }}
                  error={otpError}
                  hint={`Demo OTP: ${order.deliveryOtp}`}
                  containerStyle={styles.mt12}
                />
              </>
            ) : null}
          </Card>
        </ScrollView>

        {step === 2 ? (
          <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Button title="Mark as delivered" icon="check-circle-outline" size="lg" variant="success" onPress={deliver} />
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

function StepDot({ n, label, active, done }: { n: number; label: string; active: boolean; done: boolean }) {
  return (
    <Row>
      <View style={[styles.stepDot, (active || done) && styles.stepDotOn]}>
        {done ? (
          <Icon name="check" size={14} color={colors.white} />
        ) : (
          <AppText variant="small" weight="bold" color={active ? colors.white : colors.muted}>
            {n}
          </AppText>
        )}
      </View>
      <AppText variant="caption" weight="semibold" color={active || done ? colors.text : colors.muted} style={styles.stepLabel}>
        {label}
      </AppText>
    </Row>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { width: 10 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  content: { paddingBottom: 120 },
  mapWrap: { backgroundColor: colors.white },
  earnPill: {
    position: 'absolute', top: 12, left: layout.hPad, flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.accent, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, ...shadow(4),
  },
  stepper: { paddingHorizontal: layout.hPad, paddingVertical: 14, justifyContent: 'center' },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.divider, alignItems: 'center', justifyContent: 'center' },
  stepDotOn: { backgroundColor: colors.primary },
  stepLabel: { marginLeft: 6 },
  stepLine: { flex: 1, height: 2, backgroundColor: colors.divider, marginHorizontal: 10, maxWidth: 120 },
  stepLineDone: { backgroundColor: colors.primary },
  block: { marginHorizontal: layout.hPad, marginBottom: spacing.md },
  activeCard: { borderWidth: 1.5, borderColor: colors.primary },
  dim: { opacity: 0.6 },
  info: { flex: 1, marginLeft: 12 },
  btnRow: { marginTop: 14 },
  item: { marginTop: 10 },
  itemEmoji: { fontSize: 18, marginRight: 8 },
  itemName: { flex: 1, marginLeft: 6 },
  homeIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  codBox: {
    flexDirection: 'row', alignItems: 'center', marginTop: 14, padding: 14, borderRadius: radius.md,
    backgroundColor: colors.accentLight, borderWidth: 1, borderColor: colors.accent,
  },
  bar: { backgroundColor: colors.white, paddingHorizontal: layout.hPad, paddingTop: 12, ...shadow(12) },
  success: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  successIcon: {
    width: 110, height: 110, borderRadius: 55, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  earnCard: { alignSelf: 'stretch', backgroundColor: colors.white, borderRadius: radius.xl, padding: 20, marginTop: 24, alignItems: 'center', gap: 10 },
  earn: { fontSize: 40, lineHeight: 50 },
  successBtn: { marginTop: 24 },
  successGhost: { marginTop: 8 },
});
