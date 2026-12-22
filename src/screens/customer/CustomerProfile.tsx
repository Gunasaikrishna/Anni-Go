import { useNavigation } from '@react-navigation/native';
import React, { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  AppText, Avatar, Button, Card, Icon, Input, Row, Screen, Sheet, Toggle,
} from '../../components';
import { useAppDispatch, useAppSelector } from '../../store';
import { resetDemoData, signOut } from '../../store/actions';
import { selectCustomerOrders } from '../../store/selectors';
import { updateProfile } from '../../store/slices/authSlice';
import { setDemoAutopilot } from '../../store/slices/settingsSlice';
import { colors, layout, radius } from '../../theme';
import { formatINR } from '../../utils/format';

export default function CustomerProfile() {
  const nav = useNavigation<any>();
  const dispatch = useAppDispatch();
  const user = useAppSelector(s => s.auth.user);
  const orders = useAppSelector(selectCustomerOrders);
  const autopilot = useAppSelector(s => s.settings.demoAutopilot);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');

  const stats = useMemo(() => {
    const delivered = orders.filter(o => o.status === 'delivered');
    const spent = delivered.reduce((a, o) => a + o.pricing.total, 0);
    // savings: free delivery + discounts the customer got
    const saved = delivered.reduce((a, o) => a + o.pricing.discount + (o.pricing.deliveryFee === 0 ? 25 : 0), 0);
    return { count: delivered.length, spent, saved };
  }, [orders]);

  if (!user) return null;

  const saveProfile = () => {
    if (name.trim().length < 2) {
      Alert.alert('Name required', 'Please enter your name.');
      return;
    }
    if (email && !/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert('Invalid email', 'Please enter a valid email address.');
      return;
    }
    dispatch(updateProfile({ name: name.trim(), email: email.trim() || undefined }));
    setEditing(false);
  };

  const confirmLogout = () =>
    Alert.alert('Log out?', 'You will need to verify your mobile number again to log in.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log out', style: 'destructive', onPress: () => dispatch(signOut()) },
    ]);

  const confirmReset = () =>
    Alert.alert('Reset demo data?', 'All sample orders, stores and riders go back to their original state.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: () => dispatch(resetDemoData()) },
    ]);

  return (
    <Screen bg={colors.bg} barColor={colors.primary} light>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* header */}
        <View style={styles.hero}>
          <Row>
            <Avatar name={user.name || 'AnniGo User'} size={64} color={colors.accentDark} />
            <View style={styles.heroBody}>
              <AppText variant="h2" color={colors.white} numberOfLines={1}>
                {user.name || 'AnniGo User'}
              </AppText>
              <AppText variant="caption" color="rgba(255,255,255,0.8)">
                +91 {user.phone}
              </AppText>
              {user.email ? (
                <AppText variant="small" color="rgba(255,255,255,0.7)" numberOfLines={1}>
                  {user.email}
                </AppText>
              ) : null}
            </View>
            <Pressable
              onPress={() => {
                setName(user.name);
                setEmail(user.email ?? '');
                setEditing(true);
              }}
              style={styles.editBtn}
              hitSlop={8}>
              <Icon name="pencil" size={18} color={colors.primaryDark} />
            </Pressable>
          </Row>
        </View>

        {/* stats */}
        <View style={styles.stats}>
          {[
            { label: 'Orders', value: String(stats.count), icon: 'shopping-outline' },
            { label: 'Spent', value: formatINR(stats.spent), icon: 'wallet-outline' },
            { label: 'Saved', value: formatINR(stats.saved), icon: 'piggy-bank-outline' },
          ].map(s => (
            <View key={s.label} style={styles.stat}>
              <Icon name={s.icon} size={20} color={colors.primary} />
              <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit style={styles.statValue}>
                {s.value}
              </AppText>
              <AppText variant="small" color={colors.muted}>
                {s.label}
              </AppText>
            </View>
          ))}
        </View>

        <Card padded={false} style={styles.section}>
          <MenuRow icon="map-marker-outline" title="Saved addresses" sub={`${user.addresses?.length ?? 0} saved`} onPress={() => nav.navigate('Addresses')} />
          <MenuRow icon="receipt-text-outline" title="Your orders" sub="Track, reorder & rate" onPress={() => nav.navigate('CustomerOrders')} />
          <MenuRow icon="ticket-percent-outline" title="Offers & coupons" sub="Coming soon" onPress={() => Alert.alert('Offers', 'Coupons will appear here once the backend is connected.')} />
          <MenuRow
            icon="headset"
            title="Help & support"
            sub="Chat or call us — 24×7"
            onPress={() => nav.navigate('Call', { orderId: 'support', peerRole: 'support', peerName: 'AnniGo Support' })}
            last
          />
        </Card>

        {/* demo autopilot */}
        <Card style={styles.section}>
          <Row>
            <View style={styles.menuIcon}>
              <Icon name="robot-outline" size={20} color={colors.purple} />
            </View>
            <View style={styles.flex}>
              <AppText variant="title">Demo autopilot</AppText>
              <AppText variant="small" color={colors.textSecondary}>
                Simulates vendor & rider for testing — your orders move through every step automatically.
              </AppText>
            </View>
            <Toggle value={autopilot} onChange={v => dispatch(setDemoAutopilot(v))} activeColor={colors.purple} />
          </Row>
        </Card>

        {/* about */}
        <Card style={styles.section}>
          <Image source={require('../../assets/images/logo_tagline_white.png')} style={styles.about} resizeMode="contain" fadeDuration={0} />
          <AppText variant="caption" color={colors.textSecondary} align="center">
            Food, groceries & fashion from stores near you. Version 1.0.0
          </AppText>
        </Card>

        <Card padded={false} style={styles.section}>
          <MenuRow icon="database-refresh-outline" title="Reset demo data" sub="Restore sample orders & stores" onPress={confirmReset} />
          <MenuRow icon="logout" title="Log out" danger onPress={confirmLogout} last />
        </Card>
      </ScrollView>

      <Sheet visible={editing} onClose={() => setEditing(false)} title="Edit profile">
        <Input label="Full name" icon="account-outline" value={name} onChangeText={setName} autoCapitalize="words" maxLength={40} />
        <Input
          label="Email (optional)"
          icon="email-outline"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <Input label="Mobile number" icon="phone-outline" value={`+91 ${user.phone ?? ''}`} editable={false} hint="Mobile number is verified and cannot be changed" />
        <Button title="Save changes" onPress={saveProfile} />
      </Sheet>
    </Screen>
  );
}

