import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { theme } from '@/theme';

export interface CardProps {
  children: ReactNode;
  variant?: 'dark' | 'cream' | 'lavender' | 'sky' | 'peach';
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}

export function Card({ children, variant = 'dark', style, padded = true }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        variant === 'dark' && styles.dark,
        variant === 'cream' && styles.cream,
        variant === 'lavender' && styles.lavender,
        variant === 'sky' && styles.sky,
        variant === 'peach' && styles.peach,
        padded && styles.padded,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: theme.radius.lg,
  },
  dark: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  cream: {
    backgroundColor: theme.colors.cream,
  },
  lavender: {
    backgroundColor: theme.colors.lavender,
  },
  sky: {
    backgroundColor: theme.colors.sky,
  },
  peach: {
    backgroundColor: theme.colors.peach,
  },
  padded: {
    padding: theme.spacing.lg,
  },
});
