import { useNavigation, useRoute } from '@react-navigation/native';
import React, { memo, useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, SectionList, StyleSheet, View } from 'react-native';
import {
  AppText, Badge, Button, EmojiTile, EmptyState, Header, Icon, InfoBanner, QtyStepper, RatingBadge, Row,
  Screen, Sheet, VegMark,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectProductsByStore } from '../../store/selectors';
import { addItem, clearCart, decrementItem } from '../../store/slices/cartSlice';
import { customerPrice } from '../../services/pricing';
import { colors, layout, ms, radius, shadow } from '../../theme';
import { Product, Store } from '../../types';
import { formatINR } from '../../utils/format';
import { CartBar, discountPct } from './parts';

// ---------------------------------------------------------------- product row
const ProductRow = memo(
  ({ product, price, mrp, qty, category, disabled, onAdd, onRemove }: {
    product: Product; price: number; mrp?: number; qty: number; category: Store['category'];
    disabled: boolean; onAdd: (p: Product) => void; onRemove: (p: Product) => void;
  }) => {
    const off = discountPct(price, mrp);
    const outOfStock = !product.inStock;
    return (
      <View style={[styles.row, outOfStock && styles.rowDim]}>
        <View style={styles.rowBody}>
          <Row style={styles.rowTop}>
            {category === 'food' ? <VegMark veg={product.veg} /> : null}
            {product.bestseller ? (
              <Badge label="Bestseller" icon="fire" color={colors.accentDark} bg={colors.accentLight} style={styles.ml6} />
            ) : null}
          </Row>
          <AppText variant="title" numberOfLines={2}>
            {product.name}
          </AppText>
          {product.unit ? (
            <AppText variant="caption" color={colors.muted}>
              {product.unit}
            </AppText>
          ) : null}
          <Row style={styles.priceRow}>
            <AppText variant="title" weight="bold">
              {formatINR(price)}
            </AppText>
            {off > 0 ? (
              <>
                <AppText variant="caption" color={colors.muted} style={styles.strike}>
                  {formatINR(mrp ?? 0)}
                </AppText>
                <AppText variant="small" weight="bold" color={colors.success} style={styles.ml6}>
                  {off}% OFF
                </AppText>
              </>
            ) : null}
          </Row>
          {product.description ? (
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={2} style={styles.desc}>
              {product.description}
            </AppText>
          ) : null}
          {product.sizes?.length ? (
            <AppText variant="small" color={colors.muted} style={styles.desc} numberOfLines={1}>
              Sizes: {product.sizes.join(' · ')}
            </AppText>
          ) : null}
        </View>
        <View style={styles.rowRight}>
          <EmojiTile emoji={product.emoji} size={ms(100)} bg={product.color ?? colors.primarySoft} rounded={radius.lg} />
          <View style={styles.stepperWrap}>
            {outOfStock ? (
              <View style={styles.oos}>
                <AppText variant="small" weight="bold" color={colors.danger}>
                  OUT OF STOCK
                </AppText>
              </View>
            ) : disabled ? (
              <View style={styles.oos}>
                <AppText variant="small" weight="bold" color={colors.muted}>
                  CLOSED
                </AppText>
              </View>
            ) : (
              <QtyStepper qty={qty} onAdd={() => onAdd(product)} onRemove={() => onRemove(product)} />
            )}
          </View>
          {product.sizes?.length && !outOfStock && !disabled ? (
            <AppText variant="small" color={colors.muted} align="center" style={styles.custom}>
              Select size
            </AppText>
          ) : null}
        </View>
      </View>
    );
  },
);

