import React, { memo, useEffect, useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Badge, Button, Card, Chip, DashedDivider, Header, Icon, KV, Row, Screen, SectionHeader, Toggle,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { resetPricing, updatePricing } from '../../store/slices/settingsSlice';
import { computePricing, DEFAULT_PRICING, formatINR } from '../../services/pricing';
import { colors, fonts, layout, ms, radius, shadow } from '../../theme';
import { PaymentMethod, PricingSettings as PS } from '../../types';

type NumKey = Exclude<keyof PS, 'codEnabled'>;

const FIELDS: { group: string; items: { key: NumKey; label: string; hint: string; unit: '%' | '₹' | 'km'; step: number }[] }[] = [
  {
    group: 'AnniGo margin',
    items: [
      { key: 'markupPct', label: 'Markup on vendor price', hint: 'Added on top of vendor price, paid by customer', unit: '%', step: 1 },
      { key: 'vendorCommissionPct', label: 'Vendor commission', hint: 'Deducted from vendor payout (0 at launch)', unit: '%', step: 1 },
      { key: 'platformFee', label: 'Platform fee per order', hint: 'Flat fee shown on customer bill', unit: '₹', step: 1 },
    ],
  },
  {
    group: 'Customer delivery fee',
    items: [
      { key: 'deliveryBaseFee', label: 'Base delivery fee', hint: 'Charged up to the base distance', unit: '₹', step: 1 },
      { key: 'deliveryBaseKm', label: 'Base distance', hint: 'Distance covered by base fee', unit: 'km', step: 0.5 },
      { key: 'deliveryPerKm', label: 'Per extra km', hint: 'Beyond the base distance', unit: '₹', step: 1 },
      { key: 'freeDeliveryAbove', label: 'Free delivery above', hint: 'Item total for free delivery', unit: '₹', step: 50 },
    ],
  },
  {
    group: 'Delivery partner pay',
    items: [
      { key: 'riderBasePay', label: 'Base pay per delivery', hint: 'Fixed amount per order', unit: '₹', step: 1 },
      { key: 'riderPerKm', label: 'Pay per km', hint: 'Store → customer distance', unit: '₹', step: 1 },
    ],
  },
  {
    group: 'Payments',
    items: [
      { key: 'gatewayPct', label: 'Razorpay gateway fee', hint: 'Absorbed by AnniGo on online payments', unit: '%', step: 0.1 },
      { key: 'codLimit', label: 'COD order limit', hint: 'Max order value for cash on delivery', unit: '₹', step: 100 },
    ],
  },
];

const round = (n: number) => Math.round(n * 100) / 100;

const NumberField = memo(
  ({ label, hint, unit, step, value, onChange }: {
    label: string; hint: string; unit: string; step: number; value: number; onChange: (n: number) => void;
  }) => {
    const [text, setText] = useState(String(value));
    useEffect(() => setText(String(value)), [value]);
    return (
      <Row style={styles.field}>
        <View style={styles.flex}>
          <AppText variant="body" weight="medium">
            {label}
          </AppText>
          <AppText variant="small" color={colors.muted}>
            {hint}
          </AppText>
        </View>
        <Row style={styles.stepper}>
          <Pressable hitSlop={6} onPress={() => onChange(Math.max(0, round(value - step)))} style={styles.stepBtn}>
            <Icon name="minus" size={16} color={colors.primary} />
          </Pressable>
          <View style={styles.valueBox}>
            {unit === '₹' ? <AppText variant="caption" color={colors.muted}>₹</AppText> : null}
            <TextInput
              value={text}
              onChangeText={t => {
                const clean = t.replace(/[^0-9.]/g, '');
                setText(clean);
                const n = parseFloat(clean);
                if (!isNaN(n)) onChange(n);
              }}
              onBlur={() => setText(String(value))}
              keyboardType="decimal-pad"
              style={styles.valueInput}
              selectTextOnFocus
              maxLength={6}
            />
            {unit !== '₹' ? <AppText variant="caption" color={colors.muted}>{unit}</AppText> : null}
          </View>
          <Pressable hitSlop={6} onPress={() => onChange(round(value + step))} style={styles.stepBtn}>
            <Icon name="plus" size={16} color={colors.primary} />
          </Pressable>
        </Row>
      </Row>
    );
  },
);

export default function PricingSettings() {
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const saved = useAppSelector(s => s.settings.pricing);
  const [draft, setDraft] = useState<PS>(saved);
  const [price, setPrice] = useState('150');
  const [km, setKm] = useState('2.5');
  const [method, setMethod] = useState<PaymentMethod>('razorpay');

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);
  const set = (k: keyof PS, v: number | boolean) => setDraft(d => ({ ...d, [k]: v }));

  const preview = useMemo(() => {
    const vp = parseFloat(price) || 0;
    const d = parseFloat(km) || 0;
    return computePricing([{ vendorPrice: vp, qty: 1 }], d, method, draft);
  }, [price, km, method, draft]);
  const loss = preview.platformProfit < 0;

  const save = () => {
    dispatch(updatePricing(draft));
    Alert.alert('Pricing updated', 'New prices apply to all orders placed from now on.');
  };
  const reset = () =>
    Alert.alert('Reset to launch defaults?', 'All pricing values go back to the default launch plan.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset',
        style: 'destructive',
        onPress: () => {
          dispatch(resetPricing());
          setDraft(DEFAULT_PRICING);
        },
      },
    ]);

  return (
    <Screen>
      <Header
        title="Pricing & commission"
        subtitle="Applies to new orders"
        right={
          <Pressable onPress={reset} hitSlop={8}>
            <AppText variant="caption" weight="semibold" color={colors.danger}>
              Reset
            </AppText>
          </Pressable>
        }
      />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* live calculator */}
          <Card style={styles.calc}>
            <Row between>
              <AppText variant="h3">Live order preview</AppText>
              {loss ? (
                <Badge label="Loss per order" icon="alert-outline" color={colors.danger} bg={colors.dangerLight} />
              ) : (
                <Badge label="Profitable" icon="check" color={colors.success} bg={colors.successLight} />
              )}
            </Row>
            <Row style={styles.calcInputs}>
              <View style={styles.calcBox}>
                <AppText variant="small" color={colors.muted}>
                  Vendor price ₹
                </AppText>
                <TextInput value={price} onChangeText={t => setPrice(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" style={styles.calcInput} maxLength={6} />
              </View>
              <View style={styles.calcBox}>
                <AppText variant="small" color={colors.muted}>
                  Distance km
                </AppText>
                <TextInput value={km} onChangeText={t => setKm(t.replace(/[^0-9.]/g, ''))} keyboardType="decimal-pad" style={styles.calcInput} maxLength={4} />
              </View>
            </Row>
            <Row style={styles.methods}>
              <Chip label="Online (Razorpay)" icon="credit-card-outline" active={method === 'razorpay'} onPress={() => setMethod('razorpay')} />
              <Chip label="COD" icon="cash" active={method === 'cod'} onPress={() => setMethod('cod')} />
            </Row>
            <KV k="Customer item price" v={formatINR(preview.itemTotal)} />
            <KV k="Delivery fee" v={preview.deliveryFee ? formatINR(preview.deliveryFee) : 'FREE'} />
            <KV k="Platform fee" v={formatINR(preview.platformFee)} />
            <KV k="Customer pays" v={formatINR(preview.total)} bold />
            <DashedDivider />
            <KV k="Vendor gets" v={formatINR(preview.vendorPayout, 2)} />
            <KV k="Rider gets" v={formatINR(preview.riderPayout)} />
            <KV k="Razorpay fee" v={formatINR(preview.gatewayFee, 2)} />
            <View style={[styles.profit, { backgroundColor: loss ? colors.dangerLight : colors.successLight }]}>
              <AppText variant="title" color={loss ? colors.danger : colors.success}>
                AnniGo profit / order
              </AppText>
              <AppText variant="h3" color={loss ? colors.danger : colors.success}>
                {formatINR(preview.platformProfit, 2)}
              </AppText>
            </View>
          </Card>

          {FIELDS.map(g => (
            <View key={g.group}>
              <SectionHeader title={g.group} />
              <Card>
                {g.items.map((f, i) => (
                  <View key={f.key} style={i > 0 ? styles.sep : undefined}>
                    <NumberField label={f.label} hint={f.hint} unit={f.unit} step={f.step} value={draft[f.key]} onChange={n => set(f.key, n)} />
                  </View>
                ))}
                {g.group === 'Payments' ? (
                  <Row style={[styles.field, styles.sep]}>
                    <View style={styles.flex}>
                      <AppText variant="body" weight="medium">
                        Cash on delivery
                      </AppText>
                      <AppText variant="small" color={colors.muted}>
                        Riders collect cash and deposit it back
                      </AppText>
                    </View>
                    <Toggle value={draft.codEnabled} onChange={v => set('codEnabled', v)} />
                  </Row>
                ) : null}
              </Card>
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.flex}>
          <AppText variant="caption" color={colors.textSecondary}>
            {dirty ? 'Unsaved changes' : 'All changes saved'}
          </AppText>
          <AppText variant="title" color={loss ? colors.danger : colors.success}>
            {formatINR(preview.platformProfit, 2)} / order
          </AppText>
        </View>
        <Button title="Save pricing" icon="content-save-outline" onPress={save} disabled={!dirty} full={false} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { padding: layout.hPad, paddingBottom: 40 },
  calc: { borderWidth: 1.5, borderColor: colors.primaryLight },
  calcInputs: { marginTop: 12, gap: 10 },
  calcBox: { flex: 1, backgroundColor: colors.bg, borderRadius: radius.md, paddingHorizontal: 12, paddingTop: 8 },
  calcInput: { fontFamily: fonts.semibold, fontSize: ms(17), color: colors.text, paddingVertical: 4 },
  methods: { marginVertical: 12 },
  profit: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: radius.md, marginTop: 8 },
  field: { paddingVertical: 8 },
  sep: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  stepper: { marginLeft: 10 },
  stepBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  valueBox: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minWidth: ms(64), marginHorizontal: 6,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.sm, paddingHorizontal: 6, height: 36,
  },
  valueInput: { fontFamily: fonts.semibold, fontSize: ms(14), color: colors.text, padding: 0, minWidth: 28, textAlign: 'center' },
  bar: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.white, ...shadow(10),
  },
});
