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

      if (!active) {
        return;
      }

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
      setFeedback({ type: 'error', message: 'Please enter a Gemini API key before saving.' });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      await setGeminiApiKey(trimmed);
      setApiKeyInput(trimmed);
      setHasSavedKey(true);
      setShowKey(false);
      setFeedback({ type: 'success', message: 'API key saved securely on this device.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Could not save the API key.',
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
      setFeedback({ type: 'success', message: 'API key removed from this device.' });
    } catch (error) {
      setFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Could not remove the API key.',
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
      setFeedback({ type: 'error', message: 'Could not save model preference.' });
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
      setFeedback({ type: 'error', message: 'Could not open the browser link.' });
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
          <ScreenHeader
            title="Profile"
            subtitle="Manage your Gemini API key and model."
          />

          <Card style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.sectionTitle}>Gemini API key</Text>
              <View style={[styles.statusBadge, hasSavedKey ? styles.statusSaved : styles.statusEmpty]}>
                <Text
                  style={[
                    styles.statusText,
                    hasSavedKey ? styles.statusTextSaved : styles.statusTextEmpty,
                  ]}>
                  {hasSavedKey ? 'Saved' : 'Not set'}
                </Text>
              </View>
            </View>

            {!secureAvailable ? (
              <View style={[styles.feedbackBox, styles.errorBox]}>
                <Ionicons name="alert-circle-outline" size={18} color={theme.colors.error} />
                <Text style={[styles.feedbackText, styles.errorText]}>
                  Secure storage is unavailable in the web preview. Use Expo Go on iOS or Android to store your key securely.
                </Text>
              </View>
            ) : null}

            <View style={styles.inputRow}>
              <TextInput
                accessibilityLabel="Gemini API key"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="Enter your Gemini API key"
                placeholderTextColor={theme.colors.muted}
                secureTextEntry={!showKey}
                style={styles.input}
                textContentType="password"
                value={apiKeyInput}
                onChangeText={(text) => {
                  setApiKeyInput(text);
                  if (feedback) {
                    setFeedback(null);
                  }
                }}
              />
              <Pressable
                accessibilityLabel={showKey ? 'Hide API key' : 'Show API key'}
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => setShowKey((prev) => !prev)}
                style={styles.eyeButton}>
                <Ionicons
                  name={showKey ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={theme.colors.primaryDark}
                />
              </Pressable>
            </View>

            <View style={styles.privacyRow}>
              <Ionicons name="lock-closed-outline" size={14} color={theme.colors.muted} />
              <Text style={styles.privacyNote}>Your key stays only on this phone.</Text>
            </View>

            <Pressable
              accessibilityRole="link"
              onPress={handleOpenApiKeyHelp}
              style={styles.linkButton}>
              <Text style={styles.linkText}>Get a free key at aistudio.google.com/apikey</Text>
              <Ionicons name="open-outline" size={14} color={theme.colors.primary} />
            </Pressable>

            {feedback ? (
              <View
                style={[
                  styles.feedbackBox,
                  feedback.type === 'success' ? styles.successBox : styles.errorBox,
                ]}>
                <Ionicons
                  name={
                    feedback.type === 'success'
                      ? 'checkmark-circle-outline'
                      : 'alert-circle-outline'
                  }
                  size={18}
                  color={feedback.type === 'success' ? theme.colors.success : theme.colors.error}
                />
                <Text
                  style={[
                    styles.feedbackText,
                    feedback.type === 'success' ? styles.successText : styles.errorText,
                  ]}>
                  {feedback.message}
                </Text>
              </View>
            ) : null}

            <View style={styles.buttonRow}>
              <Button
                title="Save"
                loading={saving}
                disabled={removing || testing || !secureAvailable}
                onPress={handleSaveKey}
                style={styles.flexButton}
              />
              <Button
                title="Remove key"
                variant="ghost"
                loading={removing}
                disabled={!hasSavedKey || saving || testing || !secureAvailable}
                onPress={handleRemoveKey}
                style={styles.flexButton}
              />
            </View>
          </Card>

          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Model</Text>
            <Text style={styles.sectionSubtitle}>
              Choose which Gemini model SpellWise uses.
            </Text>

            <View style={styles.modelList}>
              {GEMINI_MODELS.map((model) => {
                const isSelected = model === selectedModel;
                const isDefault = model === DEFAULT_GEMINI_MODEL;

                return (
                  <Pressable
                    key={model}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: isSelected }}
                    onPress={() => handleSelectModel(model)}
                    style={[styles.modelOption, isSelected && styles.modelOptionSelected]}>
                    <View style={styles.modelTextGroup}>
                      <View style={styles.modelTitleRow}>
                        <Text
                          style={[
                            styles.modelName,
                            isSelected && styles.modelNameSelected,
                          ]}>
                          {model}
                        </Text>
                        {isDefault ? (
                          <View style={styles.defaultBadge}>
                            <Text style={styles.defaultBadgeText}>Default</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.modelCaption}>
                        {isDefault ? 'Fast and lightweight for daily practice' : 'More detailed responses'}
                      </Text>
                    </View>

                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={22}
                      color={isSelected ? theme.colors.primary : theme.colors.muted}
                    />
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <Card style={styles.card}>
            <Text style={styles.sectionTitle}>Connection check</Text>
            <Text style={styles.sectionSubtitle}>
              Send a tiny test request to verify your key and selected model.
            </Text>

            <Button
              title="Test key"
              variant="ghost"
              fullWidth
              loading={testing}
              disabled={saving || removing || (!apiKeyInput.trim() && !hasSavedKey)}
              leftIcon={
                <Ionicons name="flash-outline" size={18} color={theme.colors.primaryDark} />
              }
              onPress={handleTestKey}
            />

            {testFeedback ? (
              <View
                style={[
                  styles.feedbackBox,
                  styles.testFeedback,
                  testFeedback.type === 'success' ? styles.successBox : styles.errorBox,
                ]}>
                <Ionicons
                  name={
                    testFeedback.type === 'success'
                      ? 'checkmark-circle-outline'
                      : 'alert-circle-outline'
                  }
                  size={18}
                  color={
                    testFeedback.type === 'success' ? theme.colors.success : theme.colors.error
                  }
                />
                <Text
                  style={[
                    styles.feedbackText,
                    testFeedback.type === 'success' ? styles.successText : styles.errorText,
                  ]}>
                  {testFeedback.message}
                </Text>
              </View>
            ) : null}
          </Card>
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
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  card: {
    padding: theme.spacing.lg,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  sectionTitle: {
    ...theme.typography.subheading,
    fontFamily: theme.fonts.semiBold,
  },
  sectionSubtitle: {
    ...theme.typography.caption,
    marginTop: theme.spacing.xs,
    marginBottom: theme.spacing.md,
  },
  statusBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.md,
    borderWidth: 1,
  },
  statusSaved: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.success,
  },
  statusEmpty: {
    backgroundColor: theme.colors.background,
    borderColor: theme.colors.border,
  },
  statusText: {
    fontFamily: theme.fonts.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  statusTextSaved: {
    color: theme.colors.success,
  },
  statusTextEmpty: {
    color: theme.colors.muted,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.md,
    paddingLeft: theme.spacing.md,
    paddingRight: theme.spacing.xs,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    color: theme.colors.text,
    paddingVertical: theme.spacing.sm,
  },
  eyeButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  privacyNote: {
    ...theme.typography.caption,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.md,
    alignSelf: 'flex-start',
  },
  linkText: {
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    color: theme.colors.primary,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  flexButton: {
    flex: 1,
  },
  feedbackBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    backgroundColor: theme.colors.background,
    marginBottom: theme.spacing.sm,
  },
  testFeedback: {
    marginTop: theme.spacing.md,
    marginBottom: 0,
  },
  successBox: {
    borderColor: theme.colors.success,
  },
  errorBox: {
    borderColor: theme.colors.error,
  },
  feedbackText: {
    flex: 1,
    fontFamily: theme.fonts.medium,
    fontSize: 13,
    lineHeight: 18,
  },
  successText: {
    color: theme.colors.success,
  },
  errorText: {
    color: theme.colors.error,
  },
  modelList: {
    gap: theme.spacing.sm,
  },
  modelOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.background,
  },
  modelOptionSelected: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surface,
  },
  modelTextGroup: {
    flex: 1,
    marginRight: theme.spacing.md,
  },
  modelTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  modelName: {
    fontFamily: theme.fonts.semiBold,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.text,
  },
  modelNameSelected: {
    color: theme.colors.primaryDark,
  },
  defaultBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.background,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  defaultBadgeText: {
    fontFamily: theme.fonts.medium,
    fontSize: 11,
    lineHeight: 14,
    color: theme.colors.primary,
  },
  modelCaption: {
    ...theme.typography.caption,
    marginTop: theme.spacing.xs,
  },
});
