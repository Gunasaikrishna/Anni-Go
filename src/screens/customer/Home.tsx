import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  FlatList, Image, NativeScrollEvent, NativeSyntheticEvent, Pressable, StatusBar, StyleSheet,
  useWindowDimensions, View,
} from 'react-native';
import { shallowEqual } from 'react-redux';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AppText, EmptyState, Icon, Row, StatusPill, STATUS_META,
} from '../../components';
import {
  BANNERS, CATEGORY_META, FASHION_SEGMENTS, FOOD_CUISINES, GROCERY_SHELVES,
} from '../../data/catalog';
import { useAppSelector } from '../../store';
import { isActiveOrder, selectStoresByCategory } from '../../store/selectors';
import { colors, layout, ms, radius, shadow } from '../../theme';
import { Category, Store } from '../../types';
import { CartBar, StoreCard } from './parts';

const CATS: Category[] = ['food', 'grocery', 'fashion'];
const FILTERS: Record<Category, { key: string; emoji: string }[]> = {
  food: FOOD_CUISINES,
  grocery: GROCERY_SHELVES,
  fashion: FASHION_SEGMENTS,
};
const SORTS = [
  { key: 'relevance', label: 'Relevance', icon: 'tune-variant' },
  { key: 'rating', label: 'Rating 4.0+', icon: 'star-outline' },
  { key: 'fast', label: 'Fast delivery', icon: 'lightning-bolt-outline' },
  { key: 'near', label: 'Nearest', icon: 'map-marker-distance' },
] as const;
type SortKey = (typeof SORTS)[number]['key'];

