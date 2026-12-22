import React, { memo, useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import {
  AppText, Badge, Card, EmojiTile, EmptyState, Header, Icon, Row, Screen, Segmented,
} from '../../components';
import { useAppSelector } from '../../store';
import { colors, layout, radius, spacing } from '../../theme';
import { Order } from '../../types';
import { formatDateTime, formatINR } from '../../utils/format';
import { isToday, lastAt, selectDeliveredRiderOrders, useMeRider, withinDays } from './shared';

type Period = 'today' | 'week' | 'all';

const HistoryRow = memo(({ o }: { o: Order }) => (
  <Card style={styles.row}>
    <Row>
      <EmojiTile emoji={o.storeEmoji} size={46} />
      <View style={styles.info}>
        <Row>
          <AppText variant="title" numberOfLines={1} style={styles.flexShrink}>
            {o.storeName}
          </AppText>
        </Row>
        <Row style={styles.route}>
          <Icon name="arrow-right" size={12} color={colors.muted} />
          <AppText variant="caption" color={colors.textSecondary} numberOfLines={1} style={styles.flexShrink}>
            {' '}
            {o.address.area} · {o.distanceKm.toFixed(1)} km
          </AppText>
        </Row>
        <AppText variant="small" color={colors.muted}>
          #{o.id} · {formatDateTime(lastAt(o))}
        </AppText>
      </View>
      <View style={styles.right}>
        <AppText variant="title" color={colors.success}>
          +{formatINR(o.pricing.riderPayout)}
        </AppText>
        <Badge
          label={o.paymentMethod === 'cod' ? 'COD' : 'Online'}
          color={o.paymentMethod === 'cod' ? colors.accentDark : colors.info}
          bg={o.paymentMethod === 'cod' ? colors.accentLight : colors.infoLight}
          style={styles.badge}
        />
      </View>
    </Row>
    {o.rating ? (
      <Row style={styles.rating}>
        <AppText variant="small" color={colors.textSecondary}>
          Customer rated you{'  '}
        </AppText>
        {[1, 2, 3, 4, 5].map(i => (
          <Icon key={i} name={i <= o.rating!.rider ? 'star' : 'star-outline'} size={14} color={colors.accent} />
        ))}
      </Row>
    ) : null}
  </Card>
));

export default function RiderHistory() {
  const rider = useMeRider();
  const delivered = useAppSelector(selectDeliveredRiderOrders);
  const [period, setPeriod] = useState<Period>('week');

  const filtered = useMemo(
    () =>
      delivered.filter(o =>
        period === 'today' ? isToday(lastAt(o)) : period === 'week' ? withinDays(lastAt(o), 7) : true,
      ),
    [delivered, period],
  );

  const summary = useMemo(() => {
    const week = delivered.filter(o => withinDays(lastAt(o), 7));
    const rated = delivered.filter(o => o.rating);
    return {
      week: week.length,
      earned: filtered.reduce((a, o) => a + o.pricing.riderPayout, 0),
      avg: rated.length ? rated.reduce((a, o) => a + (o.rating?.rider ?? 0), 0) / rated.length : rider?.rating ?? 0,
    };
  }, [delivered, filtered, rider]);

  const renderItem = useCallback(({ item }: { item: Order }) => <HistoryRow o={item} />, []);

  return (
    <Screen>
      <Header back={false} title="Deliveries" subtitle="Your delivery history" />
      <FlatList
        data={filtered}
        keyExtractor={o => o.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        initialNumToRender={8}
        ListHeaderComponent={
          <>
            <View style={styles.summary}>
              <SummaryCell value={(rider?.totalDeliveries ?? 0).toLocaleString('en-IN')} label="Total deliveries" />
              <View style={styles.sep} />
              <SummaryCell value={String(summary.week)} label="This week" />
              <View style={styles.sep} />
              <SummaryCell value={summary.avg.toFixed(1) + ' ★'} label="Avg rating" />
            </View>
            <Segmented
              style={styles.seg}
              value={period}
              onChange={setPeriod}
              options={[
                { key: 'today', label: 'Today' },
                { key: 'week', label: 'This week' },
                { key: 'all', label: 'All' },
              ]}
            />
            {filtered.length ? (
              <Row between style={styles.listHead}>
                <AppText variant="caption" color={colors.textSecondary}>
                  {filtered.length} deliveries
                </AppText>
                <AppText variant="caption" weight="semibold" color={colors.success}>
                  Earned {formatINR(summary.earned)}
                </AppText>
              </Row>
            ) : null}
          </>
        }
        ListEmptyComponent={<EmptyState emoji="🛵" title="No deliveries yet" message="Completed deliveries will show up here." />}
      />
    </Screen>
  );
}

function SummaryCell({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.cell}>
      <AppText variant="h3" color={colors.white} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="small" color="rgba(255,255,255,0.75)" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flexShrink: { flexShrink: 1 },
  list: { paddingHorizontal: layout.hPad, paddingBottom: 32, flexGrow: 1 },
  summary: {
    flexDirection: 'row', backgroundColor: colors.primary, borderRadius: radius.xl, paddingVertical: 18, marginTop: spacing.lg,
  },
  cell: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  sep: { width: 1, backgroundColor: 'rgba(255,255,255,0.18)' },
  seg: { paddingHorizontal: 0 },
  listHead: { marginBottom: 10 },
  row: { marginBottom: spacing.md },
  info: { flex: 1, marginHorizontal: 12 },
  route: { marginVertical: 2 },
  right: { alignItems: 'flex-end' },
  badge: { marginTop: 6, alignSelf: 'flex-end' },
  rating: { marginTop: 10, paddingTop: 10, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
});
