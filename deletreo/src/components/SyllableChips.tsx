import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { theme } from '@/theme';

export interface SyllableChipsProps {
  syllables: string[];
  activeIndex?: number;
  onPressChip?: (syllable: string, index: number) => void;
  showDots?: boolean;
  tone?: 'dark' | 'onLime';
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
  const isOnLime = tone === 'onLime';

  return (
    <View style={[styles.row, style]}>
      {syllables.map((syllable, index) => {
        const isActive = index === activeIndex;
        const isInteractive = typeof onPressChip === 'function';

        const chipStyles = [
          styles.chip,
          isOnLime ? styles.chipOnLime : styles.chipDark,
          isActive && (isOnLime ? styles.activeChipOnLime : styles.activeChipDark),
        ];

        const textStyles = [
          styles.chipText,
          isOnLime ? styles.chipTextOnLime : styles.chipTextDark,
          isActive && (isOnLime ? styles.activeChipTextOnLime : styles.activeChipTextDark),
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
              entering={FadeInDown.delay(index * 55).duration(240).springify()}>
              {chipContent}
            </Animated.View>
            {showDots && index < syllables.length - 1 ? (
              <Text
                style={[styles.dot, isOnLime ? styles.dotOnLime : styles.dotDark]}
                accessible={false}>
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
    borderRadius: theme.radius.pill,
  },
  chipDark: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  chipOnLime: {
    backgroundColor: theme.colors.white,
  },
  activeChipDark: {
    backgroundColor: theme.colors.lime,
    borderColor: theme.colors.lime,
  },
  activeChipOnLime: {
    backgroundColor: theme.colors.background,
  },
  chipText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
  },
  chipTextDark: {
    color: theme.colors.text,
  },
  chipTextOnLime: {
    color: theme.colors.textOnLight,
  },
  activeChipTextDark: {
    color: theme.colors.textOnLight,
  },
  activeChipTextOnLime: {
    color: theme.colors.lime,
  },
  dot: {
    fontFamily: theme.fonts.bold,
    fontSize: 18,
    lineHeight: 20,
  },
  dotDark: {
    color: theme.colors.muted,
  },
  dotOnLime: {
    color: theme.colors.textOnLight,
  },
});
