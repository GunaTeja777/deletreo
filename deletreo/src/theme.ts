import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Core canvas & surfaces (ink dark + warm cream)
  background: '#0E0E10',
  surface: '#16161A',
  surfaceElevated: '#222228',
  cream: '#F6F4EE',
  white: '#FFFFFF',

  // Gen-Z accent pops (zero green/lime — cobalt, lavender, sky, peach)
  cobalt: '#4F6BFF',
  lavender: '#CFC3FF',
  sky: '#C7E2FF',
  peach: '#FFAD96',

  // Semantic aliases
  primary: '#4F6BFF',
  primaryDark: '#0E0E10',

  // Typography
  text: '#F6F4EE',
  muted: '#8E8E98',
  textOnLight: '#0E0E10',
  mutedOnLight: '#52525B',

  // Hairline borders
  border: '#26262E',
  borderStrong: '#383842',

  // Frosted glass tokens
  glassFill: 'rgba(28, 28, 34, 0.78)',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  glassHighlight: 'rgba(255, 255, 255, 0.28)',
  glassActivePill: 'rgba(255, 255, 255, 0.14)',

  // Chat orb & Instagram DM ring accents
  ringCyan: '#22D3EE',
  ringPink: '#EC4899',
  ringYellow: '#EAB308',
  ringPurple: '#A855F7',
  ringBlue: '#3B82F6',
  orbBg: '#09090B',
  onlineDot: '#22C55E',

  // Status
  error: '#FF5C5C',
  success: '#60A5FA',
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
      shadowOpacity: 0.3,
      shadowRadius: 14,
    },
    android: {
      elevation: 5,
      shadowColor: '#000000',
    },
    web: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.3,
      shadowRadius: 14,
    },
    default: {},
  }) ?? {},
  tabBar: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
    },
    android: {
      elevation: 8,
      shadowColor: '#000000',
    },
    web: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.25,
      shadowRadius: 12,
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