export default function Home() {
  const nav = useNavigation<any>();
  const { width } = useWindowDimensions();
  const [category, setCategory] = useState<Category>('food');
  const [filter, setFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>('relevance');
  const [bannerIdx, setBannerIdx] = useState(0);
  const listRef = useRef<FlatList<Store>>(null);

  const address = useAppSelector(s => {
    const u = s.auth.user;
    return u?.addresses?.find(a => a.id === s.auth.selectedAddressId) ?? u?.addresses?.[0];
  });
  const userName = useAppSelector(s => s.auth.user?.name ?? '');
  const activeOrder = useAppSelector(
    s => s.orders.list.find(o => o.customerId === s.auth.user?.id && isActiveOrder(o)),
    shallowEqual,
  );
  const cartCount = useAppSelector(s => s.cart.items.length);
  const stores = useAppSelector(s => selectStoresByCategory(s, category));

  const visible = useMemo(() => {
    let list = filter ? stores.filter(s => s.tags.some(t => t.toLowerCase().includes(filter.toLowerCase()))) : stores;
    if (sort === 'rating') list = list.filter(s => s.rating >= 4);
    const sorted = [...list];
    if (sort === 'fast') sorted.sort((a, b) => a.etaMins - b.etaMins);
    else if (sort === 'near') sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    else if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    // closed stores always at the bottom
    return sorted.sort((a, b) => Number(b.isOpen) - Number(a.isOpen));
  }, [stores, filter, sort]);

  const switchCategory = useCallback((c: Category) => {
    setCategory(c);
    setFilter(null);
    setSort('relevance');
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);

  const openStore = useCallback((s: Store) => nav.navigate('Store', { storeId: s.id }), [nav]);

  const bannerW = width - layout.hPad * 2;
  const onBannerScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / (bannerW + 12));
    if (i !== bannerIdx) setBannerIdx(i);
  };

  const meta = CATEGORY_META[category];
  const greeting = useMemo(() => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  }, []);

  const header = (
    <View>
      {/* green hero */}
      <View style={styles.hero}>
        <Row between>
          <Pressable style={styles.locBtn} onPress={() => nav.navigate('Addresses')} hitSlop={6}>
            <Row>
              <Icon name="map-marker" size={20} color={colors.accent} />
              <AppText variant="title" color={colors.white} style={styles.locLabel} numberOfLines={1}>
                {address?.label ?? 'Set location'}
              </AppText>
              <Icon name="chevron-down" size={20} color={colors.white} />
            </Row>
            <AppText variant="small" color="rgba(255,255,255,0.75)" numberOfLines={1} style={styles.locLine}>
              {address ? `${address.line}, ${address.area}` : 'Tap to add a delivery address'}
            </AppText>
          </Pressable>
          <Image source={require('../../assets/images/logo_green.png')} style={styles.logo} resizeMode="contain" fadeDuration={0} />
        </Row>

        <AppText variant="h2" color={colors.white} style={styles.greet} numberOfLines={1}>
          {greeting}{userName ? `, ${userName.split(' ')[0]}` : ''} 👋
        </AppText>

        <Pressable style={styles.search} onPress={() => nav.navigate('Search', { category })}>
          <Icon name="magnify" size={22} color={colors.primary} />
          <AppText variant="body" color={colors.muted} style={styles.searchText} numberOfLines={1}>
            Search {category === 'food' ? 'restaurants & dishes' : category === 'grocery' ? 'groceries & essentials' : 'clothes & stores'}
          </AppText>
          <View style={styles.searchDivider} />
          <Icon name="microphone-outline" size={20} color={colors.primary} />
        </Pressable>
      </View>

      {/* category switcher */}
      <View style={styles.catRow}>
        {CATS.map(c => {
          const m = CATEGORY_META[c];
          const active = c === category;
          return (
            <Pressable key={c} onPress={() => switchCategory(c)} style={[styles.catCard, active && styles.catActive]}>
              <View style={[styles.catEmoji, { backgroundColor: active ? colors.accent : m.color }]}>
                <AppText style={styles.catEmojiText}>{m.emoji}</AppText>
              </View>
              <AppText variant="title" color={active ? colors.white : colors.text}>
                {m.label}
              </AppText>
              <AppText variant="small" color={active ? 'rgba(255,255,255,0.75)' : colors.muted} numberOfLines={1}>
                {m.subtitle}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {/* active order */}
      {activeOrder ? (
        <Pressable
          style={styles.active}
          onPress={() => nav.navigate('OrderTracking', { orderId: activeOrder.id })}
          android_ripple={{ color: colors.primaryLight }}>
          <View style={[styles.activeIcon, { backgroundColor: STATUS_META[activeOrder.status].bg }]}>
            <Icon name={STATUS_META[activeOrder.status].icon} size={22} color={STATUS_META[activeOrder.status].color} />
          </View>
          <View style={styles.flex}>
            <AppText variant="title" numberOfLines={1}>
              {activeOrder.storeName}
            </AppText>
            <StatusPill status={activeOrder.status} style={styles.mt4} />
          </View>
          <AppText variant="caption" weight="semibold" color={colors.primary}>
            Track
          </AppText>
          <Icon name="chevron-right" size={20} color={colors.primary} />
        </Pressable>
      ) : null}

      {/* banners */}
      <FlatList
        data={BANNERS}
        horizontal
        keyExtractor={b => b.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={bannerW + 12}
        decelerationRate="fast"
        onScroll={onBannerScroll}
        scrollEventThrottle={32}
        contentContainerStyle={styles.bannerList}
        renderItem={({ item }) => (
          <View style={[styles.banner, { width: bannerW, backgroundColor: item.bg }]}>
            <View style={styles.flex}>
              <AppText variant="h2" color={item.fg} numberOfLines={1}>
                {item.title}
              </AppText>
              <AppText variant="caption" color={item.fg} style={styles.bannerSub} numberOfLines={2}>
                {item.subtitle}
              </AppText>
              <View style={[styles.bannerCta, { backgroundColor: item.accent }]}>
                <AppText variant="small" weight="bold" color={item.accent === colors.accent ? colors.primaryDark : colors.white}>
                  ORDER NOW
                </AppText>
              </View>
            </View>
            <AppText style={styles.bannerEmoji}>{item.emoji}</AppText>
            <View style={[styles.bannerBlob, { backgroundColor: item.accent }]} />
          </View>
        )}
      />
      <Row style={styles.dots}>
        {BANNERS.map((b, i) => (
          <View key={b.id} style={[styles.dot, i === bannerIdx && styles.dotActive]} />
        ))}
      </Row>

      {/* quick filters */}
      <AppText variant="h3" style={styles.sectionTitle}>
        {category === 'food' ? "What's on your mind?" : category === 'grocery' ? 'Shop by category' : 'Shop by style'}
      </AppText>
      <FlatList
        data={FILTERS[category]}
        horizontal
        keyExtractor={f => f.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterList}
        renderItem={({ item }) => {
          const active = filter === item.key;
          return (
            <Pressable onPress={() => setFilter(active ? null : item.key)} style={styles.filter}>
              <View style={[styles.filterCircle, { backgroundColor: meta.color }, active && styles.filterActive]}>
                <AppText style={styles.filterEmoji}>{item.emoji}</AppText>
              </View>
              <AppText
                variant="small"
                weight={active ? 'bold' : 'medium'}
                color={active ? colors.primary : colors.textSecondary}
                align="center"
                numberOfLines={1}>
                {item.key}
              </AppText>
            </Pressable>
          );
        }}
      />

      {/* sort chips */}
      <FlatList
        data={SORTS}
        horizontal
        keyExtractor={s => s.key}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortList}
        renderItem={({ item }) => {
          const active = sort === item.key;
          return (
            <Pressable onPress={() => setSort(item.key)} style={[styles.sortChip, active && styles.sortActive]}>
              <Icon name={item.icon} size={15} color={active ? colors.white : colors.textSecondary} />
              <AppText variant="caption" weight="medium" color={active ? colors.white : colors.text} style={styles.ml4}>
                {item.label}
              </AppText>
            </Pressable>
          );
        }}
      />

      <AppText variant="h3" style={styles.sectionTitle}>
        {visible.length} {category === 'food' ? 'restaurants' : 'stores'} {filter ? `for "${filter}"` : 'near you'}
      </AppText>
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.root}>
      <StatusBar barStyle="light-content" />
      <FlatList
        ref={listRef}
        data={visible}
        keyExtractor={s => s.id}
        renderItem={({ item }) => <StoreCard store={item} onPress={openStore} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            emoji={meta.emoji}
            title="Nothing here yet"
            message="No stores match this filter right now. Try another one."
            action="Clear filters"
            onAction={() => {
              setFilter(null);
              setSort('relevance');
            }}
          />
        }
        contentContainerStyle={{ paddingBottom: cartCount ? 110 : 24 }}
        style={styles.list}
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
        showsVerticalScrollIndicator={false}
      />
      <CartBar bottomInset={false} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  list: { backgroundColor: colors.bg },
  flex: { flex: 1 },
  mt4: { marginTop: 4 },
  ml4: { marginLeft: 4 },
  hero: {
    backgroundColor: colors.primary, paddingHorizontal: layout.hPad, paddingTop: 10, paddingBottom: 52,
    borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl,
  },
  locBtn: { flex: 1, marginRight: 12 },
  locLabel: { marginLeft: 4, marginRight: 2, flexShrink: 1 },
  locLine: { marginLeft: 24, marginTop: 1 },
  logo: { width: ms(78), height: ms(32) },
  greet: { marginTop: 16, marginBottom: 12 },
  search: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, borderRadius: radius.md,
    paddingHorizontal: 14, height: ms(50), ...shadow(4),
  },
  searchText: { flex: 1, marginLeft: 10 },
  searchDivider: { width: 1, height: 22, backgroundColor: colors.border, marginHorizontal: 10 },
  catRow: { flexDirection: 'row', paddingHorizontal: layout.hPad, marginTop: -36, gap: 10 },
  catCard: {
    flex: 1, backgroundColor: colors.white, borderRadius: radius.lg, padding: 10, alignItems: 'center', ...shadow(4),
  },
  catActive: { backgroundColor: colors.primaryMid },
  catEmoji: { width: ms(46), height: ms(46), borderRadius: ms(23), alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  catEmojiText: { fontSize: ms(24), lineHeight: ms(30) },
  active: {
    flexDirection: 'row', alignItems: 'center', marginHorizontal: layout.hPad, marginTop: 16, padding: 12,
    backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1.5, borderColor: colors.accent, ...shadow(3),
    overflow: 'hidden', gap: 10,
  },
  activeIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  bannerList: { paddingHorizontal: layout.hPad, paddingTop: 18, gap: 12 },
  banner: {
    height: ms(140), borderRadius: radius.xl, padding: 18, flexDirection: 'row', alignItems: 'center', overflow: 'hidden',
  },
  bannerSub: { marginTop: 2, opacity: 0.9 },
  bannerCta: { alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill },
  bannerEmoji: { fontSize: ms(64), lineHeight: ms(78), zIndex: 2 },
  bannerBlob: { position: 'absolute', right: -40, bottom: -50, width: 160, height: 160, borderRadius: 80, opacity: 0.25 },
  dots: { justifyContent: 'center', marginTop: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.border, marginHorizontal: 3 },
  dotActive: { width: 18, backgroundColor: colors.primary },
  sectionTitle: { paddingHorizontal: layout.hPad, marginTop: 18, marginBottom: 10 },
  filterList: { paddingHorizontal: layout.hPad, gap: 14 },
  filter: { width: ms(70), alignItems: 'center' },
  filterCircle: {
    width: ms(64), height: ms(64), borderRadius: ms(32), alignItems: 'center', justifyContent: 'center', marginBottom: 6,
    borderWidth: 2, borderColor: 'transparent',
  },
  filterActive: { borderColor: colors.primary },
  filterEmoji: { fontSize: ms(30), lineHeight: ms(38) },
  sortList: { paddingHorizontal: layout.hPad, paddingTop: 16, gap: 8 },
  sortChip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, height: 34, borderRadius: radius.pill,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
  },
  sortActive: { backgroundColor: colors.primary, borderColor: colors.primary },
});
