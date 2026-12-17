import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  // Core canvas & surfaces (matched to the parchment + espresso + quill logo)
  background: '#F9EBDC',
  surface: '#FFFFFF',
  surfaceElevated: '#F1DFCC',
  cream: '#FFF9F2',
  white: '#FFFFFF',

  // Logo ink & quill brown accents
  ink: '#1A1410',
  quill: '#9B7A62',
  quillDark: '#6E5340',
  quillSoft: '#EAD5C0',
  sand: '#EFE0CF',

  // Semantic aliases
  primary: '#1A1410',
  primaryDark: '#1A1410',

  // Typography
  text: '#1A1410',
  muted: '#7A6758',
  textOnLight: '#1A1410',
  mutedOnLight: '#7A6758',
  textOnDark: '#FFF9F2',

  // Borders
  border: '#E6D3BF',
  borderStrong: '#D7BEA5',

  // Warm frosted glass tokens
  glassFill: 'rgba(255, 250, 244, 0.82)',
  glassBorder: 'rgba(155, 122, 98, 0.22)',
  glassHighlight: 'rgba(255, 255, 255, 0.9)',
  glassActivePill: 'rgba(155, 122, 98, 0.16)',

  // Chat orb & status accents
  ringCyan: '#9B7A62',
  ringPink: '#6E5340',
  ringYellow: '#C5A287',
  ringPurple: '#1A1410',
  ringBlue: '#8C6B53',
  orbBg: '#1A1410',
  onlineDot: '#2E7D5B',

  // Status
  error: '#C2413B',
  success: '#2E7D5B',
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
      shadowColor: '#6E5340',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 3,
      shadowColor: '#6E5340',
    },
    web: {
      shadowColor: '#6E5340',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    default: {},
  }) ?? {},
  tabBar: Platform.select<ViewStyle>({
    ios: {
      shadowColor: '#6E5340',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 20,
    },
    android: {
      elevation: 8,
      shadowColor: '#6E5340',
    },
    web: {
      shadowColor: '#6E5340',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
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
