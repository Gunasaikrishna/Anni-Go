import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, EmptyState, Icon, Row, Screen } from '../../components';
import { mockPaymentId, PAYMENT_METHODS } from '../../services/payment';
import { computePricing } from '../../services/pricing';
import { useAppDispatch, useAppSelector } from '../../store';
import { checkout } from '../../store/actions';
import { colors, layout, ms, radius, shadow } from '../../theme';
import { formatINR } from '../../utils/format';

type Phase = 'select' | 'processing' | 'success' | 'failed';

const UPI_APPS = [
  { key: 'gpay', label: 'GPay', emoji: '🟢' },
  { key: 'phonepe', label: 'PhonePe', emoji: '🟣' },
  { key: 'paytm', label: 'Paytm', emoji: '🔵' },
  { key: 'bhim', label: 'BHIM', emoji: '🟠' },
];

/**
 * Mock Razorpay checkout. To go live replace `pay()` with RazorpayCheckout.open(...)
 * (see src/services/payment.ts): create the Razorpay order on your backend, open checkout
 * with the returned order_id, then verify the signature server-side before calling checkout().
 */
export default function Payment() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const cart = useAppSelector(s => s.cart);
  const liveStore = useAppSelector(s => s.partners.stores.find(x => x.id === s.cart.storeId));
  // snapshot: the cart is cleared the moment the order is created; keep showing the same
  // store/amount on the success screen instead of flashing an empty state
  const storeSnap = useRef(liveStore);
  if (liveStore) storeSnap.current = liveStore;
  const store = storeSnap.current;
  const pricing = useAppSelector(s => s.settings.pricing);
  const phone = useAppSelector(s => s.auth.user?.phone ?? '');
  const [method, setMethod] = useState<string>('upi');
  const [upiApp, setUpiApp] = useState('gpay');
  const [phase, setPhase] = useState<Phase>('select');
  const check = useRef(new Animated.Value(0)).current;
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const liveTotal = useMemo(
    () => (store && cart.items.length ? computePricing(cart.items, store.distanceKm, 'razorpay', pricing).total : 0),
    [cart.items, store, pricing],
  );
  const totalSnap = useRef(liveTotal);
  if (liveTotal) totalSnap.current = liveTotal;
  const total = totalSnap.current;

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, []);

  // block hardware back while money is moving
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => phase === 'processing' || phase === 'success');
    return () => sub.remove();
  }, [phase]);

  const pay = (fail = false) => {
    setPhase('processing');
    timers.current.push(
      setTimeout(() => {
        if (fail) {
          setPhase('failed');
          return;
        }
        setPhase('success');
        Animated.spring(check, { toValue: 1, friction: 5, useNativeDriver: true }).start();
        timers.current.push(
          setTimeout(() => {
            const orderId = dispatch(checkout('razorpay', mockPaymentId()));
            if (orderId) nav.reset({ index: 1, routes: [{ name: 'CustomerTabs' }, { name: 'OrderTracking', params: { orderId, justPlaced: true } }] });
            else nav.goBack();
          }, 1300),
        );
      }, 1500),
    );
  };

  if (!store || (cart.items.length === 0 && phase === 'select')) {
    return (
      <Screen>
        <EmptyState emoji="💳" title="Nothing to pay for" action="Go back" onAction={() => nav.goBack()} />
      </Screen>
    );
  }

  if (phase === 'processing' || phase === 'success') {
    return (
      <Screen bg={colors.primary} light>
        <View style={styles.center}>
          {phase === 'processing' ? (
            <>
              <ActivityIndicator size="large" color={colors.accent} />
              <AppText variant="h3" color={colors.white} style={styles.mt20}>
                Processing payment…
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.7)" style={styles.mt6}>
                Please don't press back or close the app
              </AppText>
            </>
          ) : (
            <>
              <Animated.View style={[styles.successCircle, { transform: [{ scale: check }] }]}>
                <Icon name="check-bold" size={56} color={colors.primary} />
              </Animated.View>
              <AppText variant="h2" color={colors.white} style={styles.mt20}>
                Payment successful
              </AppText>
              <AppText variant="h3" color={colors.accent} style={styles.mt6}>
                {formatINR(total)}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.7)" style={styles.mt6}>
                Placing your order with {store.name}…
              </AppText>
            </>
          )}
        </View>
      </Screen>
    );
  }

  return (
    <Screen bg={colors.bg} barColor={colors.primary} light>
      {/* merchant header (Razorpay-style) */}
      <View style={styles.merchant}>
        <Row between>
          <Pressable onPress={() => nav.goBack()} hitSlop={10}>
            <Icon name="close" size={24} color={colors.white} />
          </Pressable>
          <Row>
            <Icon name="shield-lock" size={14} color={colors.accent} />
            <AppText variant="small" color="rgba(255,255,255,0.8)" style={styles.ml4}>
              Secured by Razorpay
            </AppText>
          </Row>
        </Row>
        <Row style={styles.mt14}>
          <View style={styles.merchantLogo}>
            <AppText variant="h3" color={colors.primaryDark}>
              a
            </AppText>
          </View>
          <View style={styles.flex}>
            <AppText variant="title" color={colors.white}>
              AnniGo
            </AppText>
            <AppText variant="small" color="rgba(255,255,255,0.7)" numberOfLines={1}>
              Order from {store.name}
            </AppText>
          </View>
          <View style={styles.amountBox}>
            <AppText variant="small" color="rgba(255,255,255,0.7)">
              Amount
            </AppText>
            <AppText variant="h3" color={colors.white}>
              {formatINR(total)}
            </AppText>
          </View>
        </Row>
        {phone ? (
          <Row style={styles.mt10}>
            <Icon name="phone" size={14} color="rgba(255,255,255,0.7)" />
            <AppText variant="small" color="rgba(255,255,255,0.7)" style={styles.ml4}>
              +91 {phone}
            </AppText>
          </Row>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {phase === 'failed' ? (
          <View style={styles.failed}>
            <Icon name="alert-circle" size={22} color={colors.danger} />
            <View style={styles.flex}>
              <AppText variant="title" color={colors.danger}>
                Payment failed
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                Any amount debited will be refunded automatically. Please try again or use another method.
              </AppText>
            </View>
          </View>
        ) : null}

        <AppText variant="caption" weight="semibold" color={colors.textSecondary} style={styles.label}>
          PAYMENT OPTIONS
        </AppText>
        <View style={styles.card}>
          {PAYMENT_METHODS.map((m, i) => {
            const active = m.key === method;
            return (
              <View key={m.key}>
                {i > 0 ? <View style={styles.divider} /> : null}
                <Pressable onPress={() => setMethod(m.key)} style={styles.method}>
                  <View style={[styles.methodIcon, active && styles.methodIconActive]}>
                    <Icon name={m.icon} size={20} color={active ? colors.white : colors.primary} />
                  </View>
                  <View style={styles.flex}>
                    <AppText variant="title">{m.label}</AppText>
                    <AppText variant="small" color={colors.muted} numberOfLines={1}>
                      {m.sub}
                    </AppText>
                  </View>
                  <Icon name={active ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={active ? colors.primary : colors.muted} />
                </Pressable>
                {active && m.key === 'upi' ? (
                  <View style={styles.upiRow}>
                    {UPI_APPS.map(a => (
                      <Pressable key={a.key} onPress={() => setUpiApp(a.key)} style={[styles.upiApp, upiApp === a.key && styles.upiActive]}>
                        <AppText style={styles.upiEmoji}>{a.emoji}</AppText>
                        <AppText variant="small" weight="semibold">
                          {a.label}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                {active && m.key === 'card' ? (
                  <AppText variant="small" color={colors.textSecondary} style={styles.methodNote}>
                    Card details are entered on Razorpay's secure page — AnniGo never stores them.
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>

        <Row style={styles.trust} center={false}>
          <Icon name="lock-check-outline" size={16} color={colors.success} />
          <AppText variant="small" color={colors.textSecondary} style={styles.trustText}>
            100% secure payments · PCI-DSS compliant · Instant refunds on failed orders
          </AppText>
        </Row>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Button title={`Pay ${formatINR(total)}`} icon="lock" size="lg" onPress={() => pay(false)} />
        <Pressable
          onPress={() =>
            Alert.alert('Simulate failure', 'Test the failed-payment flow?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Fail payment', style: 'destructive', onPress: () => pay(true) },
            ])
          }
          hitSlop={8}
          style={styles.simFail}>
          <AppText variant="small" color={colors.muted}>
            Simulate failure (demo)
          </AppText>
        </Pressable>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ml4: { marginLeft: 4 },
  mt6: { marginTop: 6 },
  mt10: { marginTop: 10 },
  mt14: { marginTop: 14 },
  mt20: { marginTop: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  successCircle: {
    width: ms(110), height: ms(110), borderRadius: ms(55), backgroundColor: colors.accent, alignItems: 'center',
    justifyContent: 'center', ...shadow(10),
  },
  merchant: {
    backgroundColor: colors.primary, paddingHorizontal: layout.hPad, paddingTop: 8, paddingBottom: 20,
    borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl,
  },
  merchantLogo: {
    width: 44, height: 44, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center',
    justifyContent: 'center', marginRight: 12,
  },
  amountBox: { alignItems: 'flex-end' },
  body: { padding: layout.hPad, paddingBottom: 30 },
  failed: {
    flexDirection: 'row', gap: 10, padding: 14, backgroundColor: colors.dangerLight, borderRadius: radius.md, marginBottom: 14,
  },
  label: { marginBottom: 8, letterSpacing: 0.6 },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, ...shadow(2), overflow: 'hidden' },
  divider: { height: 1, backgroundColor: colors.divider, marginHorizontal: 14 },
  method: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 12 },
  methodIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  methodIconActive: { backgroundColor: colors.primary },
  methodNote: { paddingHorizontal: 14, paddingBottom: 14 },
  upiRow: { flexDirection: 'row', paddingHorizontal: 14, paddingBottom: 14, gap: 8 },
  upiApp: {
    flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
  },
  upiActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  upiEmoji: { fontSize: 22, lineHeight: 28 },
  trust: { marginTop: 16, paddingHorizontal: 4 },
  trustText: { flex: 1, marginLeft: 6 },
  footer: { paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.white, ...shadow(12) },
  simFail: { alignSelf: 'center', marginTop: 10 },
});
