import { Ionicons } from '@expo/vector-icons';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Tabs } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { theme } from '@/theme';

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
  const bottomOffset = Math.max(insets.bottom, Platform.select({ ios: 16, default: 14 }));
  const useNativeGlass = isLiquidGlassAvailable();

  const innerContent = (
    <View style={styles.row}>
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
            <View style={[styles.activeBubble, isFocused && styles.activeBubbleOn]}>
              <Ionicons
                name={isFocused ? iconConfig.active : iconConfig.inactive}
                size={23}
                color={isFocused ? theme.colors.white : theme.colors.muted}
              />
            </View>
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
    justifyContent: 'space-around',
    paddingHorizontal: 8,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBubble: {
    width: 62,
    height: 46,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBubbleOn: {
    backgroundColor: theme.colors.glassActivePill,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
  },
});
