import { Dimensions, PixelRatio, Platform } from 'react-native';

/** Brand palette taken from the AnniGo logo files. */
export const colors = {
  primary: '#0D4F3C',
  primaryDark: '#083A2C',
  primaryMid: '#1F6B55',
  primaryLight: '#E6F0EC',
  primarySoft: '#F1F7F4',
  accent: '#FFB020',
  accentDark: '#E69A00',
  accentLight: '#FFF4DC',

  bg: '#F5F7F6',
  card: '#FFFFFF',
  text: '#0F1A17',
  textSecondary: '#55645F',
  muted: '#94A39E',
  border: '#E4EBE8',
  divider: '#EEF2F0',
  overlay: 'rgba(8,26,20,0.55)',
  white: '#FFFFFF',
  black: '#000000',

  success: '#16A34A',
  successLight: '#E8F7EE',
  danger: '#E5484D',
  dangerLight: '#FDECEC',
  info: '#2563EB',
  infoLight: '#EAF1FE',
  warning: '#F59E0B',
  warningLight: '#FEF5E6',
  purple: '#7C3AED',
  purpleLight: '#F1EBFE',
  veg: '#16A34A',
  nonVeg: '#C2410C',
};

export const fonts = {
  regular: 'Poppins-Regular',
  medium: 'Poppins-Medium',
  semibold: 'Poppins-SemiBold',
  bold: 'Poppins-Bold',
};

const { width: SCREEN_W } = Dimensions.get('window');
const BASE_W = 375;

/**
 * Moderate scale: grows sizes with screen width but only by `factor`, and is
 * clamped so tablets / foldables don't get comically large UI.
 */
export const ms = (size: number, factor = 0.45) => {
  const ratio = Math.min(Math.max(SCREEN_W / BASE_W, 0.85), 1.35);
  const scaled = size + (size * ratio - size) * factor;
  return Math.round(PixelRatio.roundToNearestPixel(scaled));
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
};

export const shadow = (elevation = 3) =>
  Platform.select({
    android: { elevation },
    default: {
      shadowColor: '#0D4F3C',
      shadowOpacity: 0.08 + elevation * 0.01,
      shadowRadius: elevation * 2,
      shadowOffset: { width: 0, height: elevation / 2 },
    },
  }) as object;

export const type = {
  h1: { fontFamily: fonts.bold, fontSize: ms(26), lineHeight: ms(34) },
  h2: { fontFamily: fonts.bold, fontSize: ms(21), lineHeight: ms(28) },
  h3: { fontFamily: fonts.semibold, fontSize: ms(17), lineHeight: ms(24) },
  title: { fontFamily: fonts.semibold, fontSize: ms(15), lineHeight: ms(21) },
  body: { fontFamily: fonts.regular, fontSize: ms(14), lineHeight: ms(20) },
  caption: { fontFamily: fonts.regular, fontSize: ms(12), lineHeight: ms(17) },
  small: { fontFamily: fonts.medium, fontSize: ms(10.5), lineHeight: ms(14) },
};

export type TextVariant = keyof typeof type;

export const layout = {
  screenW: SCREEN_W,
  isTablet: SCREEN_W >= 600,
  isSmall: SCREEN_W < 350,
  hPad: SCREEN_W >= 600 ? 24 : 16,
};
