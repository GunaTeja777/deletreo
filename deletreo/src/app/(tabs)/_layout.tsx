import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';

import { theme } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.background },
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.dotWrap, focused && styles.dotWrapActive]}>
              <Ionicons
                name={focused ? 'sparkles' : 'sparkles-outline'}
                size={22}
                color={focused ? theme.colors.textOnLight : theme.colors.muted}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.dotWrap, focused && styles.dotWrapActive]}>
              <Ionicons
                name={focused ? 'bookmarks' : 'bookmarks-outline'}
                size={21}
                color={focused ? theme.colors.textOnLight : theme.colors.muted}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.dotWrap, focused && styles.dotWrapActive]}>
              <Ionicons
                name={focused ? 'options' : 'options-outline'}
                size={22}
                color={focused ? theme.colors.textOnLight : theme.colors.muted}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: theme.spacing.xl,
    right: theme.spacing.xl,
    bottom: Platform.select({ ios: theme.spacing.xl, android: theme.spacing.lg, default: theme.spacing.lg }),
    height: 64,
    paddingBottom: 0,
    borderTopWidth: 1,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.tabBar,
  },
  dotWrap: {
    width: 52,
    height: 44,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotWrapActive: {
    backgroundColor: theme.colors.lime,
  },
});
