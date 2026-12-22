import React from 'react';
import { StatusBar, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

interface Props {
  children: React.ReactNode;
  bg?: string;
  /** status bar background (Android draws edge-to-edge; we paint the top inset) */
  barColor?: string;
  light?: boolean; // light status-bar content (for dark headers)
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}

/** Base screen: safe-area aware, consistent background, correct status-bar icons. */
export default function Screen({
  children, bg = colors.bg, barColor, light = false, edges = ['top'], style,
}: Props) {
  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: barColor ?? bg }]}>
      <StatusBar barStyle={light ? 'light-content' : 'dark-content'} />
      <View style={[styles.root, { backgroundColor: bg }, style]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
