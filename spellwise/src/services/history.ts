import AsyncStorage from '@react-native-async-storage/async-storage';

import type { WordCheckResult } from './gemini';

const HISTORY_STORAGE_KEY = 'spellwise_word_history';
export const MAX_HISTORY_ITEMS = 200;

export interface HistoryItem extends WordCheckResult {
  id: string;
  input: string;
  date: string;
  starred: boolean;
}

/**
 * Load saved history items from AsyncStorage (newest first).
 */
export async function getHistory(): Promise<HistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is HistoryItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as HistoryItem).id === 'string' &&
        typeof (item as HistoryItem).input === 'string' &&
        typeof (item as HistoryItem).corrected === 'string' &&
        Array.isArray((item as HistoryItem).syllables) &&
        typeof (item as HistoryItem).date === 'string',
    );
  } catch {
    return [];
  }
}

async function saveHistory(items: HistoryItem[]): Promise<void> {
  const capped = items.slice(0, MAX_HISTORY_ITEMS);
  await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(capped));
}

/**
 * Add a checked word to the top of history, capping total length at 200 items.
 */
export async function addHistoryItem(
  input: string,
  result: WordCheckResult,
): Promise<HistoryItem> {
  const current = await getHistory();
  const normalizedCorrected = result.corrected.trim().toLowerCase();

  // Keep starred status if the user previously starred this exact word.
  const existing = current.find(
    (item) => item.corrected.trim().toLowerCase() === normalizedCorrected,
  );

  const newItem: HistoryItem = {
    ...result,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    input: input.trim(),
    date: new Date().toISOString(),
    starred: existing?.starred ?? false,
  };

  // Remove duplicate of the same corrected word so the latest check sits at the top.
  const withoutDuplicate = current.filter(
    (item) => item.corrected.trim().toLowerCase() !== normalizedCorrected,
  );

  await saveHistory([newItem, ...withoutDuplicate]);
  return newItem;
}

/**
 * Toggle the starred ("My Words") flag on a history item.
 */
export async function toggleStarHistoryItem(id: string): Promise<HistoryItem[]> {
  const current = await getHistory();
  const updated = current.map((item) =>
    item.id === id ? { ...item, starred: !item.starred } : item,
  );
  await saveHistory(updated);
  return updated;
}

/**
 * Delete a single item from history.
 */
export async function deleteHistoryItem(id: string): Promise<HistoryItem[]> {
  const current = await getHistory();
  const updated = current.filter((item) => item.id !== id);
  await saveHistory(updated);
  return updated;
}

/**
 * Remove all saved history items.
 */
export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
}
