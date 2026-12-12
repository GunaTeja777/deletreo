import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { theme } from '@/theme';

export interface SyllableChipsProps {
  syllables: string[];
  activeIndex?: number;
  onPressChip?: (syllable: string, index: number) => void;
  style?: StyleProp<ViewStyle>;
}

export function SyllableChips({
  syllables,
  activeIndex,
  onPressChip,
  style,
}: SyllableChipsProps) {
  return (
    <View style={[styles.row, style]}>
      {syllables.map((syllable, index) => {
        const isActive = index === activeIndex;
        const isInteractive = typeof onPressChip === 'function';

        if (isInteractive) {
          return (
            <Pressable
              key={`${syllable}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Syllable ${syllable}`}
              accessibilityState={{ selected: isActive }}
              onPress={() => onPressChip(syllable, index)}
              style={[styles.chip, isActive && styles.activeChip]}>
              <Text style={[styles.chipText, isActive && styles.activeChipText]}>
                {syllable}
              </Text>
            </Pressable>
          );
        }

        return (
          <View
            key={`${syllable}-${index}`}
            style={[styles.chip, isActive && styles.activeChip]}>
            <Text style={[styles.chipText, isActive && styles.activeChipText]}>
              {syllable}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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
});
