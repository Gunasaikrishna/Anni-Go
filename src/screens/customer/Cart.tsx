import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Button, Card, DashedDivider, EmojiTile, EmptyState, Header, Icon, InfoBanner, Input, KV,
  QtyStepper, Row, Screen, VegMark,
} from '../../components';
import { computePricing, deliveryFeeFor } from '../../services/pricing';
import { useAppDispatch, useAppSelector } from '../../store';
import { checkout } from '../../store/actions';
import { addItem, decrementItem, setInstructions } from '../../store/slices/cartSlice';
import { colors, layout, radius, shadow } from '../../theme';
import { PaymentMethod } from '../../types';
import { formatINR } from '../../utils/format';

export default function Cart() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const cart = useAppSelector(s => s.cart);
  const store = useAppSelector(s => s.partners.stores.find(x => x.id === s.cart.storeId));
  const products = useAppSelector(s => s.partners.products);
  const pricing = useAppSelector(s => s.settings.pricing);
  const address = useAppSelector(s => {
    const u = s.auth.user;
    return u?.addresses?.find(a => a.id === s.auth.selectedAddressId) ?? u?.addresses?.[0];
  });
  const [method, setMethod] = useState<PaymentMethod>('razorpay');
  const [placing, setPlacing] = useState(false);

  const bill = useMemo(
    () => (store ? computePricing(cart.items, store.distanceKm, method, pricing) : null),
    [cart.items, store, method, pricing],
  );

  const savings = useMemo(() => {
    let mrpSave = 0;
    for (const i of cart.items) {
      const p = products.find(x => x.id === i.productId);
      if (p?.mrp && p.mrp > i.price) mrpSave += (p.mrp - i.price) * i.qty;
    }
    const freeDelivery = bill && store && bill.deliveryFee === 0 ? deliveryFeeFor(0, store.distanceKm, pricing) : 0;
    return { mrpSave, freeDelivery, total: mrpSave + freeDelivery };
  }, [cart.items, products, bill, store, pricing]);

  if (placing && cart.items.length === 0) {
    // order already created; keep a calm screen while navigation swaps to tracking
    return (
      <Screen>
        <View style={styles.placingWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
          <AppText variant="title" style={styles.placingText}>
            Placing your order…
          </AppText>
        </View>
      </Screen>
    );
  }

  if (!store || cart.items.length === 0 || !bill) {
    return (
      <Screen>
        <Header title="Cart" />
        <EmptyState
          emoji="🛒"
          title="Your cart is empty"
          message="Good food, fresh groceries and the latest fashion are a tap away."
          action="Start shopping"
          onAction={() => nav.navigate('CustomerTabs', { screen: 'Home' })}
        />
      </Screen>
    );
  }

  const codBlocked = !pricing.codEnabled
    ? 'Cash on delivery is currently unavailable'
    : bill.total > pricing.codLimit
      ? `Cash on delivery is available for orders up to ${formatINR(pricing.codLimit)}`
      : null;
  const effectiveMethod: PaymentMethod = codBlocked && method === 'cod' ? 'razorpay' : method;
  const toFree = pricing.freeDeliveryAbove - bill.itemTotal;

  const placeOrder = () => {
    if (!address) {
      Alert.alert('Add an address', 'Please add a delivery address to continue.', [
        { text: 'Add address', onPress: () => nav.navigate('Addresses') },
      ]);
      return;
    }
    if (!store.isOpen) {
      Alert.alert('Store closed', `${store.name} is not accepting orders right now.`);
      return;
    }
    if (effectiveMethod === 'razorpay') {
      nav.navigate('Payment', { method: 'razorpay' });
      return;
    }
    setPlacing(true);
    // small delay mimics the API round-trip and prevents double taps
    setTimeout(() => {
      const orderId = dispatch(checkout('cod'));
      if (orderId) nav.reset({ index: 1, routes: [{ name: 'CustomerTabs' }, { name: 'OrderTracking', params: { orderId, justPlaced: true } }] });
      else setPlacing(false);
    }, 600);
  };

  return (
    <Screen>
      <Header title={store.name} subtitle={`${store.etaMins} mins to ${address?.label ?? 'you'}`} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {savings.total > 0 ? (
          <Row style={styles.saveBanner}>
            <Icon name="party-popper" size={18} color={colors.success} />
            <AppText variant="caption" weight="semibold" color={colors.success} style={styles.ml8}>
              Yay! You are saving {formatINR(savings.total)} on this order
            </AppText>
          </Row>
        ) : null}

        {/* items */}
        <Card>
          {cart.items.map((i, idx) => (
            <View key={i.productId + (i.size ?? '')}>
              {idx > 0 ? <View style={styles.itemDivider} /> : null}
              <Row>
                <EmojiTile emoji={i.emoji} size={44} bg={colors.primarySoft} />
                <View style={styles.itemBody}>
                  <Row>
                    {store.category === 'food' ? <VegMark veg={i.veg} /> : null}
                    <AppText variant="title" numberOfLines={1} style={[styles.flex, store.category === 'food' && styles.ml6]}>
                      {i.name}
                    </AppText>
                  </Row>
                  <AppText variant="small" color={colors.muted}>
                    {[i.unit, i.size ? `Size ${i.size}` : null, formatINR(i.price) + ' each'].filter(Boolean).join(' · ')}
                  </AppText>
                </View>
                <View style={styles.itemRight}>
                  <QtyStepper
                    compact
                    qty={i.qty}
                    onAdd={() => dispatch(addItem({ ...i }))}
                    onRemove={() => dispatch(decrementItem({ productId: i.productId, size: i.size }))}
                  />
                  <AppText variant="caption" weight="semibold" style={styles.lineTotal}>
                    {formatINR(i.price * i.qty)}
                  </AppText>
                </View>
              </Row>
            </View>
          ))}
          <Pressable onPress={() => nav.navigate('Store', { storeId: store.id })} style={styles.addMore}>
            <Icon name="plus-circle-outline" size={18} color={colors.primary} />
            <AppText variant="caption" weight="semibold" color={colors.primary} style={styles.ml6}>
              Add more items
            </AppText>
          </Pressable>
        </Card>

        <Input
          placeholder={store.category === 'food' ? 'Cooking requests? e.g. less spicy' : 'Any instructions for the store / rider?'}
          icon="note-edit-outline"
          value={cart.instructions}
          onChangeText={t => dispatch(setInstructions(t))}
          containerStyle={styles.instructions}
          maxLength={160}
        />

        {toFree > 0 && bill.deliveryFee > 0 ? (
          <InfoBanner
            icon="moped-outline"
            text={`Add items worth ${formatINR(toFree)} more for FREE delivery`}
            color={colors.primary}
            bg={colors.primaryLight}
            style={styles.mb14}
          />
        ) : null}

        {/* address */}
        <Card style={styles.mb14}>
          <Row center={false}>
            <View style={styles.addrIcon}>
              <Icon name={address?.label === 'Work' ? 'briefcase' : 'home'} size={20} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <AppText variant="title">Deliver to {address?.label ?? '—'}</AppText>
              <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
                {address ? `${address.line}, ${address.area}, ${address.city} ${address.pincode}` : 'No address selected'}
              </AppText>
            </View>
            <Pressable onPress={() => nav.navigate('Addresses')} hitSlop={10}>
              <AppText variant="caption" weight="bold" color={colors.primary}>
                {address ? 'CHANGE' : 'ADD'}
              </AppText>
            </Pressable>
          </Row>
        </Card>

        {/* bill */}
        <Card style={styles.mb14}>
          <AppText variant="h3" style={styles.mb8}>
            Bill details
          </AppText>
          <KV k="Item total" v={formatINR(bill.itemTotal)} strike={savings.mrpSave > 0 ? formatINR(bill.itemTotal + savings.mrpSave) : undefined} />
          <KV
            k={`Delivery fee · ${store.distanceKm.toFixed(1)} km`}
            v={bill.deliveryFee === 0 ? 'FREE' : formatINR(bill.deliveryFee)}
            color={bill.deliveryFee === 0 ? colors.success : undefined}
            strike={bill.deliveryFee === 0 && savings.freeDelivery ? formatINR(savings.freeDelivery) : undefined}
          />
          <KV k="Platform fee" v={formatINR(bill.platformFee)} />
          {bill.discount > 0 ? <KV k="Discount" v={'-' + formatINR(bill.discount)} color={colors.success} /> : null}
          <DashedDivider />
          <KV k="To pay" v={formatINR(bill.total)} bold />
        </Card>

        {/* payment */}
        <Card style={styles.mb14}>
          <AppText variant="h3" style={styles.mb8}>
            Payment method
          </AppText>
          <PayOption
            active={effectiveMethod === 'razorpay'}
            icon="shield-check"
            title="Pay online"
            sub="UPI, cards, net banking & wallets · secured by Razorpay"
            onPress={() => setMethod('razorpay')}
          />
          <PayOption
            active={effectiveMethod === 'cod'}
            icon="cash"
            title="Cash on delivery"
            sub={codBlocked ?? 'Pay cash or UPI to the delivery partner'}
            disabled={!!codBlocked}
            onPress={() => setMethod('cod')}
          />
        </Card>

        <Row style={styles.policy} center={false}>
          <Icon name="information-outline" size={16} color={colors.muted} />
          <AppText variant="small" color={colors.muted} style={styles.policyText}>
            Orders can be cancelled until the store starts preparing. Online payments are refunded to the source within 3-5 days.
          </AppText>
        </Row>
      </ScrollView>

      {/* footer */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.footTotal}>
          <AppText variant="h3">{formatINR(bill.total)}</AppText>
          <AppText variant="small" color={colors.primary} weight="semibold">
            {effectiveMethod === 'cod' ? 'CASH ON DELIVERY' : 'PAY ONLINE'}
          </AppText>
        </View>
        <Button
          title={effectiveMethod === 'cod' ? 'Place order' : 'Proceed to pay'}
          iconRight="arrow-right"
          onPress={placeOrder}
          loading={placing}
          style={styles.flex}
          size="lg"
        />
      </View>
    </Screen>
  );
}

