/**
 * Shared customer-side building blocks (store card, floating cart bar, order card).
 */
import { useNavigation } from '@react-navigation/native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText, Badge, EmojiTile, Icon, RatingBadge, Row, StatusPill,
} from '../../components';
import { useAppSelector } from '../../store';
import { selectCartTotals } from '../../store/selectors';
import { colors, layout, ms, radius, shadow } from '../../theme';
import { Order, Store } from '../../types';
import { formatDateTime, formatINR, itemsSummary } from '../../utils/format';

// ---------------------------------------------------------------- Store card
export const StoreCard = memo(({ store, onPress }: { store: Store; onPress: (s: Store) => void }) => {
  const closed = !store.isOpen;
  return (
    <Pressable
      onPress={() => onPress(store)}
      android_ripple={{ color: colors.primaryLight }}
      style={({ pressed }) => [styles.storeCard, pressed && { opacity: 0.95 }]}>
      <View>
        <EmojiTile emoji={store.emoji} size={ms(96)} bg={store.color} rounded={radius.lg} />
        {store.offer && !closed ? (
          <View style={styles.offerStrip}>
            <AppText variant="small" weight="bold" color={colors.white} numberOfLines={1}>
              {store.offer}
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={styles.storeBody}>
        <AppText variant="title" numberOfLines={1}>
          {store.name}
        </AppText>
        <Row style={styles.metaRow}>
          <RatingBadge value={store.rating} />
          <AppText variant="caption" color={colors.textSecondary} style={styles.metaText} numberOfLines={1}>
            {' '}({store.ratingCount > 999 ? (store.ratingCount / 1000).toFixed(1) + 'K' : store.ratingCount}) · {store.etaMins} mins
          </AppText>
        </Row>
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
          {store.tags.join(', ')}
        </AppText>
        <Row style={styles.metaRow}>
          <Icon name="map-marker-outline" size={13} color={colors.muted} />
          <AppText variant="small" color={colors.muted} numberOfLines={1} style={styles.flex}>
            {' '}{store.area} · {store.distanceKm.toFixed(1)} km
            {store.priceForTwo ? ` · ₹${store.priceForTwo} for two` : ''}
          </AppText>
        </Row>
        {store.pureVeg ? <Badge label="Pure Veg" icon="leaf" color={colors.success} bg={colors.successLight} style={styles.vegBadge} /> : null}
      </View>
      {closed ? (
        <View style={styles.closedOverlay} pointerEvents="none">
          <View style={styles.closedPill}>
            <AppText variant="small" weight="bold" color={colors.white}>
              CLOSED NOW
            </AppText>
          </View>
        </View>
      ) : null}
    </Pressable>
  );
});

// ---------------------------------------------------------------- Floating cart bar
export function CartBar({ bottomInset = true }: { bottomInset?: boolean }) {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { count, itemTotal } = useAppSelector(selectCartTotals);
  const storeName = useAppSelector(s => s.partners.stores.find(x => x.id === s.cart.storeId)?.name);
  if (count === 0) return null;
  return (
    <View style={[styles.cartWrap, { paddingBottom: bottomInset ? Math.max(insets.bottom, 12) : 12 }]} pointerEvents="box-none">
      <Pressable onPress={() => nav.navigate('Cart')} style={styles.cartBar} android_ripple={{ color: 'rgba(255,255,255,0.15)' }}>
        <View style={styles.cartIcon}>
          <Icon name="shopping" size={20} color={colors.primaryDark} />
        </View>
        <View style={styles.flex}>
          <AppText variant="title" color={colors.white}>
            {count} item{count > 1 ? 's' : ''} · {formatINR(itemTotal)}
          </AppText>
          {storeName ? (
            <AppText variant="small" color="rgba(255,255,255,0.75)" numberOfLines={1}>
              from {storeName}
            </AppText>
          ) : null}
        </View>
        <AppText variant="title" color={colors.accent}>
          View cart
        </AppText>
        <Icon name="chevron-right" size={22} color={colors.accent} />
      </Pressable>
    </View>
  );
}

// ---------------------------------------------------------------- Order card
export const OrderCard = memo(
  ({ order, onPress, onReorder, onRate }: {
    order: Order; onPress: (o: Order) => void; onReorder?: (o: Order) => void; onRate?: (o: Order) => void;
  }) => {
    const delivered = order.status === 'delivered';
    return (
      <Pressable onPress={() => onPress(order)} style={styles.orderCard} android_ripple={{ color: colors.primaryLight }}>
        <Row>
          <EmojiTile emoji={order.storeEmoji} size={48} bg={colors.primarySoft} />
          <View style={[styles.flex, styles.ml12]}>
            <AppText variant="title" numberOfLines={1}>
              {order.storeName}
            </AppText>
            <AppText variant="small" color={colors.muted}>
              #{order.id} · {formatDateTime(order.createdAt)}
            </AppText>
          </View>
          <Icon name="chevron-right" size={22} color={colors.muted} />
        </Row>
        <View style={styles.orderDivider} />
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
          {itemsSummary(order.items)}
        </AppText>
        <Row between style={styles.orderFoot}>
          <StatusPill status={order.status} />
          <AppText variant="title" weight="bold">
            {formatINR(order.pricing.total)}
          </AppText>
        </Row>
        {delivered && (onReorder || (onRate && !order.rating)) ? (
          <Row style={styles.orderActions}>
            {onReorder ? (
              <Pressable onPress={() => onReorder(order)} style={[styles.actionBtn, styles.actionPrimary]}>
                <Icon name="replay" size={16} color={colors.white} />
                <AppText variant="caption" weight="semibold" color={colors.white} style={styles.ml6}>
                  Reorder
                </AppText>
              </Pressable>
            ) : null}
            {onRate && !order.rating ? (
              <Pressable onPress={() => onRate(order)} style={[styles.actionBtn, styles.actionOutline]}>
                <Icon name="star-outline" size={16} color={colors.primary} />
                <AppText variant="caption" weight="semibold" color={colors.primary} style={styles.ml6}>
                  Rate order
                </AppText>
              </Pressable>
            ) : null}
            {order.rating ? (
              <Row style={styles.ratedRow}>
                <Icon name="star" size={14} color={colors.accent} />
                <AppText variant="caption" color={colors.textSecondary} style={styles.ml6}>
                  You rated {order.rating.store}
                </AppText>
              </Row>
            ) : null}
          </Row>
        ) : null}
      </Pressable>
    );
  },
);

export const discountPct = (price: number, mrp?: number) =>
  mrp && mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  ml12: { marginLeft: 12 },
  ml6: { marginLeft: 6 },
  storeCard: {
    flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.lg, padding: 12,
    marginHorizontal: layout.hPad, marginBottom: 14, ...shadow(2), overflow: 'hidden',
  },
  storeBody: { flex: 1, marginLeft: 14, justifyContent: 'center' },
  metaRow: { marginVertical: 3 },
  metaText: { flex: 1 },
  vegBadge: { marginTop: 4 },
  offerStrip: {
    position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(13,79,60,0.92)',
    paddingHorizontal: 6, paddingVertical: 3, borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg,
    alignItems: 'center',
  },
  closedOverlay: {
    ...StyleSheet.absoluteFill, backgroundColor: 'rgba(255,255,255,0.6)', alignItems: 'flex-end',
    justifyContent: 'flex-start', padding: 10,
  },
  closedPill: { backgroundColor: colors.textSecondary, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  cartWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: layout.hPad },
  cartBar: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary, borderRadius: radius.lg,
    paddingHorizontal: 14, paddingVertical: 12, overflow: 'hidden', ...shadow(10),
  },
  cartIcon: {
    width: 38, height: 38, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center',
    justifyContent: 'center', marginRight: 12,
  },
  orderCard: {
    backgroundColor: colors.white, borderRadius: radius.lg, padding: 14, marginHorizontal: layout.hPad,
    marginBottom: 12, ...shadow(2), overflow: 'hidden',
  },
  orderDivider: { borderBottomWidth: 1, borderStyle: 'dashed', borderColor: colors.border, marginVertical: 10 },
  orderFoot: { marginTop: 10 },
  orderActions: { marginTop: 12, gap: 10 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 36, borderRadius: radius.sm },
  actionPrimary: { backgroundColor: colors.primary },
  actionOutline: { borderWidth: 1.5, borderColor: colors.primary },
  ratedRow: { marginLeft: 4 },
});
