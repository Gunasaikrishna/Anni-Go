import React, { memo } from 'react';
import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { colors, fonts, TextVariant, type } from '../theme';

interface Props extends TextProps {
  variant?: TextVariant;
  color?: string;
  weight?: keyof typeof fonts;
  align?: TextStyle['textAlign'];
  style?: StyleProp<TextStyle>;
  children?: React.ReactNode;
}

function AppText({ variant = 'body', color = colors.text, weight, align, style, ...rest }: Props) {
  return (
    <Text
      maxFontSizeMultiplier={1.3}
      {...rest}
      style={[
        type[variant],
        { color, includeFontPadding: false },
        weight ? { fontFamily: fonts[weight] } : null,
        align ? { textAlign: align } : null,
        style,
      ]}
    />
  );
}

export default memo(AppText);
