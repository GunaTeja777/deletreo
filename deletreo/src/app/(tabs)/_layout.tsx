import { Ionicons } from '@expo/vector-icons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { theme } from '@/theme';

const CIRCLE_SIZE = 48;
const ROW_PADDING = 8;

const TAB_ICONS: Record<
  string,
  { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap; label: string }
> = {
  index: { active: 'home', inactive: 'home-outline', label: 'Home' },
  history: { active: 'bookmark', inactive: 'bookmark-outline', label: 'History' },
  profile: { active: 'person', inactive: 'person-outline', label: 'Profile' },
};

type CustomTabBarProps = Parameters<NonNullable<Parameters<typeof Tabs>[0]['tabBar']>>[0];

function GlassTabBar({ state, emitter, navigateToTab, insets }: CustomTabBarProps) {
  const [rowWidth, setRowWidth] = useState(0);
  const translateX = useSharedValue(0);
  const hasMeasured = useSharedValue(false);

  const bottomOffset = Math.max(insets.bottom, Platform.select({ ios: 16, default: 14 }));
  const useNativeGlass = isLiquidGlassAvailable();
  const tabCount = state.routes.length;
  const tabWidth = rowWidth > 0 ? rowWidth / tabCount : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;

    const targetX = ROW_PADDING + state.index * tabWidth + (tabWidth - CIRCLE_SIZE) / 2;

    if (!hasMeasured.value) {
      // Snap cleanly on initial render without an awkward entrance slide.
      translateX.value = targetX;
      hasMeasured.value = true;
    } else {
      translateX.value = withSpring(targetX, {
        damping: 20,
        stiffness: 220,
        mass: 0.7,
      });
    }
  }, [state.index, tabWidth, translateX, hasMeasured]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const innerContent = (
    <View
      style={styles.row}
      onLayout={(event) => {
        const inner = event.nativeEvent.layout.width - ROW_PADDING * 2;
        if (inner > 0 && inner !== rowWidth) {
          setRowWidth(inner);
        }
      }}>
      {rowWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.slidingCircle, indicatorStyle]}
        />
      ) : null}

      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const iconConfig = TAB_ICONS[route.name] ?? TAB_ICONS.index;

        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityLabel={iconConfig.label}
            accessibilityState={{ selected: isFocused }}
            onPress={onPress}
            style={styles.tabButton}>
            <Ionicons
              name={isFocused ? iconConfig.active : iconConfig.inactive}
              size={22}
              color={isFocused ? theme.colors.white : theme.colors.muted}
            />
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom: bottomOffset }]}>
      {useNativeGlass ? (
        <GlassView
          glassEffectStyle="regular"
          style={[styles.bar, styles.nativeGlassBar]}>
          {innerContent}
        </GlassView>
      ) : (
        <View style={[styles.bar, styles.fallbackGlassBar]}>
          {innerContent}
        </View>
      )}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 28,
    right: 28,
    alignItems: 'center',
  },
  bar: {
    width: '100%',
    height: 64,
    borderRadius: theme.radius.pill,
    overflow: 'hidden',
    ...theme.shadows.tabBar,
  },
  nativeGlassBar: {
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
  },
  fallbackGlassBar: {
    backgroundColor: theme.colors.glassFill,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
    ...Platform.select({
      web: {
        backdropFilter: 'blur(24px)',
      } as object,
      default: {},
    }),
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: ROW_PADDING,
  },
  slidingCircle: {
    position: 'absolute',
    left: 0,
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    backgroundColor: theme.colors.glassActivePill,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
