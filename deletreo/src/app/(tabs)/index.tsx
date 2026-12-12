import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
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

import { Button, Card, SyllableChips } from '@/components';
import { checkWord, type WordCheckResult } from '@/services/gemini';
import { addHistoryItem, getHistory } from '@/services/history';
import { theme } from '@/theme';

function LoadingSkeleton() {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.8, { duration: 650 }),
        withTiming(0.35, { duration: 650 }),
      ),
      -1,
      false,
    );
  }, [opacity]);

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Card style={styles.skeletonCard}>
      <Animated.View style={[styles.skeletonBlock, styles.skeletonWord, pulseStyle]} />
      <View style={styles.skeletonChipsRow}>
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChipWide, pulseStyle]} />
      </View>
      <Animated.View style={[styles.skeletonBlock, styles.skeletonMiniCard, pulseStyle]} />
      <Animated.View style={[styles.skeletonBlock, styles.skeletonMiniCard, pulseStyle]} />
    </Card>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<WordCheckResult | null>(null);
  const [resultKey, setResultKey] = useState(0);
  const [historyCount, setHistoryCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingApiKey, setMissingApiKey] = useState(false);
  const [activeSyllableIndex, setActiveSyllableIndex] = useState<number | undefined>(undefined);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showCopiedToast, setShowCopiedToast] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useFocusEffect(
    useCallback(() => {
      getHistory().then((items) => setHistoryCount(items.length));
    }, []),
  );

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
      addHistoryItem(word, checked)
        .then(() => getHistory().then((items) => setHistoryCount(items.length)))
        .catch(() => {});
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
          <View style={styles.brandHeader}>
            <View style={styles.brandLeft}>
              <View style={styles.wordmarkRow} accessibilityRole="header" accessibilityLabel="deletreo">
                <View style={styles.wordmarkBox}>
                  <Text style={styles.wordmarkBoxText}>DELE</Text>
                </View>
                <Text style={styles.wordmarkOutlineText}>TREO</Text>
              </View>
              <Text style={styles.brandSubtitle}>Your smart spelling coach</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${historyCount} words checked`}
              onPress={() => router.navigate('/history')}
              style={styles.countBadge}>
              <Text style={styles.countBadgeText}>{historyCount}</Text>
            </Pressable>
          </View>

          <View style={styles.searchSection}>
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
                <Ionicons name="sparkles" size={18} color={theme.colors.textOnLight} />
              }
            />
          </View>

          {loading ? <LoadingSkeleton /> : null}

          {!loading && errorMessage ? (
            <Animated.View entering={FadeInDown.duration(220)}>
              <Card style={styles.errorCard}>
                <View style={styles.errorHeader}>
                  <View style={styles.errorIconCircle}>
                    <Ionicons
                      name={missingApiKey ? 'key-outline' : 'alert-circle-outline'}
                      size={22}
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
              <Card variant="lime" style={styles.heroCard}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroMeta}>
                    {result.wasCorrect ? (
                      <View style={styles.correctBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={15}
                          color={theme.colors.success}
                        />
                        <Text style={styles.correctBadgeText}>Correct spelling</Text>
                      </View>
                    ) : (
                      <Text style={styles.heroEyebrow}>Corrected word</Text>
                    )}
                  </View>

                  <View style={styles.circleActions}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Copy word"
                      onPress={handleCopy}
                      style={styles.whiteCircleBtn}>
                      <Ionicons
                        name="copy-outline"
                        size={18}
                        color={theme.colors.textOnLight}
                      />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Speak word"
                      onPress={handleSpeak}
                      style={styles.darkCircleBtn}>
                      <Ionicons
                        name={isSpeaking ? 'volume-high' : 'volume-medium-outline'}
                        size={18}
                        color={theme.colors.lime}
                      />
                    </Pressable>
                  </View>
                </View>

                <Text style={styles.correctedWord} selectable>
                  {result.corrected}
                </Text>

                <SyllableChips
                  syllables={result.syllables}
                  activeIndex={activeSyllableIndex}
                  showDots
                  tone="onLime"
                  onPressChip={(_, index) =>
                    setActiveSyllableIndex((prev) => (prev === index ? undefined : index))
                  }
                  style={styles.chips}
                />

                <View style={styles.whiteGrid}>
                  <View style={styles.miniCard}>
                    <View style={styles.miniCardHeader}>
                      <View style={styles.miniIconCircle}>
                        <Ionicons
                          name="book-outline"
                          size={16}
                          color={theme.colors.textOnLight}
                        />
                      </View>
                      <Text style={styles.miniLabel}>Meaning</Text>
                    </View>
                    <Text style={styles.miniText}>{result.meaning}</Text>
                  </View>

                  <View style={styles.miniCard}>
                    <View style={styles.miniCardHeader}>
                      <View style={styles.miniIconCircle}>
                        <Ionicons
                          name="chatbubble-ellipses-outline"
                          size={16}
                          color={theme.colors.textOnLight}
                        />
                      </View>
                      <Text style={styles.miniLabel}>Example</Text>
                    </View>
                    <Text style={styles.miniExample}>"{result.example}"</Text>
                  </View>

                  <View style={[styles.miniCard, styles.tipCard]}>
                    <View style={styles.miniCardHeader}>
                      <View style={styles.tipIconCircle}>
                        <Ionicons
                          name="bulb-outline"
                          size={16}
                          color={theme.colors.lime}
                        />
                      </View>
                      <Text style={styles.tipLabel}>Memory tip</Text>
                    </View>
                    <Text style={styles.tipText}>{result.tip}</Text>
                  </View>
                </View>
              </Card>
            </Animated.View>
          ) : null}

          {!loading && !result && !errorMessage ? (
            <Card style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="sparkles-outline" size={26} color={theme.colors.textOnLight} />
              </View>
              <Text style={styles.emptyTitle}>Check any tricky word</Text>
              <Text style={styles.emptyText}>
                Type a misspelled or phone-typed word above to get the right spelling, syllables, audio, and a memory trick.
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
          <Ionicons name="checkmark-circle" size={16} color={theme.colors.lime} />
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
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  brandLeft: {
    flex: 1,
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  wordmarkBox: {
    backgroundColor: theme.colors.white,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 1,
    borderRadius: 4,
  },
  wordmarkBoxText: {
    fontFamily: theme.fonts.display,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: 0.8,
    color: theme.colors.textOnLight,
  },
  wordmarkOutlineText: {
    fontFamily: theme.fonts.display,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: 0.8,
    color: theme.colors.white,
    paddingLeft: 2,
  },
  brandSubtitle: {
    ...theme.typography.caption,
    marginTop: theme.spacing.xs,
  },
  countBadge: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 2,
    borderColor: theme.colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontFamily: theme.fonts.bold,
    fontSize: 15,
    color: theme.colors.text,
  },
  searchSection: {
    gap: theme.spacing.md,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.pill,
    minHeight: 56,
    paddingHorizontal: theme.spacing.lg,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 17,
    color: theme.colors.text,
    paddingVertical: theme.spacing.md,
  },
  clearButton: {
    marginLeft: theme.spacing.xs,
  },
  heroCard: {
    padding: theme.spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  heroMeta: {
    flex: 1,
  },
  heroEyebrow: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.mutedOnLight,
  },
  correctBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
  },
  correctBadgeText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.success,
  },
  circleActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  whiteCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  darkCircleBtn: {
    width: 42,
    height: 42,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctedWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 36,
    lineHeight: 42,
    color: theme.colors.textOnLight,
    letterSpacing: -0.8,
    marginBottom: theme.spacing.md,
  },
  chips: {
    marginBottom: theme.spacing.lg,
  },
  whiteGrid: {
    gap: theme.spacing.sm,
  },
  miniCard: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
  },
  miniCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  miniIconCircle: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.mutedOnLight,
  },
  miniText: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textOnLight,
  },
  miniExample: {
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.mutedOnLight,
    fontStyle: 'italic',
  },
  tipCard: {
    backgroundColor: theme.colors.background,
  },
  tipIconCircle: {
    width: 28,
    height: 28,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.lime,
  },
  tipText: {
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.text,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: theme.spacing.xxl,
    paddingHorizontal: theme.spacing.xl,
  },
  emptyIconCircle: {
    width: 58,
    height: 58,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.lg,
  },
  emptyTitle: {
    ...theme.typography.heading,
    marginBottom: theme.spacing.xs,
    textAlign: 'center',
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
    width: 42,
    height: 42,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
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
  skeletonCard: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  skeletonBlock: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.md,
  },
  skeletonWord: {
    height: 40,
    width: '58%',
  },
  skeletonChipsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  skeletonChip: {
    height: 36,
    width: 60,
    borderRadius: theme.radius.pill,
  },
  skeletonChipWide: {
    height: 36,
    width: 78,
    borderRadius: theme.radius.pill,
  },
  skeletonMiniCard: {
    height: 76,
    borderRadius: theme.radius.lg,
  },
  toast: {
    position: 'absolute',
    bottom: theme.spacing.xl,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.lime,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radius.pill,
    ...theme.shadows.soft,
  },
  toastText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    lineHeight: 18,
    color: theme.colors.text,
  },
});
