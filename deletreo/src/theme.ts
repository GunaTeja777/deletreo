import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Core surfaces (dark charcoal + electric lime + crisp white)
  background: '#141517',
  surface: '#1F2124',
  surfaceElevated: '#272A2F',
  lime: '#D4FF00',
  limeMuted: '#C2EB00',
  white: '#FFFFFF',

  // Primary semantic alias (electric lime accent)
  primary: '#D4FF00',
  primaryDark: '#141517',

  // Text colors
  text: '#FFFFFF',
  muted: '#9CA3AF',
  textOnLight: '#141517',
  mutedOnLight: '#4B5563',

  // Borders
  border: '#2E3136',
  borderLight: 'rgba(20, 21, 23, 0.12)',

  // Status
  error: '#EF4444',
  success: '#16A34A',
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
  sm: 12,
  md: 16,
  lg: 24,
  xl: 28,
  pill: 999,
} as const;

export const shadows = {
  soft: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 18,
    },
    android: {
      elevation: 6,
      shadowColor: '#000000',
    },
    web: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.28,
      shadowRadius: 18,
    },
    default: {},
  }) ?? {},
  tabBar: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.35,
      shadowRadius: 20,
    },
    android: {
      elevation: 12,
      shadowColor: '#000000',
    },
    web: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.35,
      shadowRadius: 20,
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
    fontSize: 28,
    lineHeight: 34,
    color: colors.text,
  },
  heading: {
    fontFamily: fonts.semiBold,
    fontSize: 22,
    lineHeight: 28,
    color: colors.text,
  },
  subheading: {
    fontFamily: fonts.medium,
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
    fontSize: 15,
    lineHeight: 20,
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
