import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Badge, Button, Card, Divider, EmojiTile, Header, Icon, RatingBadge, Row, Screen,
} from '../../components';
import { CATEGORY_META } from '../../data/catalog';
import { useAppDispatch, useAppSelector } from '../../store';
import { signOut } from '../../store/actions';
import { colors, layout, spacing } from '../../theme';
import { formatDate } from '../../utils/format';
import { useVendorStore } from './shared';

const HOURS = [
  { d: 'Mon – Fri', t: '9:00 AM – 11:00 PM' },
  { d: 'Sat – Sun', t: '8:00 AM – 11:30 PM' },
];

export default function VendorProfile() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(s => s.auth.user);
  const vendor = useAppSelector(s => s.partners.vendors.find(v => v.id === user?.id));
  const store = useVendorStore();

  const logout = () =>
    Alert.alert('Log out?', 'You will stop receiving new orders on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => dispatch(signOut()) },
    ]);

  const support = () =>
    nav.navigate('Call', { orderId: 'support', peerRole: 'support', peerName: 'AnniGo Partner Support' });

  return (
    <Screen>
      <Header back={false} title="Profile" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.block}>
          <Row>
            <EmojiTile emoji={store?.emoji ?? '🏪'} size={64} bg={store?.color ?? colors.primaryLight} />
            <View style={styles.storeInfo}>
              <AppText variant="h3" numberOfLines={2}>
                {store?.name ?? vendor?.businessName}
              </AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {store ? CATEGORY_META[store.category].label : ''} · {store?.area}
              </AppText>
              <Row style={styles.mt6}>
                {store ? <RatingBadge value={store.rating} /> : null}
                <AppText variant="small" color={colors.muted}>
                  {'  '}
                  {store?.ratingCount.toLocaleString('en-IN')} ratings
                </AppText>
              </Row>
            </View>
          </Row>
          <Divider />
          <Row between>
            <AppText variant="caption" color={colors.textSecondary}>
              Vendor ID
            </AppText>
            <AppText variant="title" color={colors.primary}>
              {user?.id}
            </AppText>
          </Row>
          <Row between style={styles.mt6}>
            <AppText variant="caption" color={colors.textSecondary}>
              Status
            </AppText>
            <Badge
              label={vendor?.status === 'approved' ? 'Verified partner' : vendor?.status === 'pending' ? 'Pending approval' : 'Blocked'}
              icon={vendor?.status === 'approved' ? 'check-decagram' : 'clock-outline'}
              color={vendor?.status === 'approved' ? colors.success : colors.warning}
              bg={vendor?.status === 'approved' ? colors.successLight : colors.warningLight}
            />
          </Row>
        </Card>

        <Section title="Owner">
          <Line icon="account-outline" label="Name" value={vendor?.ownerName ?? user?.name ?? '—'} />
          <Line icon="phone-outline" label="Phone" value={vendor?.phoneMasked ?? '—'} />
          <Line icon="calendar-outline" label="Partner since" value={vendor ? formatDate(vendor.joinedAt) : '—'} />
          <Line icon="map-marker-outline" label="Address" value={store?.address ?? '—'} last />
        </Section>

        <Section title="Business documents">
          <Line icon="file-document-outline" label="GSTIN" value={vendor?.gstin ?? 'Not added'} />
          {store?.category === 'food' ? <Line icon="food-outline" label="FSSAI" value={vendor?.fssai ?? 'Not added'} /> : null}
          <Line icon="bank-outline" label="Bank account" value="HDFC Bank •••• 4521" />
          <Line icon="cash-sync" label="Settlement" value="Weekly · Monday" last />
        </Section>

        <Section title="Business hours">
          {HOURS.map((h, i) => (
            <Line key={h.d} icon="clock-outline" label={h.d} value={h.t} last={i === HOURS.length - 1} />
          ))}
        </Section>

        <Card style={styles.block} padded={false}>
          <Action icon="headset" label="Partner support" sub="Free in-app call" onPress={support} />
          <Action icon="file-document-multiple-outline" label="Terms & payout policy" sub="Commission, settlement & refunds" onPress={() => Alert.alert('Partner policy', 'AnniGo adds a small margin on top of your price. Commission starts at 0% and settlements are made weekly every Monday.')} last />
        </Card>

        <Button title="Log out" variant="outline" icon="logout" onPress={logout} style={styles.block} />
        <AppText variant="small" color={colors.muted} align="center" style={styles.version}>
          AnniGo Partner · v1.0.0
        </AppText>
      </ScrollView>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card style={styles.block}>
      <AppText variant="title" style={styles.sectionTitle}>
        {title}
      </AppText>
      {children}
    </Card>
  );
}

function Line({ icon, label, value, last }: { icon: string; label: string; value: string; last?: boolean }) {
  return (
    <Row style={[styles.line, !last && styles.lineBorder]}>
      <Icon name={icon} size={18} color={colors.primary} />
      <AppText variant="caption" color={colors.textSecondary} style={styles.lineLabel}>
        {label}
      </AppText>
      <AppText variant="body" weight="medium" style={styles.lineValue} numberOfLines={2}>
        {value}
      </AppText>
    </Row>
  );
}

function Action({ icon, label, sub, onPress, last }: { icon: string; label: string; sub: string; onPress: () => void; last?: boolean }) {
  return (
    <Pressable onPress={onPress} android_ripple={{ color: colors.primaryLight }} style={[styles.action, !last && styles.lineBorder]}>
      <View style={styles.actionIcon}>
        <Icon name={icon} size={20} color={colors.primary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="title">{label}</AppText>
        <AppText variant="small" color={colors.muted}>
          {sub}
        </AppText>
      </View>
      <Icon name="chevron-right" size={22} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  mt6: { marginTop: 6 },
  content: { padding: layout.hPad, paddingBottom: 32 },
  block: { marginBottom: spacing.md },
  storeInfo: { flex: 1, marginLeft: 14 },
  sectionTitle: { marginBottom: 4 },
  line: { paddingVertical: 10 },
  lineBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  lineLabel: { marginLeft: 10, width: 100 },
  lineValue: { flex: 1, textAlign: 'right' },
  action: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg },
  actionIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  version: { marginTop: 4 },
});
