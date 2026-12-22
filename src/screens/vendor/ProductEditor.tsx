import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { Alert, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Button, Card, Chip, Header, Icon, Input, Row, Screen, Toggle,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectProductsByStore } from '../../store/selectors';
import { deleteProduct, upsertProduct } from '../../store/slices/partnersSlice';
import { colors, layout, radius, shadow, spacing } from '../../theme';
import { Category, Product } from '../../types';
import { formatINR } from '../../utils/format';
import { useVendorStore } from './shared';

const EMOJIS: Record<Category, string[]> = {
  food: ['🍛', '🍗', '🍖', '🥗', '🧀', '🍤', '🐟', '🍮', '🍋', '🥞', '🍕', '🍔', '🍟', '🥤', '🍜', '🍝', '🥟', '🫖', '☕', '🍪', '🍩', '🍚', '🥖', '🍫'],
  grocery: ['🍅', '🧅', '🍌', '🍎', '🥛', '🥚', '🧀', '🍚', '🫘', '🫙', '🥔', '🧴', '🥬', '🥕', '🥑', '🌾', '🧂', '🧺', '🥨', '🍵', '🍞', '🧈', '🥣', '🍇'],
  fashion: ['👔', '👖', '👗', '👚', '👕', '🥻', '👘', '🧥', '🩳', '👟', '👞', '🩴', '👠', '👜', '🎒', '🧢', '🕶️', '⌚', '🪢', '🧣', '🧤', '🧦', '🧸', '💍'],
};

const num = (s: string) => {
  const n = parseFloat(s.replace(/[^0-9.]/g, ''));
  return isNaN(n) ? 0 : n;
};

