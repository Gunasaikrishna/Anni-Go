import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Avatar, Badge, Button, Card, Header, Icon, Row, Screen,
} from '../../components';
import { useAppDispatch } from '../../store';
import { signOut } from '../../store/actions';
import { colors, layout, radius, spacing } from '../../theme';
import { formatDate } from '../../utils/format';
import { useMeRider } from './shared';

const DOCS = [
  { key: 'dl', label: 'Driving licence', icon: 'card-account-details-outline' },
  { key: 'rc', label: 'Vehicle RC', icon: 'file-document-outline' },
  { key: 'aadhaar', label: 'Aadhaar', icon: 'shield-account-outline' },
  { key: 'pan', label: 'PAN card', icon: 'card-text-outline' },
];

export default function RiderProfile() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const rider = useMeRider();

  const logout = () =>
    Alert.alert('Log out?', 'You will go offline and stop receiving delivery requests.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => dispatch(signOut()) },
    ]);

  if (!rider) {
    return (
      <Screen>
        <Header back={false} title="Profile" />
        <View style={styles.content}>
          <Button title="Log out" variant="outline" icon="logout" onPress={logout} />
        </View>
      </Screen>
    );
  }

  const verified = rider.status === 'approved';
  const noVehicle = rider.vehicle === 'Cycle';

  return (
    <Screen>
      <Header back={false} title="Profile" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Avatar name={rider.name} size={72} color={colors.accent} />
          <AppText variant="h2" color={colors.white} style={styles.name}>
            {rider.name}
          </AppText>
          <AppText variant="caption" color="rgba(255,255,255,0.75)">
            {rider.id} · {rider.phoneMasked}
          </AppText>
          <Row style={styles.heroStats}>
            <HeroStat value={rider.rating.toFixed(1) + ' ★'} label="Rating" />
            <View style={styles.sep} />
            <HeroStat value={rider.totalDeliveries.toLocaleString('en-IN')} label="Deliveries" />
            <View style={styles.sep} />
            <HeroStat value={formatDate(rider.joinedAt)} label="Joined" />
          </Row>
        </View>

        <Card style={styles.block}>
          <AppText variant="title" style={styles.sectionTitle}>
            Vehicle
          </AppText>
          <Row>
            <View style={styles.vehicleIcon}>
              <Icon name={rider.vehicle === 'Cycle' ? 'bicycle' : rider.vehicle === 'EV' ? 'scooter-electric' : 'motorbike'} size={28} color={colors.primary} />
            </View>
            <View style={styles.flex}>
              <AppText variant="title">{rider.vehicle}</AppText>
              <AppText variant="caption" color={colors.textSecondary}>
                {rider.vehicleNo}
              </AppText>
            </View>
            <Badge label={rider.area} icon="map-marker-outline" />
          </Row>
        </Card>

        <Card style={styles.block}>
          <Row between style={styles.sectionTitle}>
            <AppText variant="title">Documents</AppText>
            <Badge
              label={verified ? 'Verified' : 'Under review'}
              icon={verified ? 'check-decagram' : 'clock-outline'}
              color={verified ? colors.success : colors.warning}
              bg={verified ? colors.successLight : colors.warningLight}
            />
          </Row>
          <View style={styles.docs}>
            {DOCS.filter(d => !(noVehicle && (d.key === 'dl' || d.key === 'rc'))).map(d => (
              <View key={d.key} style={styles.doc}>
                <Icon name={d.icon} size={20} color={colors.primary} />
                <AppText variant="caption" weight="medium" style={styles.docLabel} numberOfLines={1}>
                  {d.label}
                </AppText>
                <Icon name={verified ? 'check-circle' : 'clock-outline'} size={16} color={verified ? colors.success : colors.warning} />
              </View>
            ))}
          </View>
        </Card>

        <Card style={styles.block}>
          <AppText variant="title" style={styles.sectionTitle}>
            Payout account
          </AppText>
          <Line icon="bank-outline" label="Bank" value="SBI •••• 7781" />
          <Line icon="at" label="UPI" value={`${rider.name.split(' ')[0].toLowerCase()}•••@okaxis`} />
          <Line icon="calendar-sync-outline" label="Payout" value="Weekly · Monday" last />
        </Card>

        <Card style={styles.block} padded={false}>
          <Action
            icon="headset"
            label="Rider support"
            sub="Free in-app call, 24×7"
            onPress={() => nav.navigate('Call', { orderId: 'support', peerRole: 'support', peerName: 'AnniGo Rider Support' })}
          />
          <Action icon="shield-check-outline" label="Safety & insurance" sub="Accident cover up to ₹2,00,000" onPress={() => Alert.alert('Safety & insurance', 'All active delivery partners are covered by accident insurance while online.')} />
          <Action icon="school-outline" label="Training" sub="Delivery guidelines & tips" onPress={() => Alert.alert('Training', 'Training videos will be available soon.')} last />
        </Card>

        <Button title="Log out" variant="outline" icon="logout" onPress={logout} />
        <AppText variant="small" color={colors.muted} align="center" style={styles.version}>
          AnniGo Delivery Partner · v1.0.0
        </AppText>
      </ScrollView>
    </Screen>
  );
}

function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.heroStat}>
      <AppText variant="title" color={colors.white} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
      <AppText variant="small" color="rgba(255,255,255,0.7)">
        {label}
      </AppText>
    </View>
  );
}

function Line({ icon, label, value, last }: { icon: string; label: string; value: string; last?: boolean }) {
  return (
    <Row style={[styles.line, !last && styles.lineBorder]}>
      <Icon name={icon} size={18} color={colors.primary} />
      <AppText variant="caption" color={colors.textSecondary} style={styles.lineLabel}>
        {label}
      </AppText>
      <AppText variant="body" weight="medium" style={styles.lineValue} numberOfLines={1}>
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
  content: { padding: layout.hPad, paddingBottom: 32 },
  hero: { backgroundColor: colors.primary, borderRadius: radius.xl, padding: spacing.xl, alignItems: 'center', marginBottom: spacing.md },
  name: { marginTop: 10 },
  heroStats: { marginTop: 18, alignSelf: 'stretch' },
  heroStat: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  sep: { width: 1, height: 32, backgroundColor: 'rgba(255,255,255,0.18)' },
  block: { marginBottom: spacing.md },
  sectionTitle: { marginBottom: 10 },
  vehicleIcon: {
    width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  docs: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -4 },
  doc: {
    flexDirection: 'row', alignItems: 'center', width: '50%', padding: 4,
  },
  docLabel: { flex: 1, marginHorizontal: 6 },
  line: { paddingVertical: 10 },
  lineBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  lineLabel: { marginLeft: 10, width: 70 },
  lineValue: { flex: 1, textAlign: 'right' },
  action: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg },
  actionIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  version: { marginTop: 12 },
});
