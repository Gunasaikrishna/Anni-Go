import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  AppText, BarChart, Card, Divider, Header, Icon, InfoBanner, KV, Row, Screen, Segmented, StatCard,
} from '../../components';
import { useAppSelector } from '../../store';
import { selectVendorOrders } from '../../store/selectors';
import { colors, layout, radius, spacing } from '../../theme';
import { formatDate, formatINR } from '../../utils/format';
import { isToday } from './shared';

type Period = 'today' | 'week' | 'all';
const DAY = 86400000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** deterministic "historical" baseline so a fresh demo store never shows an empty chart */
const baseline = (seed: string, i: number) => {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return 1800 + ((h * (i + 3) * 7919) % 4200);
};

function nextMonday() {
  const d = new Date();
  const add = ((8 - d.getDay()) % 7) || 7;
  d.setDate(d.getDate() + add);
  d.setHours(10, 0, 0, 0);
  return d.getTime();
}

export default function VendorEarnings() {
  const { width } = useWindowDimensions();
  const vendorId = useAppSelector(s => s.auth.user?.id ?? '');
  const orders = useAppSelector(selectVendorOrders);
  const [period, setPeriod] = useState<Period>('week');

  const valid = useMemo(() => orders.filter(o => o.status === 'delivered' || ['accepted', 'packed', 'rider_assigned', 'picked_up'].includes(o.status)), [orders]);

  const totals = useMemo(() => {
    const now = Date.now();
    const list = valid.filter(o =>
      period === 'today' ? isToday(o.createdAt) : period === 'week' ? now - o.createdAt < 7 * DAY : true,
    );
    const gross = list.reduce((a, o) => a + o.pricing.vendorItemTotal, 0);
    const commission = list.reduce((a, o) => a + o.pricing.vendorCommission, 0);
    return { gross, commission, net: gross - commission, count: list.length, avg: list.length ? gross / list.length : 0 };
  }, [valid, period]);

  const chart = useMemo(() => {
    const out: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * DAY);
      const key = d.toDateString();
      const real = valid
        .filter(o => new Date(o.createdAt).toDateString() === key)
        .reduce((a, o) => a + o.pricing.vendorPayout, 0);
      out.push({ label: DAYS[d.getDay()], value: Math.round(real + (i === 0 ? 0 : baseline(vendorId, i))) });
    }
    return out;
  }, [valid, vendorId]);

  const pending = useMemo(
    () => valid.filter(o => o.status === 'delivered' && Date.now() - o.createdAt < 7 * DAY).reduce((a, o) => a + o.pricing.vendorPayout, 0) + baseline(vendorId, 9) * 3,
    [valid, vendorId],
  );

  const history = useMemo(
    () =>
      [1, 2, 3, 4].map(w => ({
        id: 'po' + w,
        at: nextMonday() - w * 7 * DAY,
        amount: baseline(vendorId, w) * 6 + 1200 * w,
        utr: 'UTR' + (884210 + w * 1337),
      })),
    [vendorId],
  );

  const chartW = Math.min(width, 700) - layout.hPad * 2 - spacing.lg * 2;

  return (
    <Screen>
      <Header back={false} title="Earnings" subtitle="Your sales & weekly settlements" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Segmented
          style={styles.seg}
          value={period}
          onChange={setPeriod}
          options={[
            { key: 'today', label: 'Today' },
            { key: 'week', label: 'This week' },
            { key: 'all', label: 'All time' },
          ]}
        />

        <View style={styles.hero}>
          <AppText variant="caption" color="rgba(255,255,255,0.75)">
            Net payout · {period === 'today' ? 'today' : period === 'week' ? 'last 7 days' : 'all time'}
          </AppText>
          <AppText variant="h1" color={colors.white} style={styles.heroValue}>
            {formatINR(totals.net, 0)}
          </AppText>
          <Row>
            <Icon name="trending-up" size={16} color={colors.accent} />
            <AppText variant="caption" color={colors.accent}>
              {'  '}
              {totals.count} orders · avg {formatINR(totals.avg)}
            </AppText>
          </Row>
        </View>

        <Row style={styles.stats}>
          <StatCard label="Gross sales" value={formatINR(totals.gross)} icon="cash-register" />
          <StatCard label="Commission" value={formatINR(totals.commission)} icon="percent-outline" color={colors.purple} bg={colors.purpleLight} />
        </Row>

        <Card style={styles.block}>
          <Row between style={styles.cardHead}>
            <AppText variant="h3">Last 7 days</AppText>
            <AppText variant="small" color={colors.muted}>
              Net payout (₹)
            </AppText>
          </Row>
          <BarChart data={chart} width={chartW} format={n => (n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n))} />
        </Card>

        <Card style={[styles.block, styles.settle]}>
          <Row>
            <View style={styles.settleIcon}>
              <Icon name="bank-transfer-in" size={24} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <AppText variant="caption" color={colors.textSecondary}>
                Next settlement · {formatDate(nextMonday())} (Monday)
              </AppText>
              <AppText variant="h2" color={colors.primary}>
                {formatINR(pending)}
              </AppText>
            </View>
          </Row>
          <Divider />
          <KV k="Bank account" v="HDFC •••• 4521" />
          <KV k="Settlement cycle" v="Weekly, every Monday" />
          <InfoBanner
            style={styles.mt8}
            text="AnniGo settles your earnings weekly to your bank account. Online payments and COD collections are both included — riders deposit COD cash with AnniGo."
          />
        </Card>

        <Card style={styles.block}>
          <AppText variant="h3" style={styles.cardHead}>
            Payout history
          </AppText>
          {history.map((h, i) => (
            <View key={h.id}>
              <Row>
                <View style={styles.histIcon}>
                  <Icon name="check" size={16} color={colors.success} />
                </View>
                <View style={styles.flex}>
                  <AppText variant="body" weight="medium">
                    Weekly settlement
                  </AppText>
                  <AppText variant="small" color={colors.muted}>
                    {formatDate(h.at)} · {h.utr}
                  </AppText>
                </View>
                <AppText variant="title" color={colors.success}>
                  {formatINR(h.amount)}
                </AppText>
              </Row>
              {i < history.length - 1 ? <Divider /> : null}
            </View>
          ))}
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mt8: { marginTop: 8 },
  content: { paddingBottom: 32 },
  seg: { paddingHorizontal: layout.hPad },
  hero: { marginHorizontal: layout.hPad, backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.xl },
  heroValue: { marginVertical: 4 },
  stats: { gap: 12, marginHorizontal: layout.hPad, marginTop: spacing.md },
  block: { marginHorizontal: layout.hPad, marginTop: spacing.md },
  cardHead: { marginBottom: 12 },
  settle: { borderWidth: 1, borderColor: colors.primaryLight },
  settleIcon: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  histIcon: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: colors.successLight, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
});
