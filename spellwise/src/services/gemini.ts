import type { GeminiModel } from './settings';

export interface GeminiTestResult {
  ok: boolean;
  message: string;
}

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

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

  try {
    const response = await fetch(endpoint, {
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

    let apiMessage = '';
    try {
      const data = (await response.json()) as { error?: { message?: string } };
      apiMessage = data?.error?.message?.trim() ?? '';
    } catch {
      apiMessage = '';
    }

    if (response.status === 400 || response.status === 401 || response.status === 403) {
      return {
        ok: false,
        message: apiMessage || 'Invalid API key or permission denied. Double-check your key.',
      };
    }

    if (response.status === 404) {
      return {
        ok: false,
        message: `Model "${model}" was not found or is unavailable for this key.`,
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        message: 'Rate limit reached. Please wait a moment and try again.',
      };
    }

    return {
      ok: false,
      message: apiMessage || `Request failed with status ${response.status}.`,
    };
  } catch {
    return {
      ok: false,
      message: 'Network error. Check your internet connection and try again.',
    };
  }
}
