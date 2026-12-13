import type { ChatMessage, ChatPersona } from './chat';
import { getGeminiApiKey, getSelectedModel, type GeminiModel } from './settings';

const GEMINI_API_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Shape returned by checkWord() after validating the JSON response from Gemini.
 */
export interface WordCheckResult {
  corrected: string;
  syllables: string[];
  meaning: string;
  example: string;
  tip: string;
  wasCorrect: boolean;
}

/**
 * Result returned by testGeminiApiKey() for the Profile tab connection check.
 */
export interface GeminiTestResult {
  ok: boolean;
  message: string;
}

// OpenAPI-style schema passed to Gemini so it always returns matching JSON.
const WORD_CHECK_SCHEMA = {
  type: 'OBJECT',
  properties: {
    corrected: {
      type: 'STRING',
      description: 'The most likely correctly spelled English word.',
    },
    syllables: {
      type: 'ARRAY',
      items: { type: 'STRING' },
      description: 'Syllables that join back to the corrected word exactly.',
    },
    meaning: {
      type: 'STRING',
      description: 'One simple sentence in easy English.',
    },
    example: {
      type: 'STRING',
      description: 'One short example sentence using the corrected word.',
    },
    tip: {
      type: 'STRING',
      description: 'One short memory trick to remember the spelling.',
    },
    wasCorrect: {
      type: 'BOOLEAN',
      description: 'True if the input word was already spelled correctly.',
    },
  },
  required: ['corrected', 'syllables', 'meaning', 'example', 'tip', 'wasCorrect'],
};

/**
 * Build the prompt instructing Gemini on spelling correction and output rules.
 */
function buildWordPrompt(word: string): string {
  return [
    `Check this English word: "${word}"`,
    '',
    'Rules:',
    '- Input may be a misspelled word or a phone-typed word. Return the most likely correct English word.',
    '- syllables must join back to the corrected word exactly (example: pro, cras, ti, na, tion).',
    '- meaning: one simple sentence in easy English.',
    '- example: one short sentence using the corrected word.',
    '- tip: one short memory trick for the spelling.',
    '- wasCorrect: true only if the input already matches the corrected spelling.',
  ].join('\n');
}

/**
 * Helper to fetch with a 15-second timeout using AbortController.
 */
async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timerId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timerId);
  }
}

/**
 * Turn HTTP error statuses into clear, user-friendly messages.
 * Never includes or logs the API key.
 */
async function getHttpErrorMessage(response: Response, model: string): Promise<string> {
  let apiMessage = '';

  try {
    const data = (await response.json()) as { error?: { message?: string } };
    apiMessage = data?.error?.message?.trim() ?? '';
  } catch {
    apiMessage = '';
  }

  if (response.status === 400 || response.status === 401 || response.status === 403) {
    return apiMessage || 'Your Gemini API key appears invalid or lacks permission.';
  }

  if (response.status === 404) {
    return `Wrong model name: "${model}" was not found or is unavailable.`;
  }

  if (response.status === 429) {
    return 'API limit reached. Please wait a moment and try again.';
  }

  return apiMessage || `Request failed with status ${response.status}.`;
}

/**
 * Validate the parsed JSON object from Gemini before returning it to the UI.
 */
function parseAndValidateWordResult(rawText: string, originalInput: string): WordCheckResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Gemini returned invalid JSON. Please try again.');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Gemini returned an unexpected response format.');
  }

  const data = parsed as Record<string, unknown>;

  if (typeof data.corrected !== 'string' || !data.corrected.trim()) {
    throw new Error('Response is missing the corrected word.');
  }
  if (!Array.isArray(data.syllables) || !data.syllables.every((item) => typeof item === 'string')) {
    throw new Error('Response is missing valid syllables.');
  }
  if (typeof data.meaning !== 'string' || !data.meaning.trim()) {
    throw new Error('Response is missing the meaning.');
  }
  if (typeof data.example !== 'string' || !data.example.trim()) {
    throw new Error('Response is missing the example sentence.');
  }
  if (typeof data.tip !== 'string' || !data.tip.trim()) {
    throw new Error('Response is missing the memory tip.');
  }
  if (typeof data.wasCorrect !== 'boolean') {
    throw new Error('Response is missing the spelling status.');
  }

  const corrected = data.corrected.trim();
  const cleanedSyllables = data.syllables.map((s) => s.trim()).filter((s) => s.length > 0);

  // Ensure syllables always join back to the corrected word exactly.
  const joinsExactly =
    cleanedSyllables.length > 0 &&
    cleanedSyllables.join('').toLowerCase() === corrected.toLowerCase();

  const syllables = joinsExactly ? cleanedSyllables : [corrected];

  // Double-check wasCorrect against the trimmed input.
  const wasCorrect =
    data.wasCorrect && originalInput.trim().toLowerCase() === corrected.toLowerCase();

  return {
    corrected,
    syllables,
    meaning: data.meaning.trim(),
    example: data.example.trim(),
    tip: data.tip.trim(),
    wasCorrect,
  };
}

