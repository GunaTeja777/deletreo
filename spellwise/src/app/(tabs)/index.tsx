import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, ScreenHeader, SyllableChips } from '@/components';
import { theme } from '@/theme';

const SAMPLE_SYLLABLES = ['Spell', 'Wise'];

export default function HomeScreen() {
  const [activeIndex, setActiveIndex] = useState<number>(0);

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <ScreenHeader
          title="SpellWise"
          subtitle="Clear, syllable-by-syllable spelling practice."
        />

        <Card style={styles.heroCard}>
          <Text style={styles.cardEyebrow}>Featured Word</Text>
          <Text style={styles.word}>SpellWise</Text>
          <SyllableChips
            syllables={SAMPLE_SYLLABLES}
            activeIndex={activeIndex}
            onPressChip={(_, index) => setActiveIndex(index)}
            style={styles.chips}
          />
          <View style={styles.actions}>
            <Button
              title="Practice"
              fullWidth
              leftIcon={
                <Ionicons name="volume-high-outline" size={18} color={theme.colors.surface} />
              }
              onPress={() => setActiveIndex((prev) => (prev + 1) % SAMPLE_SYLLABLES.length)}
            />
            <Button
              title="Reset"
              variant="ghost"
              fullWidth
              onPress={() => setActiveIndex(0)}
            />
          </View>
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  heroCard: {
    padding: theme.spacing.xl,
  },
  cardEyebrow: {
    ...theme.typography.caption,
    fontFamily: theme.fonts.semiBold,
    color: theme.colors.primary,
    marginBottom: theme.spacing.xs,
  },
  word: {
    ...theme.typography.title,
    marginBottom: theme.spacing.lg,
  },
  chips: {
    marginBottom: theme.spacing.xl,
  },
  actions: {
    gap: theme.spacing.md,
  },
});
