import React, { useEffect, useRef } from 'react';
import { Animated, Image, StatusBar, StyleSheet, View } from 'react-native';
import { AppText } from '../components';
import { colors, radius } from '../theme';

/**
 * Same brand-green as the native windowBackground, so cold start goes
 * native window -> this splash -> app without any white flash.
 */
export default function Splash({ partner }: { partner?: boolean }) {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, useNativeDriver: true }),
    ]).start();
  }, [fade, scale]);
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" />
      <Animated.View style={{ opacity: fade, transform: [{ scale }] }}>
        <Image source={require('../assets/images/logo_tagline_green.png')} style={styles.logo} resizeMode="contain" fadeDuration={0} />
        {partner ? (
          <View style={styles.badge}>
            <AppText variant="small" weight="bold" color={colors.primaryDark} style={styles.badgeText}>
              PARTNER APP
            </AppText>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 260, height: 142 },
  badge: {
    alignSelf: 'center', backgroundColor: colors.accent, paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: radius.pill, marginTop: 6,
  },
  badgeText: { letterSpacing: 1 },
});
