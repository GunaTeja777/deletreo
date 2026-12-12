import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Card, ScreenHeader } from '@/components';
import { testGeminiApiKey } from '@/services/gemini';
import {
  DEFAULT_GEMINI_MODEL,
  GEMINI_MODELS,
  getGeminiApiKey,
  getSelectedModel,
  isSecureStoreAvailable,
  removeGeminiApiKey,
  setGeminiApiKey,
  setSelectedModel,
  type GeminiModel,
} from '@/services/settings';
import { theme } from '@/theme';

const API_KEY_HELP_URL = 'https://aistudio.google.com/apikey';

interface FeedbackState {
  type: 'success' | 'error';
  message: string;
}

export default function ProfileScreen() {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [hasSavedKey, setHasSavedKey] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [secureAvailable, setSecureAvailable] = useState(true);
  const [selectedModel, setSelectedModelState] = useState<GeminiModel>(DEFAULT_GEMINI_MODEL);

  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [testFeedback, setTestFeedback] = useState<FeedbackState | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      const [available, savedKey, savedModel] = await Promise.all([
        isSecureStoreAvailable(),
        getGeminiApiKey(),
        getSelectedModel(),
      ]);

      if (!active) return;

      setSecureAvailable(available);
      setSelectedModelState(savedModel);

      if (savedKey) {
        setApiKeyInput(savedKey);
        setHasSavedKey(true);
      }
    }

    loadSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveKey = async () => {
    const trimmed = apiKeyInput.trim();
    setTestFeedback(null);

    if (!trimmed) {
      setFeedback({ type: 'error', message: 'paste a key first.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await setGeminiApiKey(trimmed);
      setApiKeyInput(trimmed);
      setHasSavedKey(true);
      setShowKey(false);
      setFeedback({ type: 'success', message: 'saved on this phone.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'could not save key.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveKey = async () => {
    setRemoving(true);
    setFeedback(null);
    setTestFeedback(null);
    try {
      await removeGeminiApiKey();
      setApiKeyInput('');
      setHasSavedKey(false);
      setShowKey(false);
      setFeedback({ type: 'success', message: 'key removed.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'could not remove key.',
      });
    } finally {
      setRemoving(false);
    }
  };

  const handleSelectModel = async (model: GeminiModel) => {
    setSelectedModelState(model);
    setTestFeedback(null);
    try {
      await setSelectedModel(model);
    } catch {
      setFeedback({ type: 'error', message: 'could not save model choice.' });
    }
  };

  const handleTestKey = async () => {
    setTesting(true);
    setTestFeedback(null);
    try {
      const keyToTest = apiKeyInput.trim() || (await getGeminiApiKey()) || '';
      const result = await testGeminiApiKey(keyToTest, selectedModel);
      setTestFeedback({
        type: result.ok ? 'success' : 'error',
        message: result.message,
      });
    } finally {
      setTesting(false);
    }
  };

  const handleOpenApiKeyHelp = async () => {
    try {
      await Linking.openURL(API_KEY_HELP_URL);
    } catch {
      setFeedback({ type: 'error', message: 'could not open browser.' });
    }
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <ScreenHeader title="profile" />

          {/* Cream keycard — feels tactile and real */}
          <Card variant="cream" style={styles.keyCard}>
            <View style={styles.cardTopRow}>
              <Text style={styles.keyLabel}>Gemini API key</Text>
              <View style={[styles.dotBadge, hasSavedKey && styles.dotBadgeSaved]}>
                <View style={[styles.statusDot, hasSavedKey ? styles.dotOn : styles.dotOff]} />
                <Text style={styles.dotBadgeText}>
                  {hasSavedKey ? 'saved' : 'empty'}
                </Text>
              </View>
            </View>

            {!secureAvailable ? (
              <Text style={styles.warnInline}>
                secure storage needs Expo Go on iOS or Android.
              </Text>
            ) : null}

            <View style={styles.inputRow}>
              <TextInput
                accessibilityLabel="Gemini API key"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="paste your key"
                placeholderTextColor={theme.colors.mutedOnLight}
                secureTextEntry={!showKey}
                style={styles.input}
                textContentType="password"
                value={apiKeyInput}
                onChangeText={(text) => {
                  setApiKeyInput(text);
                  if (feedback) setFeedback(null);
                }}
              />
              <Pressable
                accessibilityLabel={showKey ? 'Hide API key' : 'Show API key'}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setShowKey((prev) => !prev)}
                style={styles.eyeBtn}>
                <Ionicons
                  name={showKey ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={theme.colors.textOnLight}
                />
              </Pressable>
            </View>

            <View style={styles.keyMetaRow}>
              <Text style={styles.privacyText}>Your key stays only on this phone.</Text>
              <Pressable accessibilityRole="link" onPress={handleOpenApiKeyHelp}>
                <Text style={styles.linkText}>Get a free key at aistudio.google.com/apikey</Text>
              </Pressable>
            </View>

            {feedback ? (
              <Text
                style={[
                  styles.inlineFeedback,
                  feedback.type === 'success' ? styles.fbSuccessLight : styles.fbErrorLight,
                ]}>
                {feedback.message}
              </Text>
            ) : null}

            <View style={styles.btnRow}>
              <Button
                title="Save"
                variant="dark"
                loading={saving}
                disabled={removing || testing || !secureAvailable}
                onPress={handleSaveKey}
                style={styles.flexBtn}
              />
              <Button
                title="Remove key"
                variant="ghost"
                loading={removing}
                disabled={!hasSavedKey || saving || testing || !secureAvailable}
                onPress={handleRemoveKey}
                style={styles.flexBtn}
              />
            </View>
          </Card>

          {/* Clean side-by-side model switcher */}
          <View style={styles.section}>
            <Text style={styles.sectionLabel}>model</Text>
            <View style={styles.modelRow}>
              {GEMINI_MODELS.map((model) => {
                const isSelected = model === selectedModel;
                const isDefault = model === DEFAULT_GEMINI_MODEL;

                return (
                  <Pressable
                    key={model}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => handleSelectModel(model)}
                    style={[
                      styles.modelPill,
                      isSelected && (isDefault ? styles.modelCobalt : styles.modelLavender),
                    ]}>
                    <Text
                      style={[
                        styles.modelText,
                        isSelected && (isDefault ? styles.modelTextCobalt : styles.modelTextActive),
                      ]}>
                      {model}
                    </Text>
                    <Text
                      style={[
                        styles.modelSub,
                        isSelected && (isDefault ? styles.modelSubCobalt : styles.modelSubActive),
                      ]}>
                      {isDefault ? 'default · fast' : 'deeper'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Minimal connection test */}
          <View style={styles.section}>
            <Button
              title="Test key"
              variant="cobalt"
              fullWidth
              loading={testing}
              disabled={saving || removing || (!apiKeyInput.trim() && !hasSavedKey)}
              onPress={handleTestKey}
            />
            {testFeedback ? (
              <Text
                style={[
                  styles.testMessage,
                  testFeedback.type === 'success' ? styles.fbSuccessDark : styles.fbErrorDark,
                ]}>
                {testFeedback.message}
              </Text>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
  keyCard: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  keyLabel: {
    fontFamily: theme.fonts.bold,
    fontSize: 17,
    letterSpacing: -0.3,
    color: theme.colors.textOnLight,
  },
  dotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.white,
  },
  dotBadgeSaved: {
    backgroundColor: theme.colors.sky,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: theme.radius.pill,
  },
  dotOn: {
    backgroundColor: theme.colors.textOnLight,
  },
  dotOff: {
    backgroundColor: theme.colors.muted,
  },
  dotBadgeText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 12,
    color: theme.colors.textOnLight,
  },
  warnInline: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    color: theme.colors.error,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
    paddingLeft: theme.spacing.md,
    paddingRight: 4,
    minHeight: 50,
  },
  input: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 15,
    color: theme.colors.textOnLight,
    paddingVertical: theme.spacing.sm,
  },
  eyeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyMetaRow: {
    gap: 4,
  },
  privacyText: {
    fontFamily: theme.fonts.regular,
    fontSize: 12,
    color: theme.colors.mutedOnLight,
  },
  linkText: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.cobalt,
    textDecorationLine: 'underline',
  },
  inlineFeedback: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
  },
  fbSuccessLight: {
    color: theme.colors.success,
  },
  fbErrorLight: {
    color: theme.colors.error,
  },
  fbSuccessDark: {
    color: theme.colors.sky,
  },
  fbErrorDark: {
    color: theme.colors.peach,
  },
  btnRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: 2,
  },
  flexBtn: {
    flex: 1,
  },
  section: {
    gap: theme.spacing.sm,
  },
  sectionLabel: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 13,
    color: theme.colors.muted,
    marginLeft: 2,
  },
  modelRow: {
    gap: theme.spacing.sm,
  },
  modelPill: {
    padding: theme.spacing.md,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.borderStrong,
  },
  modelCobalt: {
    backgroundColor: theme.colors.cobalt,
    borderColor: theme.colors.cobalt,
  },
  modelLavender: {
    backgroundColor: theme.colors.lavender,
    borderColor: theme.colors.lavender,
  },
  modelText: {
    fontFamily: theme.fonts.bold,
    fontSize: 15,
    color: theme.colors.cream,
  },
  modelTextCobalt: {
    color: theme.colors.cream,
  },
  modelTextActive: {
    color: theme.colors.textOnLight,
  },
  modelSub: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    color: theme.colors.muted,
    marginTop: 2,
  },
  modelSubCobalt: {
    color: theme.colors.sky,
  },
  modelSubActive: {
    color: theme.colors.mutedOnLight,
  },
  testMessage: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 4,
  },
});
