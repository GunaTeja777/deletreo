import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  primary: '#2563EB',
  primaryDark: '#1E40AF',
  background: '#F5F9FF',
  surface: '#FFFFFF',
  text: '#0F172A',
  muted: '#64748B',
  border: '#DBEAFE',
  error: '#DC2626',
  success: '#16A34A',
} as const;

export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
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
  md: 12,
  lg: 20,
} as const;

export const shadows = {
  soft: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    android: {
      elevation: 4,
      shadowColor: colors.primary,
    },
    web: {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.08,
      shadowRadius: 16,
    },
    default: {},
  }) ?? {},
  tabBar: Platform.select<ViewStyle>({
    ios: {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 18,
    },
    android: {
      elevation: 10,
      shadowColor: colors.primary,
    },
    web: {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.08,
      shadowRadius: 18,
    },
    default: {},
  }) ?? {},
} as const;

export const typography: Record<'title' | 'heading' | 'subheading' | 'body' | 'label' | 'caption', TextStyle> = {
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
