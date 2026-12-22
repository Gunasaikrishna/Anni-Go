import { useNavigation, useRoute } from '@react-navigation/native';
import React, { useDeferredValue, useMemo, useState } from 'react';
import { FlatList, Keyboard, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText, Chip, EmojiTile, EmptyState, Icon, RatingBadge, Row, Screen } from '../../components';
import { CATEGORY_META } from '../../data/catalog';
import { customerPrice } from '../../services/pricing';
import { useAppSelector } from '../../store';
import { colors, fonts, layout, ms, radius } from '../../theme';
import { Category, Product, Store } from '../../types';
import { formatINR } from '../../utils/format';

type Result =
  | { kind: 'store'; key: string; store: Store }
  | { kind: 'product'; key: string; product: Product; store: Store };

const POPULAR: Record<Category | 'all', string[]> = {
  all: ['Biryani', 'Milk', 'Pizza', 'Saree', 'Tomato', 'Sneakers'],
  food: ['Biryani', 'Pizza', 'Dosa', 'Burger', 'Chai', 'Noodles'],
  grocery: ['Milk', 'Tomato', 'Rice', 'Eggs', 'Bread', 'Atta'],
  fashion: ['Shirt', 'Saree', 'Kurta', 'Sneakers', 'Dress', 'Kids'],
};
const CATS: (Category | 'all')[] = ['all', 'food', 'grocery', 'fashion'];

