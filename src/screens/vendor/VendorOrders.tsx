import { useNavigation } from '@react-navigation/native';
import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import {
  AppText, Button, EmojiTile, EmptyState, Icon, Row, Screen, Segmented, Sheet, Toggle,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { selectVendorOrders } from '../../store/selectors';
import { markPacked, vendorAccept, vendorReject } from '../../store/slices/ordersSlice';
import { setStoreOpen } from '../../store/slices/partnersSlice';
import { colors, layout, radius, shadow, spacing } from '../../theme';
import { Order, OrderStatus } from '../../types';
import { formatINR } from '../../utils/format';
import { isToday, REJECT_REASONS, useVendorStore, VendorOrderCard, WORDING } from './shared';

type TabKey = 'new' | 'preparing' | 'packed' | 'out' | 'done';

const TAB_STATUSES: Record<TabKey, OrderStatus[]> = {
  new: ['placed'],
  preparing: ['accepted'],
  packed: ['packed'],
  out: ['rider_assigned', 'picked_up'],
  done: ['delivered', 'cancelled', 'rejected'],
};

export default function VendorOrders() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const store = useVendorStore();
  const orders = useAppSelector(selectVendorOrders);
  const [tab, setTab] = useState<TabKey>('new');
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const words = WORDING[store?.category ?? 'food'];

  const grouped = useMemo(() => {
    const g: Record<TabKey, Order[]> = { new: [], preparing: [], packed: [], out: [], done: [] };
    for (const o of orders) {
      (Object.keys(TAB_STATUSES) as TabKey[]).forEach(k => {
        if (TAB_STATUSES[k].includes(o.status)) g[k].push(o);
      });
    }
    return g;
  }, [orders]);

  const kpi = useMemo(() => {
    const today = orders.filter(o => isToday(o.createdAt));
    const valid = today.filter(o => o.status !== 'cancelled' && o.status !== 'rejected');
    return {
      count: today.length,
      revenue: valid.reduce((a, o) => a + o.pricing.vendorPayout, 0),
      pending: grouped.new.length + grouped.preparing.length + grouped.packed.length,
    };
  }, [orders, grouped]);

  const tabs = useMemo(
    () => [
      { key: 'new' as const, label: 'New', count: grouped.new.length },
      { key: 'preparing' as const, label: words.preparing, count: grouped.preparing.length },
      { key: 'packed' as const, label: words.ready, count: grouped.packed.length },
      { key: 'out' as const, label: 'Out for delivery', count: grouped.out.length },
      { key: 'done' as const, label: 'Completed', count: grouped.done.length },
    ],
    [grouped, words],
  );

  const onOpen = useCallback((id: string) => nav.navigate('VendorOrderDetail', { orderId: id }), [nav]);
  const onAccept = useCallback((id: string) => dispatch(vendorAccept(id)), [dispatch]);
  const onReject = useCallback((id: string) => setRejectId(id), []);
  const onPacked = useCallback(
    (id: string) => {
      dispatch(markPacked(id));
      Alert.alert('Delivery partners notified', 'Nearby delivery partners have been alerted. We will assign one automatically.');
    },
    [dispatch],
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 700); // TODO: GET /vendor/orders
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: Order }) => (
      <VendorOrderCard order={item} onOpen={onOpen} onAccept={onAccept} onReject={onReject} onPacked={onPacked} />
    ),
    [onOpen, onAccept, onReject, onPacked],
  );

  const open = store?.isOpen ?? false;

  return (
    <Screen bg={colors.bg} barColor={colors.primary} light>
      <View style={styles.hero}>
        <Row between>
          <Row style={styles.flex}>
            <EmojiTile emoji={store?.emoji ?? '🏪'} size={46} bg={colors.white} />
            <View style={styles.heroText}>
              <AppText variant="title" color={colors.white} numberOfLines={1}>
                {store?.name ?? 'Your store'}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={1}>
                {store?.area} · {store?.rating.toFixed(1)} ★
              </AppText>
            </View>
          </Row>
          <View style={styles.openWrap}>
            <Toggle value={open} onChange={v => store && dispatch(setStoreOpen({ storeId: store.id, isOpen: v }))} activeColor={colors.accent} width={48} />
            <AppText variant="small" color={open ? colors.accent : 'rgba(255,255,255,0.7)'} style={styles.openLabel}>
              {open ? 'OPEN' : 'CLOSED'}
            </AppText>
          </View>
        </Row>
        <Row style={styles.kpiRow}>
          <Kpi label="Orders today" value={String(kpi.count)} icon="receipt-text-outline" />
          <Kpi label="Revenue today" value={formatINR(kpi.revenue)} icon="cash-multiple" />
          <Kpi label="Pending" value={String(kpi.pending)} icon="timer-sand" highlight={kpi.pending > 0} />
        </Row>
      </View>

      {!open ? (
        <Pressable onPress={() => store && dispatch(setStoreOpen({ storeId: store.id, isOpen: true }))} style={styles.closed}>
          <Icon name="store-off-outline" size={18} color={colors.danger} />
          <AppText variant="caption" color={colors.danger} style={styles.flex}>
            {'  '}Store is closed — customers can't order. Tap to open.
          </AppText>
        </Pressable>
      ) : null}

      <View>
        <Segmented options={tabs} value={tab} onChange={setTab} />
      </View>

      <FlatList
        data={grouped[tab]}
        keyExtractor={o => o.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
        ListEmptyComponent={
          <EmptyState
            emoji={tab === 'new' ? '🛎️' : tab === 'done' ? '✅' : '📦'}
            title={tab === 'new' ? 'No new orders' : 'Nothing here yet'}
            message={tab === 'new' ? 'New orders will appear here instantly. Keep your store open.' : 'Orders move here as they progress.'}
          />
        }
      />

      <Sheet visible={!!rejectId} onClose={() => setRejectId(null)} title="Reject order?">
        <AppText variant="caption" color={colors.textSecondary} style={styles.sheetSub}>
          The customer will be notified and any online payment refunded.
        </AppText>
        {REJECT_REASONS.map(r => (
          <Pressable
            key={r}
            style={styles.reason}
            onPress={() => {
              if (rejectId) dispatch(vendorReject({ id: rejectId, reason: r }));
              setRejectId(null);
            }}>
            <AppText variant="body" style={styles.flex}>
              {r}
            </AppText>
            <Icon name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
        ))}
        <Button title="Keep order" variant="ghost" onPress={() => setRejectId(null)} style={styles.keep} />
      </Sheet>
    </Screen>
  );
}

