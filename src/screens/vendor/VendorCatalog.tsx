import { useNavigation } from '@react-navigation/native';
import React, { memo, useCallback, useMemo, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import {
  AppText, Badge, EmojiTile, EmptyState, Header, Icon, Input, Row, Screen, Toggle, VegMark,
} from '../../components';
import { customerPrice } from '../../services/pricing';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectProductsByStore } from '../../store/selectors';
import { toggleProductStock } from '../../store/slices/partnersSlice';
import { colors, layout, ms, radius, shadow } from '../../theme';
import { Product } from '../../types';
import { formatINR } from '../../utils/format';
import { useVendorStore } from './shared';

const ProductRow = memo(
  ({ p, markupPct, onOpen, onToggle }: {
    p: Product; markupPct: number; onOpen: (id: string) => void; onToggle: (id: string) => void;
  }) => {
    const cp = Math.round(p.vendorPrice * (1 + markupPct / 100));
    return (
      <Pressable onPress={() => onOpen(p.id)} style={[styles.row, !p.inStock && styles.rowOut]} android_ripple={{ color: colors.primaryLight }}>
        <EmojiTile emoji={p.emoji} size={ms(54)} bg={p.color ?? colors.primarySoft} />
        <View style={styles.info}>
          <Row>
            <VegMark veg={p.veg} />
            <AppText variant="title" numberOfLines={1} style={styles.name}>
              {p.name}
            </AppText>
          </Row>
          <Row style={styles.prices}>
            <AppText variant="body" weight="bold" color={colors.primary}>
              {formatINR(p.vendorPrice)}
            </AppText>
            {p.unit ? (
              <AppText variant="small" color={colors.muted}>
                {'  '}/ {p.unit}
              </AppText>
            ) : null}
          </Row>
          <AppText variant="small" color={colors.textSecondary}>
            Customer sees {formatINR(cp)}
          </AppText>
          {p.bestseller ? <Badge label="Bestseller" icon="star" color={colors.accentDark} bg={colors.accentLight} style={styles.badge} /> : null}
        </View>
        <View style={styles.stock}>
          <Toggle value={p.inStock} onChange={() => onToggle(p.id)} width={44} />
          <AppText variant="small" color={p.inStock ? colors.success : colors.muted} style={styles.stockLabel}>
            {p.inStock ? 'In stock' : 'Out'}
          </AppText>
        </View>
      </Pressable>
    );
  },
);

export default function VendorCatalog() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const store = useVendorStore();
  const products = useAppSelector(s => selectProductsByStore(s, store?.id ?? ''));
  const markupPct = useAppSelector(s => s.settings.pricing.markupPct);
  const pricing = useAppSelector(s => s.settings.pricing);
  const [q, setQ] = useState('');

  const sections = useMemo(() => {
    const term = q.trim().toLowerCase();
    const map = new Map<string, Product[]>();
    for (const p of products) {
      if (term && !p.name.toLowerCase().includes(term)) continue;
      if (!map.has(p.section)) map.set(p.section, []);
      map.get(p.section)!.push(p);
    }
    return [...map.entries()].map(([title, data]) => ({ title, data }));
  }, [products, q]);

  const outCount = useMemo(() => products.filter(p => !p.inStock).length, [products]);
  const onOpen = useCallback((id: string) => nav.navigate('ProductEditor', { productId: id }), [nav]);
  const onToggle = useCallback((id: string) => dispatch(toggleProductStock(id)), [dispatch]);

  return (
    <Screen>
      <Header back={false} title="Catalog" subtitle={`${products.length} items · ${outCount} out of stock`} />
      <View style={styles.searchWrap}>
        <Input icon="magnify" placeholder="Search your items" value={q} onChangeText={setQ} containerStyle={styles.search} returnKeyType="search" />
        <AppText variant="small" color={colors.textSecondary} style={styles.hint}>
          Set your price — AnniGo adds a {pricing.markupPct}% margin for customers (e.g. ₹100 → {formatINR(customerPrice(100, pricing))}).
        </AppText>
      </View>
      <SectionList
        sections={sections}
        keyExtractor={p => p.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        initialNumToRender={10}
        renderSectionHeader={({ section }) => (
          <AppText variant="caption" weight="semibold" color={colors.textSecondary} style={styles.sectionTitle}>
            {section.title.toUpperCase()} · {section.data.length}
          </AppText>
        )}
        renderItem={({ item }) => <ProductRow p={item} markupPct={markupPct} onOpen={onOpen} onToggle={onToggle} />}
        ListEmptyComponent={<EmptyState emoji="🗂️" title={q ? 'No matching items' : 'No items yet'} message="Add items customers can order from your store." />}
      />
      <Pressable onPress={() => nav.navigate('ProductEditor', {})} style={styles.fab}>
        <Icon name="plus" size={22} color={colors.primaryDark} />
        <AppText variant="title" color={colors.primaryDark} style={styles.fabText}>
          Add item
        </AppText>
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  searchWrap: { paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.white },
  search: { marginBottom: 6 },
  hint: { marginBottom: 10 },
  list: { paddingHorizontal: layout.hPad, paddingBottom: 100 },
  sectionTitle: { marginTop: 18, marginBottom: 8 },
  row: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.lg,
    padding: 12, marginBottom: 10, ...shadow(1),
  },
  rowOut: { opacity: 0.6 },
  info: { flex: 1, marginHorizontal: 12 },
  name: { marginLeft: 6, flex: 1 },
  prices: { marginTop: 2 },
  badge: { marginTop: 6 },
  stock: { alignItems: 'center' },
  stockLabel: { marginTop: 4 },
  fab: {
    position: 'absolute', right: layout.hPad, bottom: 16, flexDirection: 'row', alignItems: 'center',
    backgroundColor: colors.accent, paddingHorizontal: 18, height: 50, borderRadius: 25, ...shadow(8),
  },
  fabText: { marginLeft: 6 },
});
