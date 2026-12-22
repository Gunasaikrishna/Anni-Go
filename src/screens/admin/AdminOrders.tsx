import { useNavigation } from '@react-navigation/native';
import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Badge, Card, Chip, EmojiTile, EmptyState, Header, Icon, Input, Row, Screen, Segmented, StatusPill,
} from '../../components';
import { useAppSelector } from '../../store';
import { formatINR } from '../../services/pricing';
import { colors, layout } from '../../theme';
import { Category, Order } from '../../types';
import { formatDateTime } from '../../utils/format';
import { CATEGORY_LABEL, isLive } from './helpers';

type Filter = 'all' | 'live' | 'placed' | 'accepted' | 'packed' | 'picked_up' | 'delivered' | 'cancelled';

const MATCH: Record<Filter, (o: Order) => boolean> = {
  all: () => true,
  live: isLive,
  placed: o => o.status === 'placed',
  accepted: o => o.status === 'accepted',
  packed: o => o.status === 'packed' || o.status === 'rider_assigned',
  picked_up: o => o.status === 'picked_up',
  delivered: o => o.status === 'delivered',
  cancelled: o => o.status === 'cancelled' || o.status === 'rejected',
};

const LABELS: [Filter, string][] = [
  ['all', 'All'], ['live', 'Live'], ['placed', 'Placed'], ['accepted', 'Preparing'], ['packed', 'Finding rider'],
  ['picked_up', 'Out for delivery'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled'],
];

const OrderRow = memo(({ o, riderName, onPress }: { o: Order; riderName?: string; onPress: (id: string) => void }) => {
  const profit = o.pricing.platformProfit;
  const dead = o.status === 'cancelled' || o.status === 'rejected';
  return (
    <Card onPress={() => onPress(o.id)} style={styles.card}>
      <Row>
        <EmojiTile emoji={o.storeEmoji} size={44} />
        <View style={styles.head}>
          <AppText variant="title" numberOfLines={1}>
            {o.storeName}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            #{o.id} · {formatDateTime(o.createdAt)}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="title" weight="bold">
            {formatINR(o.pricing.total)}
          </AppText>
          <AppText variant="small" color={dead ? colors.muted : profit >= 0 ? colors.success : colors.danger}>
            {dead ? 'No revenue' : `${profit >= 0 ? '+' : ''}${formatINR(profit, 2)} profit`}
          </AppText>
        </View>
      </Row>
      <View style={styles.meta}>
        <Row style={styles.metaLine}>
          <Icon name="account-outline" size={15} color={colors.muted} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.metaText} numberOfLines={1}>
            {o.customerName} · {o.address.area}
          </AppText>
        </Row>
        <Row style={styles.metaLine}>
          <Icon name="moped-outline" size={15} color={colors.muted} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.metaText} numberOfLines={1}>
            {riderName ?? (o.status === 'packed' ? 'Searching rider…' : 'Not assigned')}
          </AppText>
        </Row>
      </View>
      <Row between>
        <StatusPill status={o.status} />
        <Row>
          <Badge label={CATEGORY_LABEL[o.category]} color={colors.textSecondary} bg={colors.divider} style={styles.gap} />
          <Badge
            label={o.paymentMethod === 'cod' ? 'COD' : 'Online'}
            icon={o.paymentMethod === 'cod' ? 'cash' : 'credit-card-outline'}
            color={o.paymentMethod === 'cod' ? colors.accentDark : colors.info}
            bg={o.paymentMethod === 'cod' ? colors.accentLight : colors.infoLight}
          />
        </Row>
      </Row>
    </Card>
  );
});

export default function AdminOrders() {
  const nav = useNavigation<any>();
  const orders = useAppSelector(s => s.orders.list);
  const riders = useAppSelector(s => s.partners.riders);
  const [filter, setFilter] = useState<Filter>('all');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [q, setQ] = useState('');

  const riderNames = useMemo(() => Object.fromEntries(riders.map(r => [r.id, r.name])), [riders]);
  const options = useMemo(
    () => LABELS.map(([key, label]) => ({ key, label, count: orders.filter(MATCH[key]).length })),
    [orders],
  );
  const data = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return orders.filter(
      o =>
        MATCH[filter](o) &&
        (cat === 'all' || o.category === cat) &&
        (!needle ||
          o.id.toLowerCase().includes(needle) ||
          o.storeName.toLowerCase().includes(needle) ||
          o.customerName.toLowerCase().includes(needle)),
    );
  }, [orders, filter, cat, q]);

  const open = useCallback((id: string) => nav.navigate('AdminOrderDetail', { orderId: id }), [nav]);

  return (
    <Screen>
      <Header title="All orders" subtitle={`${orders.length} orders · ${orders.filter(isLive).length} live`} back={false} />
      <View style={styles.search}>
        <Input icon="magnify" placeholder="Search order id, store or customer" value={q} onChangeText={setQ} containerStyle={styles.noMb} returnKeyType="search" />
      </View>
      <View>
        <Segmented options={options} value={filter} onChange={setFilter} />
      </View>
      <View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cats}>
          {(['all', 'food', 'grocery', 'fashion'] as const).map(c => (
            <Chip key={c} label={c === 'all' ? 'All categories' : CATEGORY_LABEL[c]} active={cat === c} onPress={() => setCat(c)} />
          ))}
        </ScrollView>
      </View>
      <FlatList
        data={data}
        keyExtractor={o => o.id}
        renderItem={({ item }) => <OrderRow o={item} riderName={item.riderId ? riderNames[item.riderId] : undefined} onPress={open} />}
        contentContainerStyle={styles.list}
        initialNumToRender={8}
        windowSize={7}
        removeClippedSubviews
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={<EmptyState emoji="🔎" title="No orders found" message="Try a different filter or search." />}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { paddingHorizontal: layout.hPad, paddingTop: 12, backgroundColor: colors.bg },
  noMb: { marginBottom: 0 },
  cats: { paddingHorizontal: layout.hPad, paddingBottom: 6 },
  list: { padding: layout.hPad, paddingTop: 6, paddingBottom: 32 },
  card: { marginBottom: 12 },
  head: { flex: 1, marginLeft: 12 },
  right: { alignItems: 'flex-end', marginLeft: 8 },
  meta: { marginVertical: 10, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.divider },
  metaLine: { marginVertical: 2 },
  metaText: { marginLeft: 6, flex: 1 },
  gap: { marginRight: 6 },
});
