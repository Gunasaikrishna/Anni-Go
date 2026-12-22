import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../theme';
import { RootParams } from './types';

/** Navigation pieces shared by both apps (AnniGo + AnniGo Partner). */
export const Stack = createNativeStackNavigator<RootParams>();
export const Tab = createBottomTabNavigator();

export const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, primary: colors.primary, card: colors.white },
};

export const stackOpts = {
  headerShown: false,
  animation: 'slide_from_right' as const,
  contentStyle: { backgroundColor: colors.bg },
};

export const tabOpts = { headerShown: false, lazy: true, freezeOnBlur: true };
