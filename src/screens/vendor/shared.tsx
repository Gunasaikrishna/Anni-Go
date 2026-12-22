import React, { memo, useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Badge, Button, Card, Icon, Row } from '../../components';
import { useAppSelector } from '../../store';
import { colors, radius, spacing } from '../../theme';
import { Category, Order } from '../../types';
import { formatINR, itemsSummary, timeAgo } from '../../utils/format';

export const WORDING: Record<Category, { preparing: string; ready: string; doneBtn: string }> = {
  food: { preparing: 'Preparing', ready: 'Food ready', doneBtn: 'Food ready · Packing completed' },
  grocery: { preparing: 'Packing', ready: 'Packed', doneBtn: 'Packing completed' },
  fashion: { preparing: 'Packing', ready: 'Packed', doneBtn: 'Packing completed' },
};

export const REJECT_REASONS = [
  'Item(s) out of stock',
  'Store closing soon',
  'Too many orders right now',
  'Cannot deliver to this area',
  'Other',
];

export function useVendorStore() {
  const storeId = useAppSelector(s => s.auth.user?.storeId);
  return useAppSelector(s => s.partners.stores.find(x => x.id === storeId));
}

export function useRiderName(riderId?: string) {
  return useAppSelector(s => (riderId ? s.partners.riders.find(r => r.id === riderId)?.name : undefined));
}

export const firstName = (n: string) => n.split(' ')[0];

export const isToday = (ts: number) => new Date(ts).toDateString() === new Date().toDateString();

export function DispatchLine({ order }: { order: Order }) {
  const riderName = useRiderName(order.dispatch.offeredTo);
  const d = order.dispatch;
  const meta = useMemo(() => {
    if (d.state === 'offered')
      return { icon: 'account-clock-outline', text: `Offered to ${riderName ?? 'rider'}, waiting…`, color: colors.purple };
    if (d.state === 'no_riders')
      return { icon: 'account-off-outline', text: 'No riders nearby, retrying…', color: colors.danger };
    return { icon: 'radar', text: 'Finding delivery partner…', color: colors.purple };
  }, [d.state, riderName]);
  return (
    <Row style={styles.dispatch}>
      <Icon name={meta.icon} size={16} color={meta.color} />
      <AppText variant="caption" weight="medium" color={meta.color} style={styles.flex} numberOfLines={1}>
        {'  '}
        {meta.text}
      </AppText>
      {d.declinedBy.length ? (
        <AppText variant="small" color={colors.muted}>
          {d.declinedBy.length} declined
        </AppText>
      ) : null}
    </Row>
  );
}

interface CardProps {
  order: Order;
  onOpen: (id: string) => void;
  onAccept: (id: string) => void;
  onReject: (id: string) => void;
  onPacked: (id: string) => void;
}

export const VendorOrderCard = memo(({ order, onOpen, onAccept, onReject, onPacked }: CardProps) => {
  const riderName = useRiderName(order.riderId);
  const isNew = order.status === 'placed';
  const words = WORDING[order.category];
  const itemCount = order.items.reduce((a, i) => a + i.qty, 0);
  return (
    <Card onPress={() => onOpen(order.id)} style={[styles.card, isNew && styles.newCard]}>
      <Row between>
        <Row>
          <AppText variant="title">#{order.id}</AppText>
          {isNew ? <Badge label="NEW" color={colors.primaryDark} bg={colors.accent} style={styles.newBadge} /> : null}
        </Row>
        <AppText variant="small" color={colors.muted}>
          {timeAgo(order.createdAt)}
        </AppText>
      </Row>
      <Row style={styles.meta}>
        <Icon name="account-outline" size={14} color={colors.textSecondary} />
        <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={styles.flex}>
          {' '}
          {firstName(order.customerName)} · {order.address.area}
        </AppText>
      </Row>
      <AppText variant="body" numberOfLines={2} style={styles.items}>
        {itemsSummary(order.items)}
      </AppText>
      <Row between style={styles.footer}>
        <Row>
          <AppText variant="title" weight="bold" color={colors.primary}>
            {formatINR(order.pricing.vendorPayout)}
          </AppText>
          <AppText variant="small" color={colors.muted}>
            {'  '}
            {itemCount} item{itemCount > 1 ? 's' : ''}
          </AppText>
        </Row>
        <Badge
          label={order.paymentMethod === 'cod' ? 'COD' : 'Paid online'}
          icon={order.paymentMethod === 'cod' ? 'cash' : 'check-decagram'}
          color={order.paymentMethod === 'cod' ? colors.warning : colors.success}
          bg={order.paymentMethod === 'cod' ? colors.warningLight : colors.successLight}
        />
      </Row>

      {order.instructions ? (
        <Row style={styles.note}>
          <Icon name="note-text-outline" size={14} color={colors.accentDark} />
          <AppText variant="small" color={colors.accentDark} numberOfLines={2} style={styles.flex}>
            {'  '}
            {order.instructions}
          </AppText>
        </Row>
      ) : null}

      {isNew ? (
        <Row style={styles.actions}>
          <Button title="Reject" variant="outline" size="sm" onPress={() => onReject(order.id)} style={styles.actBtn} icon="close" />
          <View style={styles.gap} />
          <Button title="Accept order" size="sm" onPress={() => onAccept(order.id)} style={[styles.actBtn, styles.grow]} icon="check" />
        </Row>
      ) : null}
      {order.status === 'accepted' ? (
        <Button title={words.doneBtn} variant="accent" icon="package-variant-closed-check" onPress={() => onPacked(order.id)} style={styles.actionsSingle} />
      ) : null}
      {order.status === 'packed' ? <DispatchLine order={order} /> : null}
      {(order.status === 'rider_assigned' || order.status === 'picked_up') && riderName ? (
        <Row style={styles.dispatch}>
          <Icon name="moped" size={16} color={colors.primary} />
          <AppText variant="caption" weight="medium" color={colors.primary} style={styles.flex}>
            {'  '}
            {riderName} · {order.status === 'picked_up' ? 'Out for delivery' : 'Coming to pick up'}
          </AppText>
        </Row>
      ) : null}
    </Card>
  );
});

export function PillButton({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.pill}>
      <Icon name={icon} size={16} color={colors.primary} />
      <AppText variant="caption" weight="semibold" color={colors.primary}>
        {' '}
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flex: 2 },
  gap: { width: 10 },
  card: { marginBottom: spacing.md },
  newCard: { borderWidth: 1.5, borderColor: colors.accent },
  newBadge: { marginLeft: 8 },
  meta: { marginTop: 4 },
  items: { marginTop: 8 },
  footer: { marginTop: 10 },
  note: { marginTop: 10, backgroundColor: colors.accentLight, padding: 8, borderRadius: radius.sm },
  actions: { marginTop: 14 },
  actBtn: { flex: 1 },
  actionsSingle: { marginTop: 14 },
  dispatch: { marginTop: 12, padding: 10, borderRadius: radius.sm, backgroundColor: colors.primarySoft },
  pill: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: radius.pill, backgroundColor: colors.primaryLight,
  },
});
