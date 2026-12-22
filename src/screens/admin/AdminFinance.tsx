import { useNavigation } from '@react-navigation/native';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Badge, Card, DashedDivider, Divider, Header, Icon, InfoBanner, KV, Row, Screen, SectionHeader,
} from '../../components';
import { ADMIN_ANALYTICS } from '../../data/orders';
import { useAppSelector } from '../../store';
import { computePricing, formatINR, TYPICAL_AGGREGATOR } from '../../services/pricing';
import { colors, layout, radius } from '../../theme';
import { selectWeekLive } from './helpers';

function LinkCard({ icon, title, sub, onPress, color, bg }: { icon: string; title: string; sub: string; onPress: () => void; color: string; bg: string }) {
  return (
    <Card onPress={onPress} style={styles.link}>
      <View style={[styles.linkIcon, { backgroundColor: bg }]}>
        <Icon name={icon} size={22} color={color} />
      </View>
      <AppText variant="title" numberOfLines={1}>
        {title}
      </AppText>
      <AppText variant="caption" color={colors.textSecondary} numberOfLines={2}>
        {sub}
      </AppText>
    </Card>
  );
}

function FlowStep({ icon, title, sub, last }: { icon: string; title: string; sub: string; last?: boolean }) {
  return (
    <Row center={false}>
      <View style={styles.flowRail}>
        <View style={styles.flowDot}>
          <Icon name={icon} size={16} color={colors.primary} />
        </View>
        {!last ? <View style={styles.flowLine} /> : null}
      </View>
      <View style={styles.flowBody}>
        <AppText variant="title">{title}</AppText>
        <AppText variant="caption" color={colors.textSecondary}>
          {sub}
        </AppText>
      </View>
    </Row>
  );
}

function CompareRow({ label, ours, theirs, better }: { label: string; ours: string; theirs: string; better: boolean }) {
  return (
    <Row style={styles.cmpRow}>
      <AppText variant="body" color={colors.textSecondary} style={styles.cmpLabel}>
        {label}
      </AppText>
      <AppText variant="title" color={better ? colors.success : colors.text} style={styles.cmpCell} align="center">
        {ours}
      </AppText>
      <AppText variant="body" color={colors.textSecondary} style={styles.cmpCell} align="center">
        {theirs}
      </AppText>
    </Row>
  );
}