function PayOption({ active, icon, title, sub, onPress, disabled }: {
  active: boolean; icon: string; title: string; sub: string; onPress: () => void; disabled?: boolean;
}) {
  return (
    <Pressable onPress={onPress} disabled={disabled} style={[styles.pay, active && styles.payActive, disabled && styles.payDisabled]}>
      <View style={[styles.payIcon, active && styles.payIconActive]}>
        <Icon name={icon} size={20} color={active ? colors.white : colors.primary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="title">{title}</AppText>
        <AppText variant="small" color={disabled ? colors.danger : colors.textSecondary} numberOfLines={2}>
          {sub}
        </AppText>
      </View>
      <Icon name={active ? 'radiobox-marked' : 'radiobox-blank'} size={22} color={active ? colors.primary : colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  placingWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  placingText: { marginTop: 14 },
  flex: { flex: 1 },
  ml6: { marginLeft: 6 },
  ml8: { marginLeft: 8 },
  mb8: { marginBottom: 8 },
  mb14: { marginBottom: 14 },
  scroll: { padding: layout.hPad, paddingBottom: 30 },
  saveBanner: { backgroundColor: colors.successLight, padding: 12, borderRadius: radius.md, marginBottom: 14 },
  itemDivider: { height: 1, backgroundColor: colors.divider, marginVertical: 12 },
  itemBody: { flex: 1, marginHorizontal: 10 },
  itemRight: { alignItems: 'flex-end' },
  lineTotal: { marginTop: 4 },
  addMore: { flexDirection: 'row', alignItems: 'center', marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.divider },
  instructions: { marginTop: 14 },
  addrIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center',
    justifyContent: 'center', marginRight: 12,
  },
  pay: {
    flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: radius.md, borderWidth: 1.5,
    borderColor: colors.border, marginTop: 10, gap: 12,
  },
  payActive: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  payDisabled: { opacity: 0.6 },
  payIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  payIconActive: { backgroundColor: colors.primary },
  policy: { paddingHorizontal: 4 },
  policyText: { flex: 1, marginLeft: 6 },
  footer: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.white,
    borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, ...shadow(12), gap: 14,
  },
  footTotal: { minWidth: 90 },
});
