import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { theme } from '@/theme';

export interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  rightElement?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function ScreenHeader({ title, subtitle, rightElement, style }: ScreenHeaderProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.textBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightElement ? <View style={styles.right}>{rightElement}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.lg,
  },
  textBlock: {
    flex: 1,
  },
  title: {
    fontFamily: theme.fonts.bold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -1,
    color: theme.colors.cream,
  },
  subtitle: {
    ...theme.typography.caption,
    marginTop: 2,
  },
  right: {
    marginLeft: theme.spacing.md,
  },
});
