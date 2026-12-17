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

        const chipStyles = [styles.chip, isActive && styles.activeChip];
        const textStyles = [styles.chipText, isActive && styles.activeChipText];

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
    paddingVertical: 7,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  activeChip: {
    backgroundColor: theme.colors.quill,
    borderColor: theme.colors.quill,
  },
  chipText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
    color: theme.colors.ink,
  },
  activeChipText: {
    color: theme.colors.cream,
  },
  dot: {
    fontFamily: theme.fonts.bold,
    fontSize: 16,
    lineHeight: 20,
    color: theme.colors.quill,
  },
});