export default function ProductEditor() {
  const nav = useNavigation<any>();
  const { productId } = (useRoute<any>().params ?? {}) as { productId?: string };
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const store = useVendorStore();
  const category: Category = store?.category ?? 'food';
  const existing = useAppSelector(s => (productId ? s.partners.products.find(p => p.id === productId) : undefined));
  const storeProducts = useAppSelector(s => selectProductsByStore(s, store?.id ?? ''));
  const pricing = useAppSelector(s => s.settings.pricing);

  const sections = useMemo(() => [...new Set(storeProducts.map(p => p.section))], [storeProducts]);

  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [section, setSection] = useState(existing?.section ?? sections[0] ?? '');
  const [newSection, setNewSection] = useState('');
  const [addingSection, setAddingSection] = useState(sections.length === 0);
  const [price, setPrice] = useState(existing ? String(existing.vendorPrice) : '');
  const [mrp, setMrp] = useState(existing?.mrp ? String(existing.mrp) : '');
  const [unit, setUnit] = useState(existing?.unit ?? '');
  const [sizes, setSizes] = useState(existing?.sizes?.join(', ') ?? '');
  const [veg, setVeg] = useState(existing?.veg ?? true);
  const [emoji, setEmoji] = useState(existing?.emoji ?? EMOJIS[category][0]);
  const [bestseller, setBestseller] = useState(existing?.bestseller ?? false);
  const [inStock, setInStock] = useState(existing?.inStock ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const vp = num(price);
  const cp = Math.round(vp * (1 + pricing.markupPct / 100));
  const commission = Math.round((vp * pricing.vendorCommissionPct) / 100);
  const youGet = vp - commission;
  const margin = cp - youGet;

  const save = () => {
    const finalSection = (addingSection ? newSection : section).trim();
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Enter item name';
    if (vp <= 0) e.price = 'Enter a valid price';
    if (!finalSection) e.section = 'Choose or add a section';
    if (mrp && num(mrp) < vp) e.mrp = 'MRP should be ≥ your price';
    setErrors(e);
    if (Object.keys(e).length) return;
    const product: Product = {
      id: existing?.id ?? 'p' + Date.now(),
      storeId: store?.id ?? '',
      name: name.trim(),
      description: description.trim() || undefined,
      vendorPrice: vp,
      mrp: mrp ? num(mrp) : undefined,
      section: finalSection,
      emoji,
      veg: category === 'food' ? veg : undefined,
      unit: category === 'grocery' && unit.trim() ? unit.trim() : undefined,
      sizes:
        category === 'fashion' && sizes.trim()
          ? sizes.split(',').map(x => x.trim()).filter(Boolean)
          : undefined,
      bestseller,
      inStock,
      color: existing?.color,
    };
    dispatch(upsertProduct(product)); // TODO: POST/PUT /vendor/products
    nav.goBack();
  };

  const remove = () =>
    Alert.alert('Delete item?', `${existing?.name} will be removed from your store.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          if (existing) dispatch(deleteProduct(existing.id));
          nav.goBack();
        },
      },
    ]);

  return (
    <Screen bg={colors.bg}>
      <Header
        title={existing ? 'Edit item' : 'Add item'}
        subtitle={store?.name}
        right={
          existing ? (
            <Pressable onPress={remove} hitSlop={10} style={styles.del}>
              <Icon name="trash-can-outline" size={22} color={colors.danger} />
            </Pressable>
          ) : undefined
        }
      />
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Card style={styles.block}>
            <AppText variant="caption" weight="medium" color={colors.textSecondary} style={styles.label}>
              Icon
            </AppText>
            <View style={styles.emojiGrid}>
              {EMOJIS[category].map(e => (
                <Pressable key={e} onPress={() => setEmoji(e)} style={[styles.emojiCell, emoji === e && styles.emojiActive]}>
                  <AppText style={styles.emoji}>{e}</AppText>
                </Pressable>
              ))}
            </View>
            <AppText variant="small" color={colors.muted}>
              Product photos can be uploaded once the backend is connected.
            </AppText>
          </Card>

          <Card style={styles.block}>
            <Input label="Item name" placeholder="e.g. Chicken Dum Biryani" value={name} onChangeText={setName} error={errors.name} />
            <Input label="Description (optional)" placeholder="Short description customers will see" value={description} onChangeText={setDescription} multiline />
            <AppText variant="caption" weight="medium" color={colors.textSecondary} style={styles.label}>
              Section
            </AppText>
            <View style={styles.chips}>
              {sections.map(s => (
                <Chip key={s} label={s} active={!addingSection && section === s} onPress={() => { setSection(s); setAddingSection(false); }} style={styles.chip} />
              ))}
              <Chip label="New section" icon="plus" active={addingSection} onPress={() => setAddingSection(true)} style={styles.chip} />
            </View>
            {addingSection ? (
              <Input placeholder="Section name" value={newSection} onChangeText={setNewSection} containerStyle={styles.mt8} />
            ) : null}
            {errors.section ? (
              <AppText variant="small" color={colors.danger}>
                {errors.section}
              </AppText>
            ) : null}
          </Card>

          <Card style={styles.block}>
            <Row>
              <Input label="Your price (₹)" prefix="₹" keyboardType="numeric" value={price} onChangeText={setPrice} error={errors.price} containerStyle={styles.flex} />
              {category !== 'food' ? (
                <>
                  <View style={styles.gap} />
                  <Input label="MRP (₹)" prefix="₹" keyboardType="numeric" value={mrp} onChangeText={setMrp} error={errors.mrp} containerStyle={styles.flex} />
                </>
              ) : null}
            </Row>
            {category === 'grocery' ? (
              <Input label="Unit / pack size" placeholder="e.g. 1 kg, 500 ml, 12 pcs" value={unit} onChangeText={setUnit} />
            ) : null}
            {category === 'fashion' ? (
              <Input label="Sizes (comma separated)" placeholder="S, M, L, XL" value={sizes} onChangeText={setSizes} autoCapitalize="characters" />
            ) : null}

            <View style={styles.preview}>
              <AppText variant="caption" weight="semibold" color={colors.primary}>
                PRICE PREVIEW
              </AppText>
              <Row style={styles.previewRow}>
                <PreviewCell label="You receive" value={formatINR(youGet)} strong />
                <PreviewCell label="AnniGo margin" value={formatINR(Math.max(0, margin))} />
                <PreviewCell label="Customer pays" value={formatINR(cp)} />
              </Row>
              <AppText variant="small" color={colors.textSecondary}>
                Margin {pricing.markupPct}% added on top{pricing.vendorCommissionPct ? ` + ${pricing.vendorCommissionPct}% commission` : ' · 0% commission'}. Delivery fee is charged separately to the customer.
              </AppText>
            </View>
          </Card>

          <Card style={styles.block}>
            {category === 'food' ? <SwitchRow label="Vegetarian" icon="leaf" value={veg} onChange={setVeg} /> : null}
            <SwitchRow label="Mark as bestseller" icon="star-outline" value={bestseller} onChange={setBestseller} />
            <SwitchRow label="In stock" icon="package-variant" value={inStock} onChange={setInStock} last />
          </Card>
        </ScrollView>
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Button title={existing ? 'Save changes' : 'Add to catalog'} icon="check" size="lg" onPress={save} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}

function PreviewCell({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={styles.cell}>
      <AppText variant={strong ? 'h3' : 'title'} weight="bold" color={strong ? colors.primary : colors.text} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="small" color={colors.textSecondary} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

function SwitchRow({ label, icon, value, onChange, last }: { label: string; icon: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return (
    <Row between style={[styles.switchRow, !last && styles.switchBorder]}>
      <Row>
        <Icon name={icon} size={20} color={colors.primary} />
        <AppText variant="body" weight="medium" style={styles.switchLabel}>
          {label}
        </AppText>
      </Row>
      <Toggle value={value} onChange={onChange} width={46} />
    </Row>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { width: 10 },
  mt8: { marginTop: 8 },
  content: { padding: layout.hPad, paddingBottom: 40 },
  block: { marginBottom: spacing.md },
  label: { marginBottom: 8 },
  del: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.dangerLight },
  emojiGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  emojiCell: {
    width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', margin: 3,
    backgroundColor: colors.bg, borderWidth: 1.5, borderColor: 'transparent',
  },
  emojiActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  emoji: { fontSize: 22, lineHeight: 30 },
  chips: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { marginBottom: 8 },
  preview: { backgroundColor: colors.primarySoft, borderRadius: radius.md, padding: 12, borderWidth: 1, borderColor: colors.primaryLight },
  previewRow: { marginVertical: 10 },
  cell: { flex: 1 },
  switchRow: { paddingVertical: 12 },
  switchBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  switchLabel: { marginLeft: 10 },
  bar: { backgroundColor: colors.white, paddingHorizontal: layout.hPad, paddingTop: 12, ...shadow(10) },
});
