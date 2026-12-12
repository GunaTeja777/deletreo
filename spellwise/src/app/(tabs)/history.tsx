import { StyleSheet, Text, View, useColorScheme } from 'react-native';

import { Colors, Fonts } from '@/constants/colors';

export default function HistoryScreen() {
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>History</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Your spelling history will appear here.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontFamily: Fonts.semiBold,
    fontSize: 24,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    textAlign: 'center',
  },
});
