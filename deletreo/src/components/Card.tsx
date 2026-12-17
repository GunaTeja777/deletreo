import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { theme } from '@/theme';

export interface CardProps {
  children: ReactNode;
  variant?: 'surface' | 'sand' | 'quillSoft' | 'ink';
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}

export function Card({ children, variant = 'surface', style, padded = true }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        variant === 'surface' && styles.surface,
        variant === 'sand' && styles.sand,
        variant === 'quillSoft' && styles.quillSoft,
        variant === 'ink' && styles.ink,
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
  surface: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  sand: {
    backgroundColor: theme.colors.sand,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  quillSoft: {
    backgroundColor: theme.colors.quillSoft,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  ink: {
    backgroundColor: theme.colors.ink,
  },
  padded: {
    padding: theme.spacing.lg,
  },
});