/**
 * Extract the text content from Gemini's generateContent response envelope.
 */
function extractResponseText(payload: unknown): string {
  if (typeof payload !== 'object' || payload === null) {
    throw new Error('Gemini returned an empty response.');
  }

  const envelope = payload as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const text = envelope.candidates?.[0]?.content?.parts?.[0]?.text;
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Gemini did not return any text. Please try again.');
  }

  return text;
}

/**
 * Check a spelling word using Gemini REST API (plain fetch, no SDK).
 * Uses the API key stored securely in expo-secure-store and the selected model.
 */
export async function checkWord(input: string): Promise<WordCheckResult> {
  const word = input.trim();
  if (!word) {
    throw new Error('Please enter a word to check.');
  }

  const apiKey = await getGeminiApiKey();
  if (!apiKey) {
    throw new Error('No Gemini API key saved. Add your key in the Profile tab.');
  }

  const model = await getSelectedModel();
  const endpoint = `${GEMINI_API_BASE_URL}/${model}:generateContent`;

  let response: Response;
  try {
    response = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: buildWordPrompt(word) }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: WORD_CHECK_SCHEMA,
        },
      }),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out after 15 seconds. Please try again.');
    }
    throw new Error('No internet connection. Please check your network and try again.');
  }

  if (!response.ok) {
    const message = await getHttpErrorMessage(response, model);
    throw new Error(message);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error('Could not read the response from Gemini. Please try again.');
  }

  const text = extractResponseText(payload);
  return parseAndValidateWordResult(text, word);
}

export interface PersonaReply {
  reply: string;
  correction: string;
}

const PERSONA_REPLY_SCHEMA = {
  type: 'OBJECT',
  properties: {
    reply: {
      type: 'STRING',
      description: 'Short in-character reply to the user message (1-2 sentences).',
    },
    correction: {
      type: 'STRING',
      description:
        'If the user made a spelling or grammar mistake, a very short friendly fix (e.g. "recieve -> receive"). Empty string if none.',
    },
  },
  required: ['reply', 'correction'],
};

/**
 * Send a chat message to a persona using Gemini REST API.
 * Replies in character and optionally flags a short spelling fix.
 */
export async function chatWithPersona(
  persona: ChatPersona,
  history: ChatMessage[],
  userText: string,
): Promise<PersonaReply> {
  const trimmed = userText.trim();
  if (!trimmed) {
    throw new Error('Type a message first.');
  }

  const apiKey = await getGeminiApiKey();
  if (!apiKey) {
    throw new Error('No Gemini API key saved. Add your key in Profile.');
  }

  const model = await getSelectedModel();
  const endpoint = `${GEMINI_API_BASE_URL}/${model}:generateContent`;

  const recentTurns = history
    .slice(-8)
    .map((m) => `${m.sender === 'user' ? 'User' : persona.name}: ${m.text}`)
    .join('\n');

  const prompt = [
    `You are ${persona.name} (${persona.role}).`,
    `Style: ${persona.systemStyle}`,
    'Also notice if the user misspelled a word or made an obvious grammar slip.',
    'Keep "correction" empty "" if their message was fine, otherwise write one ultra-short note like: recieve -> receive.',
    '',
    recentTurns ? `Recent chat:\n${recentTurns}\n` : '',
    `User just sent: "${trimmed}"`,
  ].join('\n');

  let response: Response;
  try {
    response = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: PERSONA_REPLY_SCHEMA,
        },
      }),
    });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw new Error('No internet connection. Check your network and try again.');
  }

  if (!response.ok) {
    throw new Error(await getHttpErrorMessage(response, model));
  }

  const payload: unknown = await response.json();
  const rawText = extractResponseText(payload);

  try {
    const parsed = JSON.parse(rawText) as { reply?: unknown; correction?: unknown };
    if (typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
      throw new Error('Empty reply');
    }
    return {
      reply: parsed.reply.trim(),
      correction: typeof parsed.correction === 'string' ? parsed.correction.trim() : '',
    };
  } catch {
    throw new Error('Could not read reply. Please try again.');
  }
}

/**
 * Send a tiny request to confirm an API key and model work.
 * Sends the key only in the x-goog-api-key header, never in the URL.
 */
export async function testGeminiApiKey(
  apiKey: string,
  model: GeminiModel,
): Promise<GeminiTestResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return {
      ok: false,
      message: 'Enter and save a Gemini API key first.',
    };
  }

  const endpoint = `${GEMINI_API_BASE_URL}/${model}:generateContent`;

  try {
    const response = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': trimmedKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [{ text: 'Reply with OK' }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 8,
        },
      }),
    });

    if (response.ok) {
      return {
        ok: true,
        message: `Connected successfully using ${model}.`,
      };
    }

    const message = await getHttpErrorMessage(response, model);
    return {
      ok: false,
      message,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      return {
        ok: false,
        message: 'Request timed out after 15 seconds. Please try again.',
      };
    }
    return {
      ok: false,
      message: 'No internet connection. Check your network and try again.',
    };
  }
}
