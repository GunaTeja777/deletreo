import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeInDown,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, ScreenHeader, SyllableChips } from '@/components';
import { checkWord, type WordCheckResult } from '@/services/gemini';
import { addHistoryItem } from '@/services/history';
import { theme } from '@/theme';

function LoadingSkeleton() {
  const opacity = useSharedValue(0.45);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 650 }),
        withTiming(0.45, { duration: 650 }),
      ),
      -1,
      false,
    );
  }, [opacity]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Card style={styles.resultCard}>
      <Animated.View style={[styles.skeletonBlock, styles.skeletonWord, pulseStyle]} />
      <View style={styles.skeletonChipsRow}>
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChipWide, pulseStyle]} />
      </View>
      <View style={styles.skeletonActionsRow}>
        <Animated.View style={[styles.skeletonBlock, styles.skeletonBtn, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonBtn, pulseStyle]} />
      </View>
      <Animated.View style={[styles.skeletonBlock, styles.skeletonLineFull, pulseStyle]} />
      <Animated.View style={[styles.skeletonBlock, styles.skeletonLineShort, pulseStyle]} />
    </Card>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WordCheckResult | null>(null);
  const [resultKey, setResultKey] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingApiKey, setMissingApiKey] = useState(false);
  const [activeSyllableIndex, setActiveSyllableIndex] = useState<number | undefined>(undefined);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showCopiedToast, setShowCopiedToast] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      Speech.stop();
    };
  }, []);

  const handleCheck = async () => {
    const word = input.trim();
    if (!word) {
      setErrorMessage('Please type a word first.');
      setMissingApiKey(false);
      return;
    }

    Keyboard.dismiss();
    Speech.stop();
    setIsSpeaking(false);
    setLoading(true);
    setErrorMessage(null);
    setMissingApiKey(false);
    setActiveSyllableIndex(undefined);

    try {
      const checked = await checkWord(word);
      setResult(checked);
      setResultKey((prev) => prev + 1);
      // Save to local history without blocking the UI if storage fails.
      addHistoryItem(word, checked).catch(() => {});
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Something went wrong. Please try again.';
      setResult(null);
      setErrorMessage(message);
      setMissingApiKey(message.toLowerCase().includes('no gemini api key'));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) {
      return;
    }

    await Clipboard.setStringAsync(result.corrected);
    setShowCopiedToast(true);

    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setShowCopiedToast(false);
    }, 2000);
  };

  const handleSpeak = () => {
    if (!result) {
      return;
    }

    Speech.stop();
    setIsSpeaking(true);

    Speech.speak(result.corrected, {
      language: 'en-US',
      rate: 0.9,
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  const handleClearInput = () => {
    setInput('');
    setErrorMessage(null);
    setMissingApiKey(false);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader
            title="SpellWise"
            subtitle="Check any word and learn it syllable by syllable."
          />

          <Card style={styles.inputCard}>
            <View style={styles.inputWrapper}>
              <Ionicons
                name="search-outline"
                size={20}
                color={theme.colors.muted}
                style={styles.searchIcon}
              />
              <TextInput
                accessibilityLabel="Type any word"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                onChangeText={(text) => {
                  setInput(text);
                  if (errorMessage) {
                    setErrorMessage(null);
                    setMissingApiKey(false);
                  }
                }}
                onSubmitEditing={handleCheck}
                placeholder="Type any word..."
                placeholderTextColor={theme.colors.muted}
                returnKeyType="go"
                style={styles.textInput}
                value={input}
              />
              {input.length > 0 && !loading ? (
                <Pressable
                  accessibilityLabel="Clear word"
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={handleClearInput}
                  style={styles.clearButton}>
                  <Ionicons name="close-circle" size={20} color={theme.colors.muted} />
                </Pressable>
              ) : null}
            </View>

            <Button
              title="Check"
              fullWidth
              loading={loading}
              onPress={handleCheck}
              leftIcon={
                <Ionicons name="sparkles-outline" size={18} color={theme.colors.surface} />
              }
            />
          </Card>

          {loading ? <LoadingSkeleton /> : null}

          {!loading && errorMessage ? (
            <Animated.View entering={FadeInDown.duration(220)}>
              <Card style={styles.errorCard}>
                <View style={styles.errorHeader}>
                  <View style={styles.errorIconCircle}>
                    <Ionicons
                      name={missingApiKey ? 'key-outline' : 'alert-circle-outline'}
                      size={24}
                      color={theme.colors.error}
                    />
                  </View>
                  <View style={styles.errorTextGroup}>
                    <Text style={styles.errorTitle}>
                      {missingApiKey ? 'API key needed' : 'Could not check word'}
                    </Text>
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                </View>

                {missingApiKey ? (
                  <Button
                    title="Go to Profile"
                    fullWidth
                    onPress={() => router.navigate('/profile')}
                    style={styles.errorAction}
                  />
                ) : null}
              </Card>
            </Animated.View>
          ) : null}

          {!loading && result ? (
            <Animated.View key={resultKey} entering={FadeInDown.duration(280).springify()}>
              <Card style={styles.resultCard}>
                {result.wasCorrect ? (
                  <View style={styles.correctBadge}>
                    <Ionicons name="checkmark-circle" size={16} color={theme.colors.success} />
                    <Text style={styles.correctBadgeText}>Correct spelling</Text>
                  </View>
                ) : null}

                <Text style={styles.correctedWord} selectable>
                  {result.corrected}
                </Text>

                <SyllableChips
                  syllables={result.syllables}
                  activeIndex={activeSyllableIndex}
                  showDots
                  onPressChip={(_, index) =>
                    setActiveSyllableIndex((prev) => (prev === index ? undefined : index))
                  }
                  style={styles.chips}
                />

                <View style={styles.actionsRow}>
                  <Button
                    title="Copy"
                    variant="ghost"
                    onPress={handleCopy}
                    leftIcon={
                      <Ionicons
                        name="copy-outline"
                        size={18}
                        color={theme.colors.primaryDark}
                      />
                    }
                    style={styles.actionButton}
                  />
                  <Button
                    title={isSpeaking ? 'Speaking...' : 'Speak'}
                    variant="ghost"
                    onPress={handleSpeak}
                    leftIcon={
                      <Ionicons
                        name={isSpeaking ? 'volume-high' : 'volume-medium-outline'}
                        size={18}
                        color={theme.colors.primaryDark}
                      />
                    }
                    style={styles.actionButton}
                  />
                </View>

                <View style={styles.divider} />

                <View style={styles.detailSection}>
                  <View style={styles.detailLabelRow}>
                    <Ionicons name="book-outline" size={16} color={theme.colors.primary} />
                    <Text style={styles.detailLabel}>Meaning</Text>
                  </View>
                  <Text style={styles.detailText}>{result.meaning}</Text>
                </View>

                <View style={styles.detailSection}>
                  <View style={styles.detailLabelRow}>
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={16}
                      color={theme.colors.primary}
                    />
                    <Text style={styles.detailLabel}>Example</Text>
                  </View>
                  <Text style={styles.detailExample}>"{result.example}"</Text>
                </View>

                <View style={styles.tipBox}>
                  <View style={styles.detailLabelRow}>
                    <Ionicons name="bulb-outline" size={16} color={theme.colors.primaryDark} />
                    <Text style={styles.tipLabel}>Memory tip</Text>
                  </View>
                  <Text style={styles.tipText}>{result.tip}</Text>
                </View>
              </Card>
            </Animated.View>
          ) : null}

          {!loading && !result && !errorMessage ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="text-outline" size={28} color={theme.colors.primary} />
              </View>
              <Text style={styles.emptyTitle}>Ready to check a word</Text>
              <Text style={styles.emptyText}>
                Type a tricky or misspelled word above to see the right spelling, syllables, meaning, and a quick memory tip.
              </Text>
            </Card>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {showCopiedToast ? (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOut.duration(180)}
          pointerEvents="none"
          style={styles.toast}>
          <Ionicons name="checkmark-circle" size={16} color={theme.colors.surface} />
          <Text style={styles.toastText}>Copied</Text>
        </Animated.View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  inputCard: {
    gap: theme.spacing.md,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    minHeight: 56,
    paddingHorizontal: theme.spacing.md,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 18,
    color: theme.colors.text,
    paddingVertical: theme.spacing.md,
  },
  clearButton: {
    marginLeft: theme.spacing.xs,
  },
  resultCard: {
    padding: theme.spacing.xl,
  },
  correctBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.success,
    backgroundColor: theme.colors.background,
    marginBottom: theme.spacing.md,
  },
  correctBadgeText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.success,
  },
  correctedWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 34,
    lineHeight: 42,
    color: theme.colors.primary,
    marginBottom: theme.spacing.md,
  },
  chips: {
    marginBottom: theme.spacing.xl,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  actionButton: {
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.xl,
  },
  detailSection: {
    marginBottom: theme.spacing.lg,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginBottom: theme.spacing.xs,
  },
  detailLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  detailText: {
    ...theme.typography.body,
  },
  detailExample: {
    ...theme.typography.body,
    color: theme.colors.muted,
    fontStyle: 'italic',
  },
  tipBox: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
  },
  tipLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.primaryDark,
  },
  tipText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.xl,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    ...theme.typography.subheading,
    fontFamily: theme.fonts.semiBold,
    marginBottom: theme.spacing.xs,
  },
  emptyText: {
    ...theme.typography.body,
    color: theme.colors.muted,
    textAlign: 'center',
  },
  errorCard: {
    borderColor: theme.colors.error,
  },
  errorHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  errorIconCircle: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTextGroup: {
    flex: 1,
  },
  errorTitle: {
    ...theme.typography.subheading,
    fontFamily: theme.fonts.semiBold,
    color: theme.colors.error,
    marginBottom: theme.spacing.xs,
  },
  errorText: {
    ...theme.typography.body,
    color: theme.colors.text,
  },
  errorAction: {
    marginTop: theme.spacing.lg,
  },
  skeletonBlock: {
    backgroundColor: theme.colors.border,
    borderRadius: theme.radius.md,
  },
  skeletonWord: {
    height: 36,
    width: '62%',
    marginBottom: theme.spacing.lg,
  },
  skeletonChipsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xl,
  },
  skeletonChip: {
    height: 36,
    width: 56,
  },
  skeletonChipWide: {
    height: 36,
    width: 72,
  },
  skeletonActionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xl,
  },
  skeletonBtn: {
    flex: 1,
    height: 48,
  },
  skeletonLineFull: {
    height: 16,
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  skeletonLineShort: {
    height: 16,
    width: '70%',
  },
  toast: {
    position: 'absolute',
    bottom: theme.spacing.xl,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.primaryDark,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    ...theme.shadows.soft,
  },
  toastText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: theme.colors.surface,
  },
});
