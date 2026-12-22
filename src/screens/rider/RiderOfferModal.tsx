import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, StyleSheet, Vibration, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Badge, Button, Icon, Row } from '../../components';
import { OFFER_TIMEOUT_MS } from '../../services/dispatch';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectRiderOffers } from '../../store/selectors';
import { riderAccept, riderDecline } from '../../store/slices/ordersSlice';
import { colors, layout, radius, shadow } from '../../theme';
import { formatINR } from '../../utils/format';

/**
 * Incoming delivery request. Mounted once over all rider tabs.
 * In production the offer arrives via FCM data push / websocket; this reads the same shape from Redux.
 */
export default function RiderOfferModal() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const riderId = useAppSelector(s => s.auth.user?.id ?? '');
  const offers = useAppSelector(selectRiderOffers);
  const offer = offers[0];
  const [now, setNow] = useState(Date.now());
  const progress = useRef(new Animated.Value(1)).current;
  const lastOfferKey = useRef<string | null>(null);

  const offeredAt = offer?.dispatch.offeredAt;
  const key = offer ? `${offer.id}:${offeredAt}` : null;

  useEffect(() => {
    if (!key) {
      lastOfferKey.current = null;
      return;
    }
    if (lastOfferKey.current !== key) {
      lastOfferKey.current = key;
      Vibration.vibrate([0, 400, 200, 400, 200, 400]);
    }
    const startedAt = offeredAt ?? Date.now();
    const remaining = Math.max(0, OFFER_TIMEOUT_MS - (Date.now() - startedAt));
    progress.setValue(remaining / OFFER_TIMEOUT_MS);
    const anim = Animated.timing(progress, { toValue: 0, duration: remaining, easing: Easing.linear, useNativeDriver: false });
    anim.start();
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => {
      anim.stop();
      clearInterval(t);
      Vibration.cancel();
    };
  }, [key, offeredAt, progress]);

  if (!offer) return null;

  const secondsLeft = Math.max(0, Math.ceil((OFFER_TIMEOUT_MS - (now - (offer.dispatch.offeredAt ?? now))) / 1000));
  const items = offer.items.reduce((a, i) => a + i.qty, 0);
  const cod = offer.paymentMethod === 'cod';

  const accept = () => {
    Vibration.cancel();
    dispatch(riderAccept({ id: offer.id, riderId })); // TODO: POST /rider/orders/:id/accept
    nav.navigate('RiderDelivery', { orderId: offer.id });
  };
  const decline = () => {
    Vibration.cancel();
    dispatch(riderDecline({ id: offer.id, riderId }));
  };

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={decline}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.timerTrack}>
            <Animated.View
              style={[
                styles.timerFill,
                {
                  width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                  backgroundColor: secondsLeft <= 10 ? colors.danger : colors.accent,
                },
              ]}
            />
          </View>

          <Row between style={styles.head}>
            <Row>
              <View style={styles.bell}>
                <Icon name="bell-ring" size={22} color={colors.primaryDark} />
              </View>
              <View>
                <AppText variant="h3">New delivery request</AppText>
                <AppText variant="caption" color={colors.textSecondary}>
                  Order #{offer.id}
                </AppText>
              </View>
            </Row>
            <View style={[styles.secs, secondsLeft <= 10 && styles.secsUrgent]}>
              <AppText variant="h3" color={secondsLeft <= 10 ? colors.danger : colors.primary}>
                {secondsLeft}s
              </AppText>
            </View>
          </Row>

          <View style={styles.payout}>
            <AppText variant="caption" color="rgba(255,255,255,0.75)">
              You earn
            </AppText>
            <AppText style={styles.payoutValue} color={colors.white} weight="bold">
              {formatINR(offer.pricing.riderPayout)}
            </AppText>
            <Row style={styles.payoutMeta}>
              <Badge label={`${offer.distanceKm.toFixed(1)} km`} icon="map-marker-distance" color={colors.primaryDark} bg={colors.accent} />
              <Badge label={`${items} item${items > 1 ? 's' : ''}`} icon="package-variant" color={colors.white} bg="rgba(255,255,255,0.15)" style={styles.ml8} />
            </Row>
          </View>

          <View style={styles.route}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: colors.accent }]} />
              <View style={styles.line} />
              <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            </View>
            <View style={styles.flex}>
              <AppText variant="small" color={colors.muted}>
                PICKUP
              </AppText>
              <AppText variant="title" numberOfLines={1}>
                {offer.storeEmoji} {offer.storeName}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {offer.storeArea}
              </AppText>
              <View style={styles.gap} />
              <AppText variant="small" color={colors.muted}>
                DROP
              </AppText>
              <AppText variant="title" numberOfLines={1}>
                {offer.address.area}, {offer.address.city}
              </AppText>
            </View>
          </View>

          <View style={[styles.pay, cod ? styles.payCod : styles.payOnline]}>
            <Icon name={cod ? 'cash' : 'check-decagram'} size={20} color={cod ? colors.accentDark : colors.success} />
            <AppText variant="title" color={cod ? colors.accentDark : colors.success} style={[styles.ml8, styles.flex]}>
              {cod ? `Cash on delivery · Collect ${formatINR(offer.pricing.total)}` : 'Prepaid · No cash to collect'}
            </AppText>
          </View>

          <Row style={styles.actions}>
            <Button title="Decline" variant="outline" icon="close" onPress={decline} style={styles.flex} />
            <View style={styles.btnGap} />
            <Button title="Accept order" icon="check-bold" size="lg" onPress={accept} style={styles.flex2} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  flex2: { flex: 2 },
  ml8: { marginLeft: 8 },
  gap: { height: 10 },
  btnGap: { width: 10 },
  backdrop: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl,
    paddingHorizontal: layout.hPad, overflow: 'hidden', ...shadow(16),
  },
  timerTrack: { height: 6, backgroundColor: colors.divider, marginHorizontal: -layout.hPad },
  timerFill: { height: 6 },
  head: { marginTop: 16 },
  bell: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  secs: {
    minWidth: 56, height: 44, borderRadius: 22, paddingHorizontal: 10, borderWidth: 2, borderColor: colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  secsUrgent: { borderColor: colors.danger },
  payout: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: 16, marginTop: 16 },
  payoutValue: { fontSize: 36, lineHeight: 46 },
  payoutMeta: { marginTop: 6 },
  route: { flexDirection: 'row', marginTop: 16 },
  rail: { width: 18, alignItems: 'center', paddingVertical: 18, marginRight: 10 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  line: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 3 },
  pay: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, marginTop: 16 },
  payCod: { backgroundColor: colors.accentLight },
  payOnline: { backgroundColor: colors.successLight },
  actions: { marginTop: 18 },
});