// ---------------------------------------------------------------- screen
export default function StoreScreen() {
  const nav = useNavigation<any>();
  const { storeId } = useRoute<any>().params as { storeId: string };
  const dispatch = useAppDispatch();
  const store = useAppSelector(s => s.partners.stores.find(x => x.id === storeId));
  const products = useAppSelector(s => selectProductsByStore(s, storeId));
  const pricing = useAppSelector(s => s.settings.pricing);
  const cart = useAppSelector(s => s.cart);
  const [vegOnly, setVegOnly] = useState(false);
  const [sizeFor, setSizeFor] = useState<Product | null>(null);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const listRef = useRef<SectionList<Product>>(null);

  const qtyMap = useMemo(() => {
    const m: Record<string, number> = {};
    if (cart.storeId === storeId) for (const i of cart.items) m[i.productId] = (m[i.productId] ?? 0) + i.qty;
    return m;
  }, [cart, storeId]);

  const sections = useMemo(() => {
    const filtered = vegOnly ? products.filter(p => p.veg) : products;
    const map = new Map<string, Product[]>();
    for (const p of filtered) {
      if (!map.has(p.section)) map.set(p.section, []);
      map.get(p.section)!.push(p);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [products, vegOnly]);

  const doAdd = useCallback(
    (p: Product, size?: string) => {
      const price = customerPrice(p.vendorPrice, pricing);
      const payload = {
        productId: p.id, storeId: p.storeId, name: p.name, emoji: p.emoji, vendorPrice: p.vendorPrice,
        price, size, veg: p.veg, unit: p.unit,
      };
      if (cart.storeId && cart.storeId !== p.storeId && cart.items.length) {
        Alert.alert(
          'Replace cart items?',
          'Your cart has items from another store. Do you want to discard them and add this item?',
          [
            { text: 'No', style: 'cancel' },
            {
              text: 'Replace',
              style: 'destructive',
              onPress: () => {
                dispatch(clearCart());
                dispatch(addItem(payload));
              },
            },
          ],
        );
        return;
      }
      dispatch(addItem(payload));
    },
    [cart.storeId, cart.items.length, dispatch, pricing],
  );

  const onAdd = useCallback(
    (p: Product) => {
      if (p.sizes?.length) setSizeFor(p);
      else doAdd(p);
    },
    [doAdd],
  );

  const onRemove = useCallback(
    (p: Product) => {
      // remove the most recently added size variant of this product
      const variant = [...cart.items].reverse().find(i => i.productId === p.id);
      if (variant) dispatch(decrementItem({ productId: p.id, size: variant.size }));
    },
    [cart.items, dispatch],
  );

  if (!store) {
    return (
      <Screen>
        <Header title="Store" />
        <EmptyState emoji="🏪" title="Store not found" action="Go back" onAction={() => nav.goBack()} />
      </Screen>
    );
  }

  const prices = (p: Product) => customerPrice(p.vendorPrice, pricing);
  const mrpFor = (p: Product) => (p.mrp ? Math.max(p.mrp, prices(p)) : undefined);
  const hasCart = cart.items.length > 0;

  const header = (
    <View>
      <View style={styles.infoCard}>
        <Row center={false}>
          <EmojiTile emoji={store.emoji} size={ms(72)} bg={store.color} rounded={radius.lg} />
          <View style={styles.infoBody}>
            <AppText variant="h3" numberOfLines={2}>
              {store.name}
            </AppText>
            <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
              {store.tags.join(' · ')}
            </AppText>
            <AppText variant="small" color={colors.muted} numberOfLines={1}>
              {store.address}
            </AppText>
          </View>
        </Row>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <RatingBadge value={store.rating} />
            <AppText variant="small" color={colors.muted} style={styles.statLabel}>
              {store.ratingCount}+ ratings
            </AppText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <AppText variant="title">{store.etaMins} min</AppText>
            <AppText variant="small" color={colors.muted} style={styles.statLabel}>
              Delivery
            </AppText>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <AppText variant="title">{store.distanceKm.toFixed(1)} km</AppText>
            <AppText variant="small" color={colors.muted} style={styles.statLabel}>
              Distance
            </AppText>
          </View>
        </View>
        {store.offer ? (
          <Row style={styles.offer}>
            <Icon name="ticket-percent" size={18} color={colors.accentDark} />
            <AppText variant="caption" weight="semibold" color={colors.accentDark} style={styles.ml6}>
              {store.offer}
            </AppText>
          </Row>
        ) : null}
        {store.pureVeg ? (
          <Badge label="Pure Veg restaurant" icon="leaf" color={colors.success} bg={colors.successLight} style={styles.mt10} />
        ) : null}
      </View>

      {!store.isOpen ? (
        <InfoBanner
          text="This store is closed right now. You can browse the menu but ordering is paused."
          icon="store-clock-outline"
          color={colors.danger}
          bg={colors.dangerLight}
          style={styles.closed}
        />
      ) : null}

      {store.category === 'food' && !store.pureVeg ? (
        <Pressable onPress={() => setVegOnly(v => !v)} style={styles.vegToggle}>
          <View style={[styles.vegBox, vegOnly && styles.vegBoxOn]}>
            {vegOnly ? <Icon name="check" size={14} color={colors.white} /> : null}
          </View>
          <AppText variant="caption" weight="medium">
            Veg only
          </AppText>
        </Pressable>
      ) : null}

      {/* section jump chips */}
      {sections.length > 1 ? (
        <View style={styles.chips}>
          {sections.map((s, i) => {
            const active = activeSection === s.title;
            return (
              <Pressable
                key={s.title}
                onPress={() => {
                  setActiveSection(s.title);
                  listRef.current?.scrollToLocation({ sectionIndex: i, itemIndex: 0, viewOffset: 40, animated: true });
                }}
                style={[styles.chip, active && styles.chipActive]}>
                <AppText variant="small" weight="semibold" color={active ? colors.white : colors.text}>
                  {s.title} ({s.data.length})
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );

  return (
    <Screen bg={colors.white}>
      <Header
        title={store.name}
        subtitle={`${store.area} · ${store.etaMins} mins`}
        right={
          <Pressable hitSlop={10} onPress={() => nav.navigate('Search', { category: store.category })}>
            <Icon name="magnify" size={24} color={colors.text} />
          </Pressable>
        }
      />
      <SectionList
        ref={listRef}
        sections={sections}
        keyExtractor={p => p.id}
        ListHeaderComponent={header}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHead}>
            <AppText variant="h3">{section.title}</AppText>
            <AppText variant="small" color={colors.muted}>
              {section.data.length} items
            </AppText>
          </View>
        )}
        renderItem={({ item }) => (
          <ProductRow
            product={item}
            price={prices(item)}
            mrp={mrpFor(item)}
            qty={qtyMap[item.id] ?? 0}
            category={store.category}
            disabled={!store.isOpen}
            onAdd={onAdd}
            onRemove={onRemove}
          />
        )}
        ListEmptyComponent={<EmptyState emoji="🍽️" title="No items" message="Nothing available in this filter." />}
        onScrollToIndexFailed={() => {}}
        contentContainerStyle={{ paddingBottom: hasCart ? 120 : 40 }}
        initialNumToRender={10}
        windowSize={9}
        showsVerticalScrollIndicator={false}
      />
      <CartBar />

      {/* fashion size picker */}
      <Sheet visible={!!sizeFor} onClose={() => setSizeFor(null)} title="Select size">
        {sizeFor ? (
          <View>
            <Row style={styles.sizeHead}>
              <EmojiTile emoji={sizeFor.emoji} size={56} />
              <View style={styles.infoBody}>
                <AppText variant="title" numberOfLines={1}>
                  {sizeFor.name}
                </AppText>
                <AppText variant="title" weight="bold" color={colors.primary}>
                  {formatINR(prices(sizeFor))}
                </AppText>
              </View>
            </Row>
            <View style={styles.sizes}>
              {sizeFor.sizes!.map(sz => {
                const inCart = cart.items.find(i => i.productId === sizeFor.id && i.size === sz)?.qty ?? 0;
                return (
                  <Pressable
                    key={sz}
                    onPress={() => {
                      doAdd(sizeFor, sz);
                      setSizeFor(null);
                    }}
                    style={[styles.size, inCart > 0 && styles.sizeOn]}>
                    <AppText variant="title" color={inCart > 0 ? colors.white : colors.text}>
                      {sz}
                    </AppText>
                    {inCart > 0 ? (
                      <AppText variant="small" color={colors.accent}>
                        ×{inCart}
                      </AppText>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <Button title="Size guide" variant="ghost" icon="ruler" onPress={() => Alert.alert('Size guide', 'Size charts will come from the store catalogue.')} />
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  ml6: { marginLeft: 6 },
  mt10: { marginTop: 10 },
  infoCard: {
    margin: layout.hPad, padding: 16, backgroundColor: colors.white, borderRadius: radius.lg, ...shadow(4),
  },
  infoBody: { flex: 1, marginLeft: 14 },
  statsRow: {
    flexDirection: 'row', marginTop: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.divider,
  },
  stat: { flex: 1, alignItems: 'center' },
  statLabel: { marginTop: 4 },
  statDivider: { width: 1, backgroundColor: colors.divider },
  offer: {
    marginTop: 14, backgroundColor: colors.accentLight, padding: 10, borderRadius: radius.md,
  },
  closed: { marginHorizontal: layout.hPad, marginBottom: 12 },
  vegToggle: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.hPad, marginBottom: 6, alignSelf: 'flex-start' },
  vegBox: {
    width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: colors.veg, marginRight: 8,
    alignItems: 'center', justifyContent: 'center',
  },
  vegBoxOn: { backgroundColor: colors.veg },
  chips: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: layout.hPad, gap: 8, paddingVertical: 8 },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.bg,
    borderWidth: 1, borderColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sectionHead: {
    flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', backgroundColor: colors.white,
    paddingHorizontal: layout.hPad, paddingTop: 14, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  row: {
    flexDirection: 'row', paddingHorizontal: layout.hPad, paddingVertical: 16, borderBottomWidth: 1,
    borderBottomColor: colors.divider, backgroundColor: colors.white,
  },
  rowDim: { opacity: 0.55 },
  rowBody: { flex: 1, paddingRight: 12 },
  rowTop: { marginBottom: 4, minHeight: 16 },
  priceRow: { marginTop: 4, flexWrap: 'wrap' },
  strike: { textDecorationLine: 'line-through', marginLeft: 8 },
  desc: { marginTop: 6 },
  rowRight: { alignItems: 'center', width: ms(110) },
  stepperWrap: { marginTop: -18 },
  oos: {
    height: ms(34), paddingHorizontal: 8, borderRadius: radius.sm, backgroundColor: colors.white, alignItems: 'center',
    justifyContent: 'center', borderWidth: 1, borderColor: colors.border, ...shadow(2),
  },
  custom: { marginTop: 4 },
  sizeHead: { marginBottom: 16 },
  sizes: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 12 },
  size: {
    minWidth: ms(64), height: ms(52), borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12,
  },
  sizeOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