function MenuRow({ icon, title, sub, onPress, danger, last }: {
  icon: string; title: string; sub?: string; onPress: () => void; danger?: boolean; last?: boolean;
}) {
  return (
    <Pressable onPress={onPress} android_ripple={{ color: colors.primaryLight }} style={[styles.menu, !last && styles.menuBorder]}>
      <View style={[styles.menuIcon, danger && { backgroundColor: colors.dangerLight }]}>
        <Icon name={icon} size={20} color={danger ? colors.danger : colors.primary} />
      </View>
      <View style={styles.flex}>
        <AppText variant="title" color={danger ? colors.danger : colors.text}>
          {title}
        </AppText>
        {sub ? (
          <AppText variant="small" color={colors.muted}>
            {sub}
          </AppText>
        ) : null}
      </View>
      {!danger ? <Icon name="chevron-right" size={22} color={colors.muted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingBottom: 30 },
  hero: {
    backgroundColor: colors.primary, paddingHorizontal: layout.hPad, paddingTop: 16, paddingBottom: 52,
    borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl,
  },
  heroBody: { flex: 1, marginLeft: 14 },
  editBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  stats: {
    flexDirection: 'row', marginHorizontal: layout.hPad, marginTop: -34, backgroundColor: colors.white, borderRadius: radius.lg,
    paddingVertical: 14, elevation: 4,
  },
  stat: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  statValue: { marginTop: 4 },
  section: { marginHorizontal: layout.hPad, marginTop: 14 },
  menu: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14 },
  menuBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  menuIcon: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center',
    justifyContent: 'center', marginRight: 14,
  },
  about: { width: '70%', height: 90, alignSelf: 'center', marginBottom: 6 },
});
