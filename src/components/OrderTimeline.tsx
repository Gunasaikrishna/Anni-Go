import React, { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme';
import { Order, OrderStatus } from '../types';
import { formatTime } from '../utils/format';
import AppText from './AppText';
import Icon from './Icon';

const STEPS: { status: OrderStatus; title: string; sub: string; icon: string }[] = [
  { status: 'placed', title: 'Order placed', sub: 'Waiting for the store to confirm', icon: 'receipt-text-check-outline' },
  { status: 'accepted', title: 'Order confirmed', sub: 'Store is preparing your order', icon: 'chef-hat' },
  { status: 'packed', title: 'Packed', sub: 'Assigning a delivery partner', icon: 'package-variant-closed' },
  { status: 'rider_assigned', title: 'Delivery partner assigned', sub: 'On the way to the store', icon: 'account-check-outline' },
  { status: 'picked_up', title: 'Out for delivery', sub: 'Your order is on the way', icon: 'moped' },
  { status: 'delivered', title: 'Delivered', sub: 'Enjoy! Rate your experience', icon: 'home-heart' },
];

function OrderTimeline({ order }: { order: Order }) {
  if (order.status === 'cancelled' || order.status === 'rejected') {
    return (
      <View style={styles.cancel}>
        <Icon name="close-octagon-outline" size={22} color={colors.danger} />
        <View style={styles.flex}>
          <AppText variant="title" color={colors.danger}>
            {order.status === 'cancelled' ? 'Order cancelled' : 'Store could not accept this order'}
          </AppText>
          <AppText variant="caption" color={colors.textSecondary}>
            {order.cancelReason ?? ''}
            {order.paymentStatus === 'refunded' ? ' · Refund initiated to source (3-5 days)' : ''}
          </AppText>
        </View>
      </View>
    );
  }
  const currentIdx = STEPS.findIndex(s => s.status === order.status);
  return (
    <View>
      {STEPS.map((s, i) => {
        const done = i <= currentIdx;
        const current = i === currentIdx;
        const at = order.timeline.find(t => t.status === s.status)?.at;
        return (
          <View key={s.status} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, done && styles.dotDone, current && styles.dotCurrent]}>
                <Icon name={done && !current ? 'check' : s.icon} size={14} color={done ? colors.white : colors.muted} />
              </View>
              {i < STEPS.length - 1 ? <View style={[styles.line, i < currentIdx && styles.lineDone]} /> : null}
            </View>
            <View style={styles.body}>
              <View style={styles.titleRow}>
                <AppText variant="title" color={done ? colors.text : colors.muted} style={styles.flex}>
                  {s.title}
                </AppText>
                {at ? (
                  <AppText variant="small" color={colors.muted}>
                    {formatTime(at)}
                  </AppText>
                ) : null}
              </View>
              {current ? (
                <AppText variant="caption" color={colors.textSecondary}>
                  {s.sub}
                </AppText>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row' },
  rail: { alignItems: 'center', width: 30 },
  dot: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.divider, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.primary },
  dotCurrent: { backgroundColor: colors.accentDark, borderWidth: 3, borderColor: colors.accentLight },
  line: { width: 2, flex: 1, minHeight: 18, backgroundColor: colors.divider, marginVertical: 2 },
  lineDone: { backgroundColor: colors.primary },
  body: { flex: 1, marginLeft: 12, paddingBottom: 16, paddingTop: 3 },
  titleRow: { flexDirection: 'row', alignItems: 'center' },
  cancel: { flexDirection: 'row', gap: 12, padding: 14, backgroundColor: colors.dangerLight, borderRadius: 12 },
});

export default memo(OrderTimeline);
