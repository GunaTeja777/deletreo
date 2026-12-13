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

import { Button, SyllableChips } from '@/components';
import { checkWord, type WordCheckResult } from '@/services/gemini';
import { addHistoryItem, getHistory, type HistoryItem } from '@/services/history';
import { theme } from '@/theme';

const FEATURED_WORD = {
  word: 'procrastination',
  syllables: 'pro · cras · ti · na · tion',
  hint: 'Putting things off until later',
};

const QUICK_WORDS = [
  { word: 'definitely', hint: 'finite inside' },
  { word: 'receipt', hint: 'silent p' },
  { word: 'necessary', hint: '1 c, 2 s' },
  { word: 'separate', hint: 'a rat inside' },
];

function LoadingPulse() {
  const opacity = useSharedValue(0.35);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(withTiming(0.8, { duration: 600 }), withTiming(0.35, { duration: 600 })),
      -1,
      false,
    );
  }, [opacity]);

  const pulseStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return (
    <View style={styles.resultSurface}>
      <Animated.View style={[styles.skeletonBlock, styles.skeletonWord, pulseStyle]} />
      <View style={styles.skeletonChipsRow}>
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChip, pulseStyle]} />
        <Animated.View style={[styles.skeletonBlock, styles.skeletonChipWide, pulseStyle]} />
      </View>
      <View style={styles.skeletonDivider} />
      <Animated.View style={[styles.skeletonBlock, styles.skeletonLineFull, pulseStyle]} />
      <Animated.View style={[styles.skeletonBlock, styles.skeletonLineMid, pulseStyle]} />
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
  const [recentItems, setRecentItems] = useState<HistoryItem[]>([]);
  const [historyCount, setHistoryCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingApiKey, setMissingApiKey] = useState(false);
  const [activeSyllableIndex, setActiveSyllableIndex] = useState<number | undefined>(undefined);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showCopiedToast, setShowCopiedToast] = useState(false);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshHistory = useCallback(async () => {
    const items = await getHistory();
    setHistoryCount(items.length);
    setRecentItems(items.slice(0, 3));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshHistory();
    }, [refreshHistory]),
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
      setErrorMessage('Type or pick a word to check.');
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
        .then(refreshHistory)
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

  const handleResetToHome = () => {
    Speech.stop();
    setIsSpeaking(false);
    setResult(null);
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
          {/* Kept DELETREO wordmark */}
          <View style={styles.brandHeader}>
            <Pressable
              accessibilityRole="header"
              accessibilityLabel="deletreo"
              onPress={handleResetToHome}
              style={styles.wordmarkRow}>
              <View style={styles.wordmarkBox}>
                <Text style={styles.wordmarkBoxText}>DELE</Text>
              </View>
              <Text style={styles.wordmarkOutlineText}>TREO</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${historyCount} saved words`}
              onPress={() => router.navigate('/history')}
              style={styles.countPill}>
              <Ionicons name="bookmark" size={12} color={theme.colors.sky} />
              <Text style={styles.countPillText}>{historyCount}</Text>
            </Pressable>
          </View>

          {/* Compact Hero Headline */}
          <View style={styles.heroIntro}>
            <Text style={styles.heroTitle}>Spell it right.</Text>
            <Text style={styles.heroSubtitle}>
              Instant fixes, syllables, pronunciation & memory tricks.
            </Text>
          </View>

          {/* Sleek glass-rimmed search bar */}
          <View style={styles.searchBar}>
            <Ionicons name="search" size={19} color={theme.colors.muted} style={styles.searchIcon} />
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
                onPress={() => {
                  setInput('');
                  setErrorMessage(null);
                }}
                style={styles.clearBtn}>
                <Ionicons name="close-circle" size={19} color={theme.colors.muted} />
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Check word"
              disabled={loading}
              onPress={() => runCheck(input)}
              style={styles.submitBtn}>
              {loading ? (
                <ActivityIndicator size="small" color={theme.colors.textOnLight} />
              ) : (
                <Ionicons name="arrow-up" size={20} color={theme.colors.textOnLight} />
              )}
            </Pressable>
          </View>

          {loading ? <LoadingPulse /> : null}

          {!loading && errorMessage ? (
            <Animated.View entering={FadeInDown.duration(220)} style={styles.errorSurface}>
              <View style={styles.errorRow}>
                <Ionicons
                  name={missingApiKey ? 'key-outline' : 'alert-circle-outline'}
                  size={20}
                  color={theme.colors.peach}
                />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
              {missingApiKey ? (
                <Button
                  title="Add key in Profile"
                  variant="cream"
                  onPress={() => router.navigate('/profile')}
                  style={styles.errorBtn}
                />
              ) : null}
            </Animated.View>
          ) : null}

          {!loading && result ? (
            <Animated.View
              key={resultKey}
              entering={FadeInDown.duration(260).springify()}
              style={styles.resultSurface}>
              <View style={styles.resultTopRow}>
                <View style={[styles.statusPill, result.wasCorrect && styles.statusPillCorrect]}>
                  <Ionicons
                    name={result.wasCorrect ? 'checkmark-circle' : 'sparkles'}
                    size={13}
                    color={result.wasCorrect ? theme.colors.sky : theme.colors.lavender}
                  />
                  <Text style={styles.statusPillText}>
                    {result.wasCorrect ? 'Correct spelling' : `From "${lastQuery}"`}
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear result"
                  hitSlop={8}
                  onPress={handleResetToHome}
                  style={styles.resetIconBtn}>
                  <Ionicons name="close" size={18} color={theme.colors.muted} />
                </Pressable>
              </View>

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
                  style={[styles.actionPill, styles.actionPrimary]}>
                  <Ionicons
                    name={isSpeaking ? 'volume-high' : 'volume-medium-outline'}
                    size={18}
                    color={theme.colors.textOnLight}
                  />
                  <Text style={styles.actionPrimaryText}>
                    {isSpeaking ? 'Speaking...' : 'Listen'}
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Copy word"
                  onPress={handleCopy}
                  style={[styles.actionPill, styles.actionSecondary]}>
                  <Ionicons name="copy-outline" size={16} color={theme.colors.cream} />
                  <Text style={styles.actionSecondaryText}>Copy</Text>
                </Pressable>
              </View>

              <View style={styles.divider} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>MEANING</Text>
                <Text style={styles.detailValue}>{result.meaning}</Text>
              </View>

              <View style={styles.dividerLight} />

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>EXAMPLE</Text>
                <Text style={styles.detailExample}>“{result.example}”</Text>
              </View>

              <View style={styles.tipCallout}>
                <Text style={styles.tipLabel}>MEMORY TIP</Text>
                <Text style={styles.tipValue}>{result.tip}</Text>
              </View>
            </Animated.View>
          ) : null}

          {!loading && !result && !errorMessage ? (
            <View style={styles.idleContent}>
              {/* Featured Word Glass Card */}
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setInput(FEATURED_WORD.word);
                  runCheck(FEATURED_WORD.word);
                }}
                style={styles.featuredCard}>
                <View style={styles.featuredTop}>
                  <Text style={styles.featuredEyebrow}>TRY THIS WORD</Text>
                  <View style={styles.featuredArrow}>
                    <Ionicons name="arrow-forward" size={15} color={theme.colors.textOnLight} />
                  </View>
                </View>
                <Text style={styles.featuredWord}>{FEATURED_WORD.word}</Text>
                <Text style={styles.featuredSyllables}>{FEATURED_WORD.syllables}</Text>
                <Text style={styles.featuredHint}>{FEATURED_WORD.hint}</Text>
              </Pressable>

              {/* 2x2 Quick Try Grid */}
              <View style={styles.sectionBlock}>
                <Text style={styles.sectionHeader}>TRICKY CLASSICS</Text>
                <View style={styles.grid}>
                  {QUICK_WORDS.map((item) => (
                    <Pressable
                      key={item.word}
                      accessibilityRole="button"
                      onPress={() => {
                        setInput(item.word);
                        runCheck(item.word);
                      }}
                      style={styles.gridTile}>
                      <Text style={styles.gridWord} numberOfLines={1}>
                        {item.word}
                      </Text>
                      <Text style={styles.gridHint} numberOfLines={1}>
                        {item.hint}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Recent Checks (only shows when history exists) */}
              {recentItems.length > 0 ? (
                <View style={styles.sectionBlock}>
                  <View style={styles.recentHeader}>
                    <Text style={styles.sectionHeader}>RECENT</Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => router.navigate('/history')}>
                      <Text style={styles.seeAllText}>See all</Text>
                    </Pressable>
                  </View>
                  <View style={styles.recentSurface}>
                    {recentItems.map((item, idx) => (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        onPress={() => {
                          setInput(item.corrected);
                          setLastQuery(item.input);
                          setResult(item);
                          setResultKey((prev) => prev + 1);
                        }}
                        style={[
                          styles.recentRow,
                          idx < recentItems.length - 1 && styles.recentRowBorder,
                        ]}>
                        <View style={styles.recentTextGroup}>
                          <Text style={styles.recentWord}>{item.corrected}</Text>
                          <Text style={styles.recentSyllables}>
                            {item.syllables.join(' · ')}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={theme.colors.muted} />
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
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
          <Ionicons name="checkmark" size={16} color={theme.colors.textOnLight} />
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
    paddingHorizontal: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
    paddingBottom: 112,
    gap: theme.spacing.lg,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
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
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.glassFill,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
  },
  countPillText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.cream,
  },
  heroIntro: {
    gap: 4,
  },
  heroTitle: {
    fontFamily: theme.fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1,
    color: theme.colors.white,
  },
  heroSubtitle: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.muted,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
    borderRadius: theme.radius.pill,
    paddingLeft: theme.spacing.md,
    paddingRight: 6,
    minHeight: 56,
    ...theme.shadows.soft,
  },
  searchIcon: {
    marginRight: theme.spacing.sm,
  },
  textInput: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 17,
    color: theme.colors.white,
    paddingVertical: theme.spacing.md,
  },
  clearBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtn: {
    width: 44,
    height: 44,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleContent: {
    gap: theme.spacing.xl,
    paddingTop: theme.spacing.xs,
  },
  featuredCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    padding: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
    ...theme.shadows.soft,
  },
  featuredTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  featuredEyebrow: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1.1,
    color: theme.colors.sky,
  },
  featuredArrow: {
    width: 30,
    height: 30,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.7,
    color: theme.colors.white,
    marginBottom: 4,
  },
  featuredSyllables: {
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    color: theme.colors.lavender,
    marginBottom: theme.spacing.sm,
  },
  featuredHint: {
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    color: theme.colors.muted,
  },
  sectionBlock: {
    gap: theme.spacing.sm,
  },
  sectionHeader: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1.1,
    color: theme.colors.muted,
    marginLeft: 2,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  gridTile: {
    width: '48.6%',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.md,
    gap: 2,
  },
  gridWord: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 16,
    color: theme.colors.white,
  },
  gridHint: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.muted,
  },
  recentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAllText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.sky,
  },
  recentSurface: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    overflow: 'hidden',
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md,
  },
  recentRowBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.borderStrong,
  },
  recentTextGroup: {
    flex: 1,
  },
  recentWord: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 16,
    color: theme.colors.white,
  },
  recentSyllables: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.muted,
    marginTop: 2,
  },
  resultSurface: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.xl,
    borderWidth: 1,
    borderColor: theme.colors.glassBorder,
    borderTopColor: theme.colors.glassHighlight,
    padding: theme.spacing.lg,
    ...theme.shadows.soft,
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  statusPillCorrect: {
    borderColor: theme.colors.sky,
  },
  statusPillText: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    color: theme.colors.cream,
  },
  resetIconBtn: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  correctedWord: {
    fontFamily: theme.fonts.bold,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -1.2,
    color: theme.colors.white,
    marginBottom: theme.spacing.md,
  },
  chips: {
    marginBottom: theme.spacing.lg,
  },
  actionRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: 11,
    borderRadius: theme.radius.pill,
  },
  actionPrimary: {
    backgroundColor: theme.colors.white,
  },
  actionSecondary: {
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  actionPrimaryText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.textOnLight,
  },
  actionSecondaryText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    color: theme.colors.cream,
  },
  divider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginVertical: theme.spacing.lg,
  },
  dividerLight: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: theme.colors.borderStrong,
    marginVertical: theme.spacing.md,
  },
  detailRow: {
    gap: 4,
  },
  detailLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1,
    color: theme.colors.muted,
  },
  detailValue: {
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.cream,
  },
  detailExample: {
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.muted,
    fontStyle: 'italic',
  },
  tipCallout: {
    marginTop: theme.spacing.lg,
    paddingLeft: theme.spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: theme.colors.cobalt,
    gap: 3,
  },
  tipLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 11,
    letterSpacing: 1,
    color: theme.colors.sky,
  },
  tipValue: {
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.white,
  },
  errorSurface: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.peach,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  errorText: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.cream,
  },
  errorBtn: {
    alignSelf: 'flex-start',
  },
  skeletonBlock: {
    backgroundColor: theme.colors.surfaceElevated,
    borderRadius: theme.radius.sm,
  },
  skeletonWord: {
    height: 40,
    width: '62%',
    marginBottom: theme.spacing.md,
  },
  skeletonChipsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  skeletonChip: {
    height: 32,
    width: 60,
  },
  skeletonChipWide: {
    height: 32,
    width: 78,
  },
  skeletonDivider: {
    height: 1,
    backgroundColor: theme.colors.border,
    marginBottom: theme.spacing.md,
  },
  skeletonLineFull: {
    height: 16,
    width: '100%',
    marginBottom: theme.spacing.sm,
  },
  skeletonLineMid: {
    height: 16,
    width: '72%',
  },
  toast: {
    position: 'absolute',
    bottom: 98,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: theme.colors.white,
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
