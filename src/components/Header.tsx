import { useNavigation } from '@react-navigation/native';
import React, { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, layout, ms } from '../theme';
import AppText from './AppText';
import Icon from './Icon';

interface Props {
  title?: string;
  subtitle?: string;
  back?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  dark?: boolean; // green header
  transparent?: boolean;
}

function Header({ title, subtitle, back = true, onBack, right, dark, transparent }: Props) {
  const nav = useNavigation();
  const fg = dark ? colors.white : colors.text;
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: transparent ? 'transparent' : dark ? colors.primary : colors.white },
        !dark && !transparent && styles.border,
      ]}>
      {back ? (
        <Pressable
          hitSlop={12}
          onPress={onBack ?? (() => nav.canGoBack() && nav.goBack())}
          style={[styles.back, { backgroundColor: dark ? 'rgba(255,255,255,0.12)' : colors.bg }]}>
          <Icon name="arrow-left" size={22} color={fg} />
        </Pressable>
      ) : null}
      <View style={styles.titles}>
        {title ? (
          <AppText variant="h3" color={fg} numberOfLines={1}>
            {title}
          </AppText>
        ) : null}
        {subtitle ? (
          <AppText variant="caption" color={dark ? 'rgba(255,255,255,0.75)' : colors.textSecondary} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ? <View style={styles.right}>{right}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: layout.hPad, minHeight: ms(58), paddingVertical: 8 },
  border: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  back: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  titles: { flex: 1 },
  right: { flexDirection: 'row', alignItems: 'center', marginLeft: 8 },
});

export default memo(Header);
