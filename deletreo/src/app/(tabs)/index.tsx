import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect, useRouter } from 'expo-router';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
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

const QUICK_WORDS = ['procrastination', 'definitely', 'receipt', 'weird', 'necessary'];

function LoadingPulse() {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.75, { duration: 550 }), withTiming(0.3, { duration: 550 })),
      -1,
      false,
    );
  }, [opacity]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={styles.skeletonWrap}>
      <Animated.View style={[styles.skeletonLine, styles.skeletonBig, pulseStyle]} />
      <View style={styles.skeletonRow}>
        <Animated.View style={[styles.skeletonLine, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonLine, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonLine, styles.skeletonChipWide, pulseStyle]} />
      </View>
      <Animated.View style={[styles.skeletonLine, styles.skeletonCard, pulseStyle]} />
      <Animated.View style={[styles.skeletonLine, styles.skeletonCardShort, pulseStyle]} />
    </View>
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const [input, setInput] = useState('');
  const [lastQuery, setLastQuery] = useState('');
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

  const runCheck = async (rawWord: string) => {
    const word = rawWord.trim();
    if (!word) {
      setErrorMessage('drop a word first');
      setMissingApiKey(false);
      return;
    }

    Keyboard.dismiss();
    Speech.stop();
    setIsSpeaking(false);
    setLoading(true);
    setLastQuery(word);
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
        error instanceof Error ? error.message : 'something broke — try again';
      setResult(null);
      setErrorMessage(message);
      setMissingApiKey(message.toLowerCase().includes('no gemini api key'));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    await Clipboard.setStringAsync(result.corrected);
    setShowCopiedToast(true);

    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setShowCopiedToast(false), 1800);
  };

  const handleSpeak = () => {
    if (!result) return;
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

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* Kept DELETREO wordmark exactly as requested */}
          <View style={styles.brandHeader}>
            <View style={styles.wordmarkRow} accessibilityRole="header" accessibilityLabel="deletreo">
              <View style={styles.wordmarkBox}>
                <Text style={styles.wordmarkBoxText}>DELE</Text>
              </View>
              <Text style={styles.wordmarkOutlineText}>TREO</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${historyCount} saved words`}
              onPress={() => router.navigate('/history')}
              style={styles.countPill}>
              <View style={styles.countDot} />
              <Text style={styles.countPillText}>{historyCount}</Text>
            </Pressable>
          </View>

          {/* Compact tactile input with inline submit arrow */}
          <View style={styles.inputShell}>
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
              onSubmitEditing={() => runCheck(input)}
              placeholder="type any word..."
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
                onPress={() => {
                  setInput('');
                  setErrorMessage(null);
                }}
                style={styles.clearBtn}>
                <Ionicons name="close" size={18} color={theme.colors.muted} />
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Check"
              disabled={loading}
              onPress={() => runCheck(input)}
              style={styles.submitBtn}>
              {loading ? (
                <ActivityIndicator size="small" color={theme.colors.cream} />
              ) : (
                <Ionicons name="arrow-forward" size={20} color={theme.colors.cream} />
              )}
            </Pressable>
          </View>

          {loading ? <LoadingPulse /> : null}

          {!loading && errorMessage ? (
            <Animated.View entering={FadeInDown.duration(200)}>
              <Card variant="peach" style={styles.errorCard}>
                <Text style={styles.errorEyebrow}>
                  {missingApiKey ? 'key missing' : 'oops'}
                </Text>
                <Text style={styles.errorText}>{errorMessage}</Text>
                {missingApiKey ? (
                  <Button
                    title="open profile"
                    variant="dark"
                    onPress={() => router.navigate('/profile')}
                    style={styles.errorBtn}
                  />
                ) : null}
              </Card>
            </Animated.View>
          ) : null}

          {!loading && result ? (
            <Animated.View
              key={resultKey}
              entering={FadeInDown.duration(260).springify()}
              style={styles.resultStack}>
              {/* Open-canvas expressive word header */}
              <View style={styles.wordBlock}>
                <Text
                  style={[
                    styles.statusTag,
                    result.wasCorrect ? styles.statusCorrect : styles.statusFixed,
                  ]}>
                  {result.wasCorrect ? 'spot on — correct spelling' : `fixed from "${lastQuery}"`}
                </Text>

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

                <View style={styles.actionRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Speak word"
                    onPress={handleSpeak}
                    style={[styles.pillAction, styles.pillCream]}>
                    <Ionicons
                      name={isSpeaking ? 'volume-high' : 'volume-medium-outline'}
                      size={18}
                      color={theme.colors.textOnLight}
                    />
                    <Text style={styles.pillActionDark}>
                      {isSpeaking ? 'playing' : 'hear it'}
                    </Text>
                  </Pressable>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Copy word"
                    onPress={handleCopy}
                    style={[styles.pillAction, styles.pillDark]}>
                    <Ionicons name="copy-outline" size={16} color={theme.colors.cream} />
                    <Text style={styles.pillActionLight}>copy</Text>
                  </Pressable>
                </View>
              </View>

              {/* Editorial color-blocked bento notes */}
              <View style={styles.bentoGrid}>
                <Card variant="lavender" style={styles.bentoCard}>
                  <Text style={styles.bentoLabel}>meaning</Text>
                  <Text style={styles.bentoBody}>{result.meaning}</Text>
                </Card>

                <Card variant="sky" style={styles.bentoCard}>
                  <Text style={styles.bentoLabel}>in a sentence</Text>
                  <Text style={styles.bentoQuote}>“{result.example}”</Text>
                </Card>

                <Card variant="cream" style={styles.bentoCard}>
                  <Text style={styles.bentoLabel}>memory hack</Text>
                  <Text style={styles.bentoTip}>{result.tip}</Text>
                </Card>
              </View>
            </Animated.View>
          ) : null}

          {!loading && !result && !errorMessage ? (
            <View style={styles.idleWrap}>
              <Text style={styles.idleHeadline}>
                spelled it weird?{'\n'}we got you.
              </Text>

              <Text style={styles.tryLabel}>try one</Text>
              <View style={styles.tryChips}>
                {QUICK_WORDS.map((word) => (
                  <Pressable
                    key={word}
                    accessibilityRole="button"
                    onPress={() => {
                      setInput(word);
                      runCheck(word);
                    }}
                    style={styles.tryChip}>
                    <Text style={styles.tryChipText}>{word}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>

      {showCopiedToast ? (
        <Animated.View
          entering={FadeInDown.duration(160)}
          exiting={FadeOut.duration(160)}
          pointerEvents="none"
          style={styles.toast}>
          <Text style={styles.toastText}>copied to clipboard</Text>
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
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.xl,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  countDot: {
    width: 7,
    height: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.cobalt,
  },
  countPillText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.cream,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    borderRadius: theme.radius.pill,
    paddingLeft: theme.spacing.lg,
    paddingRight: 6,
    minHeight: 58,
  },
  textInput: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 18,
    color: theme.colors.cream,
    paddingVertical: theme.spacing.md,
  },
  clearBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 2,
  },
  submitBtn: {
    width: 46,
    height: 46,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.cobalt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleWrap: {
    paddingTop: theme.spacing.lg,
    gap: theme.spacing.lg,
  },
  idleHeadline: {
    fontFamily: theme.fonts.bold,
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.2,
    color: theme.colors.cream,
  },
  tryLabel: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    color: theme.colors.muted,
    marginBottom: -theme.spacing.sm,
  },
  tryChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  tryChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  tryChipText: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    color: theme.colors.cream,
  },
  resultStack: {
    gap: theme.spacing.xl,
  },
  wordBlock: {
    paddingTop: theme.spacing.xs,
  },
  statusTag: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    marginBottom: theme.spacing.xs,
  },
  statusCorrect: {
    color: theme.colors.sky,
  },
  statusFixed: {
    color: theme.colors.muted,
  },
  correctedWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -1.4,
    color: theme.colors.cream,
    marginBottom: theme.spacing.md,
  },
  chips: {
    marginBottom: theme.spacing.lg,
  },
  actionRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  pillAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 11,
    borderRadius: theme.radius.pill,
  },
  pillCream: {
    backgroundColor: theme.colors.cream,
  },
  pillDark: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  pillActionDark: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.textOnLight,
  },
  pillActionLight: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.cream,
  },
  bentoGrid: {
    gap: theme.spacing.sm,
  },
  bentoCard: {
    padding: theme.spacing.lg,
  },
  bentoLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.mutedOnLight,
    marginBottom: 6,
  },
  bentoBody: {
    fontFamily: theme.fonts.medium,
    fontSize: 16,
    lineHeight: 23,
    color: theme.colors.textOnLight,
  },
  bentoQuote: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textOnLight,
    fontStyle: 'italic',
  },
  bentoTip: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 16,
    lineHeight: 23,
    color: theme.colors.textOnLight,
  },
  errorCard: {
    padding: theme.spacing.lg,
  },
  errorEyebrow: {
    fontFamily: theme.fonts.bold,
    fontSize: 12,
    color: theme.colors.textOnLight,
    marginBottom: 4,
  },
  errorText: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textOnLight,
  },
  errorBtn: {
    marginTop: theme.spacing.md,
    alignSelf: 'flex-start',
  },
  skeletonWrap: {
    gap: theme.spacing.md,
  },
  skeletonLine: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.md,
  },
  skeletonBig: {
    height: 46,
    width: '65%',
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  skeletonChip: {
    height: 34,
    width: 64,
    borderRadius: theme.radius.sm,
  },
  skeletonChipWide: {
    height: 34,
    width: 82,
    borderRadius: theme.radius.sm,
  },
  skeletonCard: {
    height: 82,
    borderRadius: theme.radius.lg,
  },
  skeletonCardShort: {
    height: 68,
    borderRadius: theme.radius.lg,
  },
  toast: {
    position: 'absolute',
    bottom: theme.spacing.xl,
    alignSelf: 'center',
    backgroundColor: theme.colors.cream,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    ...theme.shadows.soft,
  },
  toastText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.textOnLight,
  },
});
