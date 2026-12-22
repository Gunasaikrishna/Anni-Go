import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, EmojiTile, Icon, Row } from '../../components';
import { colors, layout, ms, radius, shadow } from '../../theme';

/** AnniGo Partner app - first screen for store partners (vendors) and delivery partners (riders). */
const PARTNERS = [
  {
    role: 'vendor' as const, title: 'Store partner', sub: 'Restaurants, grocery & fashion stores',
    emoji: '🏪', bg: colors.accentLight, register: 'VendorRegister', registerLabel: 'Register store',
    points: ['Get orders from customers nearby', 'Delivery partner picks up when packed', 'Weekly payouts to your bank'],
  },
  {
    role: 'rider' as const, title: 'Delivery partner', sub: 'Deliver with AnniGo and earn',
    emoji: '🛵', bg: colors.primaryLight, register: 'RiderRegister', registerLabel: 'Join as rider',
    points: ['Go online and get delivery requests', 'Earn on every delivery + incentives', 'Wallet with weekly payouts'],
  },
];

export default function PartnerWelcome() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView bounces={false} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
          <Image source={require('../../assets/images/logo_tagline_green.png')} style={styles.logo} resizeMode="contain" fadeDuration={0} />
          <View style={styles.badge}>
            <Icon name="handshake-outline" size={16} color={colors.primaryDark} />
            <AppText variant="small" weight="bold" color={colors.primaryDark} style={styles.badgeText}>
              PARTNER APP
            </AppText>
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <AppText variant="h2">Grow with AnniGo</AppText>
          <AppText color={colors.textSecondary} style={styles.sub}>
            Log in or join as a store partner or a delivery partner.
          </AppText>

          {PARTNERS.map(p => (
            <View key={p.role} style={styles.card}>
              <Row>
                <EmojiTile emoji={p.emoji} size={ms(50)} bg={p.bg} />
                <View style={styles.flex}>
                  <AppText variant="title">{p.title}</AppText>
                  <AppText variant="caption" color={colors.textSecondary} numberOfLines={1}>
                    {p.sub}
                  </AppText>
                </View>
              </Row>
              <View style={styles.points}>
                {p.points.map(t => (
                  <Row key={t} style={styles.point}>
                    <Icon name="check-circle" size={16} color={colors.success} />
                    <AppText variant="caption" color={colors.textSecondary} style={styles.pointText}>
                      {t}
                    </AppText>
                  </Row>
                ))}
              </View>
              <Row style={styles.actions}>
                <Button
                  title="Login"
                  icon="login"
                  style={styles.action}
                  full={false}
                  onPress={() => nav.navigate('PartnerLogin', { role: p.role })}
                />
                <View style={styles.gap} />
                <Button
                  title={p.registerLabel}
                  variant="outline"
                  style={styles.action}
                  full={false}
                  onPress={() => nav.navigate(p.register)}
                />
              </Row>
            </View>
          ))}

          <Pressable onPress={() => nav.navigate('PartnerLogin', { role: 'admin' })} style={styles.admin} hitSlop={6}>
            <Icon name="shield-account-outline" size={16} color={colors.muted} />
            <AppText variant="small" color={colors.muted} style={styles.adminText}>
              Admin login
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1 },
  flex: { flex: 1, marginLeft: 12 },
  hero: { alignItems: 'center', paddingBottom: 32, paddingHorizontal: 24 },
  logo: { width: Math.min(layout.screenW * 0.7, 320), height: Math.min(layout.screenW * 0.7, 320) * 0.546 },
  badge: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: colors.accent,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, marginTop: 4,
  },
  badgeText: { marginLeft: 6, letterSpacing: 1 },
  sheet: {
    flex: 1, backgroundColor: colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: layout.hPad + 4, paddingTop: 28, maxWidth: 720, width: '100%', alignSelf: 'center',
  },
  sub: { marginTop: 4, marginBottom: 18 },
  card: {
    padding: 16, borderRadius: radius.lg, backgroundColor: colors.white,
    borderWidth: 1, borderColor: colors.border, marginBottom: 14, ...shadow(1),
  },
  points: { marginTop: 12 },
  point: { marginBottom: 6 },
  pointText: { marginLeft: 8, flex: 1 },
  actions: { marginTop: 8 },
  action: { flex: 1 },
  gap: { width: 10 },
  admin: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', marginTop: 14 },
  adminText: { marginLeft: 4 },
});
