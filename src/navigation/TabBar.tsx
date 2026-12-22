import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon } from '../components';
import { colors, ms, shadow } from '../theme';

export type TabIcons = Record<string, { icon: string; iconActive: string; label: string; badge?: number }>;

/**
 * Custom bottom bar: consistent height on every device, safe-area aware, no layout jumps.
 * Stable component type: badge changes only re-render it, never remount it.
 */
export function TabBar({ state, navigation, icons }: BottomTabBarProps & { icons: TabIcons }) {
    const insets = useSafeAreaInsets();
    return (
      <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const meta = icons[route.name];
          const onPress = () => {
            const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !e.defaultPrevented) navigation.navigate(route.name);
          };
          return (
            <Pressable key={route.key} onPress={onPress} style={styles.item} android_ripple={{ color: colors.primaryLight, borderless: true }}>
              <View style={[styles.pill, focused && styles.pillActive]}>
                <Icon name={focused ? meta.iconActive : meta.icon} size={22} color={focused ? colors.primary : colors.muted} />
                {meta.badge ? (
                  <View style={styles.badge}>
                    <AppText variant="small" weight="bold" color={colors.primaryDark} style={styles.badgeText}>
                      {meta.badge > 9 ? '9+' : meta.badge}
                    </AppText>
                  </View>
                ) : null}
              </View>
              <AppText variant="small" weight={focused ? 'semibold' : 'medium'} color={focused ? colors.primary : colors.muted}>
                {meta.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', backgroundColor: colors.white, paddingTop: 8,
    borderTopLeftRadius: 20, borderTopRightRadius: 20, ...shadow(12),
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  pill: { width: ms(56), height: ms(30), borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  pillActive: { backgroundColor: colors.primaryLight },
  badge: {
    position: 'absolute', top: -2, right: 8, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4,
    backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white,
  },
  badgeText: { fontSize: 9, lineHeight: 11 },
});
