import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { theme } from '@/theme';

export interface SyllableChipsProps {
  syllables: string[];
  activeIndex?: number;
  onPressChip?: (syllable: string, index: number) => void;
  showDots?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function SyllableChips({
  syllables,
  activeIndex,
  onPressChip,
  showDots = false,
  style,
}: SyllableChipsProps) {
  return (
    <View style={[styles.row, style]}>
      {syllables.map((syllable, index) => {
        const isActive = index === activeIndex;
        const isInteractive = typeof onPressChip === 'function';

        const chipContent = isInteractive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Syllable ${syllable}`}
            accessibilityState={{ selected: isActive }}
            onPress={() => onPressChip(syllable, index)}
            style={[styles.chip, isActive && styles.activeChip]}>
            <Text style={[styles.chipText, isActive && styles.activeChipText]}>
              {syllable}
            </Text>
          </Pressable>
        ) : (
          <View style={[styles.chip, isActive && styles.activeChip]}>
            <Text style={[styles.chipText, isActive && styles.activeChipText]}>
              {syllable}
            </Text>
          </View>
        );

        return (
          <Fragment key={`${syllable}-${index}`}>
            <Animated.View
              entering={FadeInDown.delay(index * 60).duration(260).springify()}>
              {chipContent}
            </Animated.View>
            {showDots && index < syllables.length - 1 ? (
              <Text style={styles.dot} accessible={false}>
                ·
              </Text>
            ) : null}
          </Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  activeChip: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    color: theme.colors.primaryDark,
  },
  activeChipText: {
    color: theme.colors.surface,
  },
  dot: {
    fontFamily: theme.fonts.bold,
    fontSize: 18,
    lineHeight: 20,
    color: theme.colors.muted,
  },
});
