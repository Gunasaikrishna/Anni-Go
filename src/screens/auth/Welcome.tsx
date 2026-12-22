import { useNavigation } from '@react-navigation/native';
import React from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, Icon, Row } from '../../components';
import { colors, layout, radius } from '../../theme';

/** AnniGo (customer app) - first screen. Vendors and delivery partners use the AnniGo Partner app. */
export default function Welcome() {
  const nav = useNavigation<any>();
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <ScrollView bounces={false} contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 24 }]}>
          <Image source={require('../../assets/images/logo_tagline_green.png')} style={styles.logo} resizeMode="contain" fadeDuration={0} />
          <Row style={styles.cats}>
            {[
              ['🍔', 'Food'],
              ['🥦', 'Grocery'],
              ['👗', 'Fashion'],
            ].map(([e, l]) => (
              <View key={l} style={styles.cat}>
                <AppText style={styles.catEmoji}>{e}</AppText>
                <AppText variant="small" weight="semibold" color={colors.white}>
                  {l}
                </AppText>
              </View>
            ))}
          </Row>
        </View>

        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <AppText variant="h2">Hungry? Need groceries?</AppText>
          <AppText color={colors.textSecondary} style={styles.sub}>
            Order from stores near you and track every step live.
          </AppText>
          <Button title="Continue with mobile number" icon="cellphone" size="lg" onPress={() => nav.navigate('CustomerLogin')} />

          <View style={styles.perks}>
            {[
              ['map-marker-radius-outline', 'Stores near you, delivered fast'],
              ['map-search-outline', 'Live order tracking'],
              ['cash-multiple', 'Pay online or cash on delivery'],
            ].map(([icon, label]) => (
              <Row key={label} style={styles.perk}>
                <Icon name={icon} size={18} color={colors.primary} />
                <AppText variant="caption" color={colors.textSecondary} style={styles.perkText}>
                  {label}
                </AppText>
              </Row>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary },
  scroll: { flexGrow: 1 },
  hero: { alignItems: 'center', paddingBottom: 36, paddingHorizontal: 24 },
  logo: { width: Math.min(layout.screenW * 0.78, 360), height: Math.min(layout.screenW * 0.78, 360) * 0.546 },
  cats: { marginTop: 8 },
  cat: {
    alignItems: 'center', marginHorizontal: 8, paddingVertical: 10, paddingHorizontal: 16,
    backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: radius.lg,
  },
  catEmoji: { fontSize: 26, lineHeight: 34 },
  sheet: {
    flex: 1, backgroundColor: colors.white, borderTopLeftRadius: 32, borderTopRightRadius: 32,
    paddingHorizontal: layout.hPad + 4, paddingTop: 28, maxWidth: 720, width: '100%', alignSelf: 'center',
  },
  sub: { marginTop: 4, marginBottom: 20 },
  perks: { marginTop: 26 },
  perk: { marginBottom: 12 },
  perkText: { marginLeft: 10, flex: 1 },
});