export default function AdminFinance() {
  const nav = useNavigation<any>();
  const s = useAppSelector(st => st.settings.pricing);
  const live = useAppSelector(selectWeekLive);
  const base = ADMIN_ANALYTICS.weeklyPnl;

  const pnl = useMemo(() => {
    const revenue = {
      markup: base.markupRevenue + live.markup,
      commission: base.vendorCommission + live.commission,
      delivery: base.deliveryFees + live.delivery,
      platform: base.platformFees + live.platform,
    };
    const costs = {
      discounts: base.discounts + live.discount,
      riders: base.riderPayouts + live.rider,
      gateway: base.gatewayFees + live.gateway,
      marketing: base.marketing,
      server: base.serverCosts,
    };
    const totalRev = Object.values(revenue).reduce((a, b) => a + b, 0);
    const totalCost = Object.values(costs).reduce((a, b) => a + b, 0);
    const gmv = base.gmv + live.gmv;
    const net = totalRev - totalCost;
    return { revenue, costs, totalRev, totalCost, gmv, net, margin: (net / gmv) * 100 };
  }, [base, live]);

  const example = useMemo(() => computePricing([{ vendorPrice: 150, qty: 1 }], 2.5, 'razorpay', s), [s]);
  const theirDelivery = TYPICAL_AGGREGATOR.deliveryBaseFee;

  return (
    <Screen>
      <Header title="Finance" subtitle="Profit & loss · pricing · payouts" back={false} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* net profit hero */}
        <View style={styles.hero}>
          <AppText variant="small" color="rgba(255,255,255,0.7)">
            NET PROFIT · LAST 7 DAYS
          </AppText>
          <AppText variant="h1" color={pnl.net >= 0 ? colors.accent : '#FF9B9B'}>
            {formatINR(pnl.net)}
          </AppText>
          <Row style={styles.heroRow}>
            <View style={styles.flex}>
              <AppText variant="small" color="rgba(255,255,255,0.7)">
                GMV
              </AppText>
              <AppText variant="title" color={colors.white}>
                {formatINR(pnl.gmv)}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="small" color="rgba(255,255,255,0.7)">
                Revenue
              </AppText>
              <AppText variant="title" color={colors.white}>
                {formatINR(pnl.totalRev)}
              </AppText>
            </View>
            <View style={styles.flex}>
              <AppText variant="small" color="rgba(255,255,255,0.7)">
                Margin
              </AppText>
              <AppText variant="title" color={colors.white}>
                {pnl.margin.toFixed(2)}%
              </AppText>
            </View>
          </Row>
        </View>

        <Row style={styles.links}>
          <LinkCard icon="tune-variant" title="Pricing & commission" sub={`Markup ${s.markupPct}% · Commission ${s.vendorCommissionPct}%`} onPress={() => nav.navigate('PricingSettings')} color={colors.primary} bg={colors.primaryLight} />
          <View style={styles.gap} />
          <LinkCard icon="bank-transfer-out" title="Weekly payouts" sub="Vendors & delivery partners" onPress={() => nav.navigate('Payouts')} color={colors.accentDark} bg={colors.accentLight} />
        </Row>

        <SectionHeader title="Profit & loss" subtitle={`This week${live.count ? ` · includes ${live.count} live delivered orders` : ''}`} />
        <Card>
          <AppText variant="small" color={colors.success} style={styles.group}>
            REVENUE
          </AppText>
          <KV k="Markup on vendor prices" v={formatINR(pnl.revenue.markup)} />
          <KV k="Vendor commission" v={formatINR(pnl.revenue.commission)} />
          <KV k="Delivery fees collected" v={formatINR(pnl.revenue.delivery)} />
          <KV k="Platform fees" v={formatINR(pnl.revenue.platform)} />
          <KV k="Total revenue" v={formatINR(pnl.totalRev)} bold color={colors.success} />
          <DashedDivider />
          <AppText variant="small" color={colors.danger} style={styles.group}>
            COSTS
          </AppText>
          <KV k="Discounts & offers" v={`-${formatINR(pnl.costs.discounts)}`} />
          <KV k="Rider payouts" v={`-${formatINR(pnl.costs.riders)}`} />
          <KV k="Razorpay fees (~2%)" v={`-${formatINR(pnl.costs.gateway)}`} />
          <KV k="Marketing" v={`-${formatINR(pnl.costs.marketing)}`} />
          <KV k="Servers & SMS" v={`-${formatINR(pnl.costs.server)}`} />
          <KV k="Total costs" v={`-${formatINR(pnl.totalCost)}`} bold color={colors.danger} />
          <View style={[styles.net, { backgroundColor: pnl.net >= 0 ? colors.successLight : colors.dangerLight }]}>
            <AppText variant="title" color={pnl.net >= 0 ? colors.success : colors.danger}>
              Net {pnl.net >= 0 ? 'profit' : 'loss'}
            </AppText>
            <AppText variant="h3" color={pnl.net >= 0 ? colors.success : colors.danger}>
              {formatINR(pnl.net)}
            </AppText>
          </View>
        </Card>

        <SectionHeader title="Unit economics" subtitle="One order · vendor price ₹150 · 2.5 km · paid online" />
        <Card>
          <KV k="Vendor's price" v={formatINR(150)} />
          <KV k={`+ AnniGo markup (${s.markupPct}%)`} v={formatINR(example.markup)} />
          <KV k="+ Delivery fee" v={example.deliveryFee ? formatINR(example.deliveryFee) : 'FREE'} />
          <KV k="+ Platform fee" v={formatINR(example.platformFee)} />
          <KV k="Customer pays" v={formatINR(example.total)} bold />
          <Divider />
          <KV k="Vendor receives" v={formatINR(example.vendorPayout, 2)} />
          <KV k="Rider receives" v={formatINR(example.riderPayout)} />
          <KV k="Razorpay keeps" v={formatINR(example.gatewayFee, 2)} />
          <View style={[styles.net, { backgroundColor: example.platformProfit >= 0 ? colors.successLight : colors.dangerLight }]}>
            <AppText variant="title" color={example.platformProfit >= 0 ? colors.success : colors.danger}>
              AnniGo keeps
            </AppText>
            <AppText variant="h3" color={example.platformProfit >= 0 ? colors.success : colors.danger}>
              {formatINR(example.platformProfit, 2)}
            </AppText>
          </View>
        </Card>

        <SectionHeader title="AnniGo vs big apps" subtitle="Why vendors and customers switch" />
        <Card>
          <Row style={styles.cmpHead}>
            <View style={styles.cmpLabel} />
            <View style={styles.cmpCell}>
              <Badge label="AnniGo" color={colors.white} bg={colors.primary} style={styles.center} />
            </View>
            <AppText variant="small" color={colors.muted} style={styles.cmpCell} align="center">
              {TYPICAL_AGGREGATOR.label}
            </AppText>
          </Row>
          <CompareRow label="Vendor commission" ours={`${s.vendorCommissionPct}%`} theirs={`~${TYPICAL_AGGREGATOR.vendorCommissionPct}%`} better={s.vendorCommissionPct < TYPICAL_AGGREGATOR.vendorCommissionPct} />
          <CompareRow label="Customer platform fee" ours={formatINR(s.platformFee)} theirs={`~${formatINR(TYPICAL_AGGREGATOR.platformFee)}`} better={s.platformFee < TYPICAL_AGGREGATOR.platformFee} />
          <CompareRow label="Delivery fee (≤2 km)" ours={formatINR(s.deliveryBaseFee)} theirs={`~${formatINR(theirDelivery)}`} better={s.deliveryBaseFee < theirDelivery} />
          <CompareRow label="Price markup" ours={`${s.markupPct}%`} theirs="Varies" better />
          <InfoBanner
            icon="rocket-launch-outline"
            text="Launch pricing is lower than big aggregators. Increase markup or commission from Pricing & commission as order volume grows."
            color={colors.primary}
            bg={colors.primaryLight}
            style={styles.banner}
          />
        </Card>

        <SectionHeader title="How money flows" />
        <Card>
          <FlowStep icon="account-cash-outline" title="Customer pays" sub="UPI / card / netbanking via Razorpay, straight into the AnniGo account." />
          <FlowStep icon="bank-outline" title="AnniGo Razorpay account" sub="Holds the full order value. Razorpay deducts ~2% gateway fee." />
          <FlowStep icon="storefront-outline" title="Vendors paid weekly" sub="Vendor price minus commission, settled every Monday (Payouts)." />
          <FlowStep icon="moped-outline" title="Riders paid weekly" sub="Per-delivery pay + incentives to bank / UPI." />
          <FlowStep
            icon="cash"
            title="Cash on delivery"
            sub="Cash collected is recorded in the rider wallet. The rider pays it back through the AnniGo UPI QR, or it is deducted from the weekly payout."
            last
          />
        </Card>

        <Pressable onPress={() => nav.navigate('Payouts')} style={styles.cta}>
          <Icon name="bank-transfer-out" size={20} color={colors.primaryDark} />
          <AppText variant="title" color={colors.primaryDark} style={styles.ctaText}>
            Review this week's payouts
          </AppText>
          <Icon name="arrow-right" size={20} color={colors.primaryDark} />
        </Pressable>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignSelf: 'center' },
  scroll: { padding: layout.hPad, paddingBottom: 40 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: 18 },
  heroRow: { marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(255,255,255,0.25)' },
  links: { marginTop: 14, alignItems: 'stretch' },
  gap: { width: 12 },
  link: { flex: 1 },
  linkIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  group: { letterSpacing: 0.5, marginBottom: 2 },
  net: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: radius.md, marginTop: 10 },
  cmpHead: { marginBottom: 6 },
  cmpRow: { paddingVertical: 9, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  cmpLabel: { flex: 1.4 },
  cmpCell: { flex: 1 },
  banner: { marginTop: 12 },
  flowRail: { alignItems: 'center', width: 34 },
  flowDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  flowLine: { width: 2, flex: 1, minHeight: 14, backgroundColor: colors.primaryLight, marginVertical: 2 },
  flowBody: { flex: 1, marginLeft: 12, paddingBottom: 14 },
  cta: {
    marginTop: 20, flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accent, padding: 16, borderRadius: radius.lg,
  },
  ctaText: { flex: 1, marginLeft: 10 },
});
