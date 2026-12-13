import { StyleSheet, View } from 'react-native';

import { theme } from '@/theme';

const PIXEL_SMILE_GRID = [
  '.11..11.',
  '........',
  '1......1',
  '.1....1.',
  '..1111..',
];

export interface ChatOrbIconProps {
  focused?: boolean;
  size?: number;
}

export function ChatOrbIcon({ focused = false, size = 46 }: ChatOrbIconProps) {
  const dotSize = Math.max(2, Math.round(size * 0.068));
  const dotGap = Math.max(1, Math.round(size * 0.025));

  return (
    <View
      style={[
        styles.outerRing,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: focused ? 2.8 : 2,
          opacity: focused ? 1 : 0.88,
        },
      ]}>
      <View
        style={[
          styles.innerCircle,
          {
            borderRadius: size / 2,
          },
        ]}>
        <View style={{ gap: dotGap }}>
          {PIXEL_SMILE_GRID.map((row, rowIndex) => (
            <View key={rowIndex} style={[styles.pixelRow, { gap: dotGap }]}>
              {row.split('').map((cell, colIndex) => (
                <View
                  key={colIndex}
                  style={{
                    width: dotSize,
                    height: dotSize,
                    borderRadius: 1,
                    backgroundColor: cell === '1' ? theme.colors.white : undefined,
                  }}
                />
              ))}
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outerRing: {
    borderTopColor: theme.colors.ringCyan,
    borderRightColor: theme.colors.ringPurple,
    borderBottomColor: theme.colors.ringPink,
    borderLeftColor: theme.colors.ringYellow,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.orbBg,
  },
  innerCircle: {
    flex: 1,
    width: '100%',
    backgroundColor: theme.colors.orbBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pixelRow: {
    flexDirection: 'row',
  },
});
