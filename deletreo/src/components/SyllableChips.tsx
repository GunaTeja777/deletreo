import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { theme } from '@/theme';

export interface SyllableChipsProps {
  syllables: string[];
  activeIndex?: number;
  onPressChip?: (syllable: string, index: number) => void;
  showDots?: boolean;
  tone?: 'dark' | 'light';
  style?: StyleProp<ViewStyle>;
}

export function SyllableChips({
  syllables,
  activeIndex,
  onPressChip,
  showDots = false,
  tone = 'dark',
  style,
}: SyllableChipsProps) {
  const isLight = tone === 'light';

  return (
    <View style={[styles.row, style]}>
      {syllables.map((syllable, index) => {
        const isActive = index === activeIndex;
        const isInteractive = typeof onPressChip === 'function';

        const chipStyles = [
          styles.chip,
          isLight ? styles.chipLight : styles.chipDark,
          isActive && styles.activeChip,
        ];

        const textStyles = [
          styles.chipText,
          isLight ? styles.chipTextLight : styles.chipTextDark,
          isActive && styles.activeChipText,
        ];

        const chipContent = isInteractive ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Syllable ${syllable}`}
            accessibilityState={{ selected: isActive }}
            onPress={() => onPressChip(syllable, index)}
            style={chipStyles}>
            <Text style={textStyles}>{syllable}</Text>
          </Pressable>
        ) : (
          <View style={chipStyles}>
            <Text style={textStyles}>{syllable}</Text>
          </View>
        );

        return (
          <Fragment key={`${syllable}-${index}`}>
            <Animated.View
              entering={FadeInDown.delay(index * 45).duration(220).springify()}>
              {chipContent}
            </Animated.View>
            {showDots && index < syllables.length - 1 ? (
              <Text style={[styles.dot, isLight ? styles.dotLight : styles.dotDark]} accessible={false}>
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
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
  },
  chipDark: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  chipLight: {
    backgroundColor: theme.colors.white,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  activeChip: {
    backgroundColor: theme.colors.lime,
    borderColor: theme.colors.lime,
  },
  chipText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  chipTextDark: {
    color: theme.colors.cream,
  },
  chipTextLight: {
    color: theme.colors.textOnLight,
  },
  activeChipText: {
    color: theme.colors.textOnLight,
  },
  dot: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 20,
  },
  dotDark: {
    color: theme.colors.muted,
  },
  dotLight: {
    color: theme.colors.mutedOnLight,
  },
});
