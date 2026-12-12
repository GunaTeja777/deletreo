import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';

export const GEMINI_API_KEY_STORE = 'gemini_api_key';
const MODEL_STORAGE_KEY = 'spellwise_gemini_model';

export const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.7-flash'] as const;
export type GeminiModel = (typeof GEMINI_MODELS)[number];

export const DEFAULT_GEMINI_MODEL: GeminiModel = 'gemini-3.5-flash-lite';

export async function isSecureStoreAvailable(): Promise<boolean> {
  try {
    return await SecureStore.isAvailableAsync();
  } catch {
    return false;
  }
}

export async function getGeminiApiKey(): Promise<string | null> {
  const available = await isSecureStoreAvailable();
  if (!available) {
    return null;
  }
  return SecureStore.getItemAsync(GEMINI_API_KEY_STORE);
}

export async function setGeminiApiKey(apiKey: string): Promise<void> {
  const available = await isSecureStoreAvailable();
  if (!available) {
    throw new Error('Secure storage is not available on this device.');
  }
  await SecureStore.setItemAsync(GEMINI_API_KEY_STORE, apiKey.trim());
}

export async function removeGeminiApiKey(): Promise<void> {
  const available = await isSecureStoreAvailable();
  if (!available) {
    throw new Error('Secure storage is not available on this device.');
  }
  await SecureStore.deleteItemAsync(GEMINI_API_KEY_STORE);
}

export async function getSelectedModel(): Promise<GeminiModel> {
  try {
    const saved = await AsyncStorage.getItem(MODEL_STORAGE_KEY);
    if (saved === 'gemini-3.5-flash-lite' || saved === 'gemini-3.7-flash') {
      return saved;
    }
  } catch {
    // Fallback to default model on read failure
  }
  return DEFAULT_GEMINI_MODEL;
}

export async function setSelectedModel(model: GeminiModel): Promise<void> {
  await AsyncStorage.setItem(MODEL_STORAGE_KEY, model);
}
