import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Core canvas & surfaces (ink dark + warm cream)
  background: '#0E0E10',
  surface: '#18181B',
  surfaceElevated: '#232329',
  cream: '#F6F4EE',
  white: '#FFFFFF',

  // Gen-Z accent pops (used intentionally, not everywhere)
  lime: '#D9FF00',
  lavender: '#CFC3FF',
  mint: '#B8F2E6',
  cobalt: '#4F6BFF',
  peach: '#FFAD96',

  // Semantic aliases
  primary: '#D9FF00',
  primaryDark: '#0E0E10',

  // Typography
  text: '#F6F4EE',
  muted: '#8E8E98',
  textOnLight: '#0E0E10',
  mutedOnLight: '#52525B',

  // Hairline borders
  border: '#2A2A32',
  borderStrong: '#3A3A44',

  // Status
  error: '#FF5C5C',
  success: '#34D399',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  display: 'Anton_400Regular',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  xl: 26,
  pill: 999,
} as const;

export const shadows = {
  soft: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.32,
      shadowRadius: 16,
    },
    android: {
      elevation: 6,
      shadowColor: '#000000',
    },
    web: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.32,
      shadowRadius: 16,
    },
    default: {},
  }) ?? {},
  tabBar: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.45,
      shadowRadius: 24,
    },
    android: {
      elevation: 14,
      shadowColor: '#000000',
    },
    web: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.45,
      shadowRadius: 24,
    },
    default: {},
  }) ?? {},
} as const;

export const typography: Record<
  'title' | 'heading' | 'subheading' | 'body' | 'label' | 'caption',
  TextStyle
> = {
  title: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 36,
    color: colors.text,
  },
  heading: {
    fontFamily: fonts.semiBold,
    fontSize: 21,
    lineHeight: 27,
    color: colors.text,
  },
  subheading: {
    fontFamily: fonts.semiBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text,
  },
  label: {
    fontFamily: fonts.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: colors.text,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.muted,
  },
};

export const theme = {
  colors,
  fonts,
  spacing,
  radius,
  shadows,
  typography,
} as const;

export type Theme = typeof theme;
