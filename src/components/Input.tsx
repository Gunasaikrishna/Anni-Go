import React, { forwardRef, memo, useState } from 'react';
import { Pressable, StyleProp, StyleSheet, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { colors, fonts, ms, radius } from '../theme';
import AppText from './AppText';
import Icon from './Icon';

interface Props extends TextInputProps {
  label?: string;
  icon?: string;
  prefix?: string;
  error?: string;
  hint?: string;
  containerStyle?: StyleProp<ViewStyle>;
  secureToggle?: boolean;
  right?: React.ReactNode;
}

const Input = forwardRef<React.ComponentRef<typeof TextInput>, Props>(
  ({ label, icon, prefix, error, hint, containerStyle, secureToggle, right, style, multiline, ...rest }, ref) => {
    const [focused, setFocused] = useState(false);
    const [hidden, setHidden] = useState(!!secureToggle);
    return (
      <View style={[styles.wrap, containerStyle]}>
        {label ? (
          <AppText variant="caption" weight="medium" color={colors.textSecondary} style={styles.label}>
            {label}
          </AppText>
        ) : null}
        <View
          style={[
            styles.field,
            multiline && styles.multi,
            { borderColor: error ? colors.danger : focused ? colors.primary : colors.border },
            focused && styles.focused,
          ]}>
          {icon ? <Icon name={icon} size={20} color={focused ? colors.primary : colors.muted} style={styles.icon} /> : null}
          {prefix ? (
            <AppText variant="title" color={colors.text} style={styles.prefix}>
              {prefix}
            </AppText>
          ) : null}
          <TextInput
            ref={ref}
            placeholderTextColor={colors.muted}
            selectionColor={colors.primary}
            cursorColor={colors.primary}
            secureTextEntry={hidden}
            multiline={multiline}
            {...rest}
            onFocus={e => {
              setFocused(true);
              rest.onFocus?.(e);
            }}
            onBlur={e => {
              setFocused(false);
              rest.onBlur?.(e);
            }}
            style={[styles.input, multiline && styles.inputMulti, style]}
          />
          {secureToggle ? (
            <Pressable onPress={() => setHidden(h => !h)} hitSlop={10}>
              <Icon name={hidden ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.muted} />
            </Pressable>
          ) : null}
          {right}
        </View>
        {error ? (
          <AppText variant="small" color={colors.danger} style={styles.msg}>
            {error}
          </AppText>
        ) : hint ? (
          <AppText variant="small" color={colors.muted} style={styles.msg}>
            {hint}
          </AppText>
        ) : null}
      </View>
    );
  },
);

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  label: { marginBottom: 6 },
  field: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1.5, borderRadius: radius.md,
    paddingHorizontal: 14, minHeight: ms(50), backgroundColor: colors.white,
  },
  focused: { backgroundColor: colors.primarySoft },
  multi: { alignItems: 'flex-start', paddingVertical: 10 },
  icon: { marginRight: 10 },
  prefix: { marginRight: 8, paddingRight: 8, borderRightWidth: 1, borderRightColor: colors.border },
  input: { flex: 1, fontFamily: fonts.medium, fontSize: ms(15), color: colors.text, paddingVertical: 10 },
  inputMulti: { minHeight: 80, textAlignVertical: 'top' },
  msg: { marginTop: 4, marginLeft: 2 },
});

export default memo(Input);