export default function Search() {
  const nav = useNavigation<any>();
  const params = (useRoute<any>().params ?? {}) as { category?: Category };
  const [cat, setCat] = useState<Category | 'all'>(params.category ?? 'all');
  const [q, setQ] = useState('');
  const query = useDeferredValue(q.trim().toLowerCase());
  const stores = useAppSelector(s => s.partners.stores);
  const products = useAppSelector(s => s.partners.products);
  const pricing = useAppSelector(s => s.settings.pricing);
  const [recent, setRecent] = useState<string[]>([]);

  const results = useMemo<Result[]>(() => {
    if (query.length < 2) return [];
    const storeById = new Map(stores.map(s => [s.id, s]));
    const inCat = (s?: Store) => !!s && (cat === 'all' || s.category === cat);
    const storeHits: Result[] = stores
      .filter(s => inCat(s) && (s.name.toLowerCase().includes(query) || s.tags.some(t => t.toLowerCase().includes(query))))
      .map(s => ({ kind: 'store', key: 's' + s.id, store: s }));
    const productHits: Result[] = products
      .filter(p => inCat(storeById.get(p.storeId)) && (p.name.toLowerCase().includes(query) || p.section.toLowerCase().includes(query)))
      .slice(0, 40)
      .map(p => ({ kind: 'product', key: 'p' + p.id, product: p, store: storeById.get(p.storeId)! }));
    return [...storeHits, ...productHits];
  }, [query, stores, products, cat]);

  const open = (r: Result) => {
    Keyboard.dismiss();
    if (q.trim()) setRecent(prev => [q.trim(), ...prev.filter(x => x !== q.trim())].slice(0, 5));
    nav.navigate('Store', { storeId: r.store.id });
  };

  return (
    <Screen bg={colors.white}>
      <Row style={styles.bar}>
        <Pressable onPress={() => nav.goBack()} hitSlop={10} style={styles.back}>
          <Icon name="arrow-left" size={22} />
        </Pressable>
        <View style={styles.inputWrap}>
          <Icon name="magnify" size={20} color={colors.primary} />
          <TextInput
            autoFocus
            value={q}
            onChangeText={setQ}
            placeholder="Search for dishes, groceries, fashion…"
            placeholderTextColor={colors.muted}
            style={styles.input}
            returnKeyType="search"
            selectionColor={colors.primary}
            cursorColor={colors.primary}
          />
          {q ? (
            <Pressable onPress={() => setQ('')} hitSlop={10}>
              <Icon name="close-circle" size={18} color={colors.muted} />
            </Pressable>
          ) : null}
        </View>
      </Row>
      <View>
        <FlatList
          horizontal
          data={CATS}
          keyExtractor={c => c}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.cats}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Chip
              label={item === 'all' ? 'All' : CATEGORY_META[item].label}
              emoji={item === 'all' ? '✨' : CATEGORY_META[item].emoji}
              active={cat === item}
              onPress={() => setCat(item)}
            />
          )}
        />
      </View>

      {query.length < 2 ? (
        <View style={styles.idle}>
          {recent.length ? (
            <>
              <AppText variant="title" style={styles.idleTitle}>
                Recent searches
              </AppText>
              {recent.map(r => (
                <Pressable key={r} onPress={() => setQ(r)} style={styles.recent}>
                  <Icon name="history" size={18} color={colors.muted} />
                  <AppText variant="body" style={styles.recentText}>
                    {r}
                  </AppText>
                  <Icon name="arrow-top-left" size={18} color={colors.muted} />
                </Pressable>
              ))}
            </>
          ) : null}
          <AppText variant="title" style={styles.idleTitle}>
            Popular searches
          </AppText>
          <View style={styles.popular}>
            {POPULAR[cat].map(p => (
              <Chip key={p} label={p} icon="trending-up" onPress={() => setQ(p)} style={styles.popChip} />
            ))}
          </View>
        </View>
      ) : (
        <FlatList
          data={results}
          keyExtractor={r => r.key}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          initialNumToRender={12}
          contentContainerStyle={styles.results}
          ListEmptyComponent={
            <EmptyState emoji="🔍" title={`No results for "${q.trim()}"`} message="Check the spelling or try a broader term." />
          }
          renderItem={({ item }) =>
            item.kind === 'store' ? (
              <Pressable onPress={() => open(item)} style={styles.result} android_ripple={{ color: colors.primaryLight }}>
                <EmojiTile emoji={item.store.emoji} size={52} bg={item.store.color} />
                <View style={styles.resultBody}>
                  <AppText variant="title" numberOfLines={1}>
                    {item.store.name}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {CATEGORY_META[item.store.category].label} · {item.store.etaMins} mins · {item.store.distanceKm} km
                  </AppText>
                </View>
                <RatingBadge value={item.store.rating} />
              </Pressable>
            ) : (
              <Pressable onPress={() => open(item)} style={styles.result} android_ripple={{ color: colors.primaryLight }}>
                <EmojiTile emoji={item.product.emoji} size={52} bg={item.store.color} />
                <View style={styles.resultBody}>
                  <AppText variant="title" numberOfLines={1}>
                    {item.product.name}
                  </AppText>
                  <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    in {item.store.name}
                    {item.product.unit ? ` · ${item.product.unit}` : ''}
                  </AppText>
                </View>
                <AppText variant="title" weight="bold">
                  {formatINR(customerPrice(item.product.vendorPrice, pricing))}
                </AppText>
              </Pressable>
            )
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  bar: { paddingHorizontal: layout.hPad, paddingVertical: 10 },
  back: { marginRight: 10 },
  inputWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.bg, borderRadius: radius.md,
    paddingHorizontal: 12, height: ms(48), borderWidth: 1.5, borderColor: colors.primaryLight,
  },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: ms(14), color: colors.text, marginLeft: 8, paddingVertical: 0 },
  cats: { paddingHorizontal: layout.hPad, paddingBottom: 8 },
  idle: { paddingHorizontal: layout.hPad },
  idleTitle: { marginTop: 14, marginBottom: 10 },
  recent: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  recentText: { flex: 1, marginLeft: 12 },
  popular: { flexDirection: 'row', flexWrap: 'wrap' },
  popChip: { marginBottom: 8 },
  results: { paddingBottom: 30 },
  result: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.hPad, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: colors.divider,
  },
  resultBody: { flex: 1, marginHorizontal: 12 },
});
