import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { theme } from '@/theme';

export interface CardProps {
  children: ReactNode;
  variant?: 'dark' | 'lime' | 'white';
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}

export function Card({ children, variant = 'dark', style, padded = true }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        variant === 'dark' && styles.dark,
        variant === 'lime' && styles.lime,
        variant === 'white' && styles.white,
        padded && styles.padded,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.xl,
  },
  dark: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  lime: {
    backgroundColor: theme.colors.lime,
  },
  white: {
    backgroundColor: theme.colors.white,
  },
  padded: {
    padding: theme.spacing.lg,
  },
});