function Kpi({ label, value, icon, highlight }: { label: string; value: string; icon: string; highlight?: boolean }) {
  return (
    <View style={[styles.kpi, highlight && styles.kpiHl]}>
      <Icon name={icon} size={16} color={highlight ? colors.primaryDark : colors.accent} />
      <AppText variant="title" weight="bold" color={highlight ? colors.primaryDark : colors.white} numberOfLines={1} adjustsFontSizeToFit style={styles.kpiValue}>
        {value}
      </AppText>
      <AppText variant="small" color={highlight ? colors.primaryDark : 'rgba(255,255,255,0.7)'} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: {
    backgroundColor: colors.primary, paddingHorizontal: layout.hPad, paddingTop: 8, paddingBottom: 16,
    borderBottomLeftRadius: radius.xl, borderBottomRightRadius: radius.xl,
  },
  heroText: { marginLeft: 12, flex: 1 },
  openWrap: { alignItems: 'center', marginLeft: 8 },
  openLabel: { marginTop: 4 },
  kpiRow: { marginTop: 16, gap: 10 },
  kpi: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.md, padding: 10 },
  kpiHl: { backgroundColor: colors.accent },
  kpiValue: { marginTop: 4 },
  closed: {
    flexDirection: 'row', alignItems: 'center', margin: layout.hPad, marginBottom: 0, padding: 12,
    backgroundColor: colors.dangerLight, borderRadius: radius.md,
  },
  list: { paddingHorizontal: layout.hPad, paddingBottom: 32, flexGrow: 1 },
  sheetSub: { marginBottom: 8 },
  reason: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 4,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border,
  },
  keep: { marginTop: spacing.md, ...shadow(0) },
});
