import React, { memo } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, ms, radius } from '../theme';
import AppText from './AppText';
import Icon from './Icon';

type Variant = 'primary' | 'accent' | 'outline' | 'ghost' | 'danger' | 'light' | 'success';
type Size = 'sm' | 'md' | 'lg';

interface Props {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  icon?: string;
  iconRight?: string;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
}

const V: Record<Variant, { bg: string; fg: string; border?: string }> = {
  primary: { bg: colors.primary, fg: colors.white },
  accent: { bg: colors.accent, fg: colors.primaryDark },
  outline: { bg: 'transparent', fg: colors.primary, border: colors.primary },
  ghost: { bg: 'transparent', fg: colors.primary },
  danger: { bg: colors.danger, fg: colors.white },
  light: { bg: colors.primaryLight, fg: colors.primary },
  success: { bg: colors.success, fg: colors.white },
};
const H: Record<Size, number> = { sm: ms(36), md: ms(46), lg: ms(54) };

function Button({
  title, onPress, variant = 'primary', size = 'md', icon, iconRight, loading, disabled, style, full = true,
}: Props) {
  const v = V[variant];
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      android_ripple={{ color: 'rgba(255,255,255,0.18)', borderless: false }}
      style={({ pressed }) => [
        styles.base,
        {
          height: H[size],
          backgroundColor: v.bg,
          borderColor: v.border ?? 'transparent',
          borderWidth: v.border ? 1.5 : 0,
          paddingHorizontal: size === 'sm' ? 14 : 20,
          alignSelf: full ? 'stretch' : 'flex-start',
          opacity: isDisabled ? 0.5 : pressed ? 0.88 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.row}>
          {icon ? <Icon name={icon} size={size === 'sm' ? 16 : 20} color={v.fg} style={styles.iconL} /> : null}
          <AppText variant={size === 'sm' ? 'caption' : 'title'} weight="semibold" color={v.fg} numberOfLines={1}>
            {title}
          </AppText>
          {iconRight ? <Icon name={iconRight} size={size === 'sm' ? 16 : 20} color={v.fg} style={styles.iconR} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  iconL: { marginRight: 8 },
  iconR: { marginLeft: 8 },
});

export default memo(Button);
