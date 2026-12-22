import React, { memo } from 'react';
import { StyleProp, Text, TextStyle } from 'react-native';
import glyphMap from '../assets/fonts/MaterialDesignIcons.json';
import { colors } from '../theme';

/**
 * Material Design Icons rendered from a bundled font
 * (android/app/src/main/assets/fonts/MaterialDesignIcons.ttf) — no native module,
 * no network, renders on the first frame. Browse names at https://pictogrammers.com/library/mdi/
 */
const GLYPHS = glyphMap as Record<string, number>;

export type IconName = string;

interface Props {
  name: IconName;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
}

function Icon({ name, size = 22, color = colors.text, style }: Props) {
  const code = GLYPHS[name] ?? GLYPHS['help-circle-outline'];
  return (
    <Text
      allowFontScaling={false}
      selectable={false}
      style={[
        { fontFamily: 'MaterialDesignIcons', fontSize: size, color, lineHeight: size, includeFontPadding: false },
        style,
      ]}>
      {String.fromCodePoint(code)}
    </Text>
  );
}

export default memo(Icon);
