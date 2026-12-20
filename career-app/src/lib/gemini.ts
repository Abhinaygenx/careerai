import { GoogleGenerativeAI, GenerationConfig } from '@google/generative-ai';

/**
 * Parses and retrieves all available Gemini API keys from environment variables.
 * Supports:
 * - GEMINI_API_KEYS="key1,key2,key3" (comma or semicolon separated)
 * - GEMINI_API_KEY_1, GEMINI_API_KEY_2, GEMINI_API_KEY_3, ...
 * - Fallback: GEMINI_API_KEY
 */
function isValidKey(k?: string): boolean {
  if (!k) return false;
  const trimmed = k.trim();
  return (
    trimmed.length > 8 &&
    !trimmed.includes('your_') &&
    !trimmed.toLowerCase().startsWith('key')
  );
}

export function getGeminiApiKeys(): string[] {
  const keys: string[] = [];

  // 1. Check GEMINI_API_KEYS (comma, space or newline delimited)
  if (process.env.GEMINI_API_KEYS) {
    const split = process.env.GEMINI_API_KEYS.split(/[,;\s\n]+/)
      .map((k) => k.trim())
      .filter((k) => isValidKey(k));
    keys.push(...split);
  }

  // 2. Check numbered keys: GEMINI_API_KEY_1, GEMINI_API_KEY_2, etc.
  for (let i = 1; i <= 20; i++) {
    const key = process.env[`GEMINI_API_KEY_${i}`];
    if (isValidKey(key)) {
      const trimmed = key!.trim();
      if (!keys.includes(trimmed)) {
        keys.push(trimmed);
      }
    }
  }

  // 3. Check default single key (also safely handle comma-separated values)
  if (process.env.GEMINI_API_KEY) {
    const split = process.env.GEMINI_API_KEY.split(/[,;\s\n]+/)
      .map((k) => k.trim())
      .filter((k) => isValidKey(k));
    for (const candidate of split) {
      if (!keys.includes(candidate)) {
        keys.push(candidate);
      }
    }
  }

  return keys;
}

// Global rotation state
interface KeyState {
  key: string;
  cooldownUntil: number; // timestamp in ms
}

class GeminiKeyManager {
  private keyStates: KeyState[] = [];
  private currentIndex = 0;

  private refreshKeys() {
    const availableKeys = getGeminiApiKeys();
    // Retain existing cooldown states if possible
    const newStates: KeyState[] = availableKeys.map((key) => {
      const existing = this.keyStates.find((s) => s.key === key);
      return existing || { key, cooldownUntil: 0 };
    });
    this.keyStates = newStates;
  }

  public getNextActiveKey(): { key: string; index: number } | null {
    this.refreshKeys();
    if (this.keyStates.length === 0) return null;

    const now = Date.now();
    const totalKeys = this.keyStates.length;

    // Search for a key not in cooldown starting from currentIndex
    for (let i = 0; i < totalKeys; i++) {
      const idx = (this.currentIndex + i) % totalKeys;
      const state = this.keyStates[idx];
      if (state.cooldownUntil <= now) {
        this.currentIndex = (idx + 1) % totalKeys;
        return { key: state.key, index: idx };
      }
    }

    // If all keys are in cooldown, pick the one that cools down the soonest
    let bestIdx = 0;
    let minCooldown = Infinity;
    this.keyStates.forEach((state, i) => {
      if (state.cooldownUntil < minCooldown) {
        minCooldown = state.cooldownUntil;
        bestIdx = i;
      }
    });

    this.currentIndex = (bestIdx + 1) % totalKeys;
    return { key: this.keyStates[bestIdx].key, index: bestIdx };
  }

  public markKeyQuotaExceeded(key: string, cooldownSeconds = 65) {
    const state = this.keyStates.find((s) => s.key === key);
    if (state) {
      state.cooldownUntil = Date.now() + cooldownSeconds * 1000;
      console.warn(
        `[GeminiKeyManager] Key ...${key.slice(-6)} hit rate limit/quota. Put on cooldown for ${cooldownSeconds}s.`
      );
    }
  }

  public getTotalKeysCount(): number {
    this.refreshKeys();
    return this.keyStates.length;
  }
}

export const geminiKeyManager = new GeminiKeyManager();

/**
 * Checks if an error is a rate limit or quota exhaustion error.
 */
function isRateLimitOrQuotaError(error: any): boolean {
  if (!error) return false;
  const str = String(error?.message || error?.statusText || error || '').toLowerCase();
  const status = error?.status || error?.statusCode || error?.response?.status;

  return (
    status === 429 ||
    status === 503 ||
    str.includes('429') ||
    str.includes('quota') ||
    str.includes('resource_exhausted') ||
    str.includes('rate limit') ||
    str.includes('too many requests') ||
    str.includes('exceeded your current quota') ||
    str.includes('token limit')
  );
}

export interface GeminiRequestOptions {
  prompt: string;
  systemInstruction?: string;
  model?: string; // defaults to GEMINI_MODEL env var or 'gemini-3.8-flash'
  temperature?: number;
  jsonMode?: boolean;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-lite-latest';
const MODEL_FALLBACK_CHAIN = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'];

/**
 * Executes a Gemini prompt with automatic multi-key failover and quota rotation.
 */
export async function executeGeminiWithFailover(options: GeminiRequestOptions): Promise<string> {
  const totalKeys = geminiKeyManager.getTotalKeysCount();

  if (totalKeys === 0) {
    throw new Error(
      'No valid Gemini API keys found. Please set GEMINI_API_KEYS (comma separated) or GEMINI_API_KEY in your .env.local file.'
    );
  }

  const modelName = options.model || DEFAULT_MODEL;
  let attempts = 0;
  const maxAttempts = Math.max(totalKeys * 2, 3);
  let lastError: any = null;

  while (attempts < maxAttempts) {
    attempts++;
    const keyInfo = geminiKeyManager.getNextActiveKey();
    if (!keyInfo) {
      throw new Error('No available Gemini API key.');
    }

    const { key, index } = keyInfo;

    try {
      const genAI = new GoogleGenerativeAI(key);
      const generationConfig: GenerationConfig = {
        temperature: options.temperature ?? 0.4,
      };

      if (options.jsonMode) {
        generationConfig.responseMimeType = 'application/json';
      }

      const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: options.systemInstruction,
        generationConfig,
      });

      const result = await model.generateContent(options.prompt);
      const response = await result.response;
      return response.text();
    } catch (err: any) {
      lastError = err;
      console.warn(
        `[GeminiFailover] Error with key index #${index + 1} (...${key.slice(-6)}): ${err.message}`
      );

      if (isRateLimitOrQuotaError(err)) {
        // Mark key in cooldown and immediately try next key
        geminiKeyManager.markKeyQuotaExceeded(key, 65);
        console.info(`[GeminiFailover] Automatically failing over to next available Gemini key...`);
        continue;
      }

      // If model not found, removed, or deprecated, fall back through live models
      const errMsg = String(err?.message || '').toLowerCase();
      if (
        errMsg.includes('not found') ||
        errMsg.includes('no longer available') ||
        errMsg.includes('unsupported model') ||
        errMsg.includes('404')
      ) {
        const currentIdx = MODEL_FALLBACK_CHAIN.indexOf(modelName);
        const nextModel =
          currentIdx === -1
            ? MODEL_FALLBACK_CHAIN[0]
            : MODEL_FALLBACK_CHAIN[currentIdx + 1];
        if (nextModel && nextModel !== modelName) {
          console.warn(`[GeminiFailover] Model ${modelName} unavailable, falling back to ${nextModel}`);
          return executeGeminiWithFailover({ ...options, model: nextModel });
        }
      }

      // If it's an invalid key, also cool it down and continue
      if (err?.message?.includes('API_KEY_INVALID') || err?.message?.includes('key not valid')) {
        geminiKeyManager.markKeyQuotaExceeded(key, 3600); // 1 hour
        continue;
      }

      // For other fatal errors, still try one more key if multiple exist
      if (totalKeys > 1 && attempts < totalKeys) {
        continue;
      }

      throw err;
    }
  }

  throw new Error(
    `All configured Gemini API keys exhausted their quotas or failed: ${lastError?.message || 'Rate limit'}`
  );
}

/**
 * Executes a Gemini request and parses the JSON response cleanly.
 */
export async function executeGeminiJson<T = any>(options: Omit<GeminiRequestOptions, 'jsonMode'>): Promise<T> {
  const rawText = await executeGeminiWithFailover({
    ...options,
    jsonMode: true,
  });

  try {
    // Strip possible markdown fences if returned
    const cleaned = rawText
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();

    return JSON.parse(cleaned) as T;
  } catch (parseError) {
    console.error('Failed to parse Gemini JSON output:', rawText);
    throw new Error('Gemini returned an invalid JSON response structure.');
  }
}

export interface GeminiVisionOcrOptions {
  base64Data: string;
  mimeType: string;
  model?: string;
}

/**
 * Extracts text from a scanned PDF or resume image using Gemini Multimodal Vision OCR
 * with automatic multi-key rotation and model fallback.
 */
export async function executeGeminiVisionOcr(options: GeminiVisionOcrOptions): Promise<string> {
  const totalKeys = geminiKeyManager.getTotalKeysCount();
  if (totalKeys === 0) {
    throw new Error('No valid Gemini API keys found for Vision OCR.');
  }

  const modelName = options.model || DEFAULT_MODEL;
  let attempts = 0;
  const maxAttempts = Math.max(totalKeys * 2, 3);
  let lastError: any = null;

  while (attempts < maxAttempts) {
    attempts++;
    const keyInfo = geminiKeyManager.getNextActiveKey();
    if (!keyInfo) throw new Error('No available Gemini API key.');
    const { key } = keyInfo;

    try {
      const genAI = new GoogleGenerativeAI(key);
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: { temperature: 0.05 },
      });

      const result = await model.generateContent([
        {
          text: 'Perform accurate OCR on this resume/CV document. Preserve reading order, section headings, bullet points, dates, contact info, email, phone, and links verbatim. Return ONLY the extracted plain text with no commentary or markdown fences.',
        },
        {
          inlineData: {
            mimeType: options.mimeType,
            data: options.base64Data,
          },
        },
      ]);

      return (await result.response).text().trim();
    } catch (err: any) {
      lastError = err;
      if (isRateLimitOrQuotaError(err)) {
        geminiKeyManager.markKeyQuotaExceeded(key, 65);
        continue;
      }
      const errMsg = String(err?.message || '').toLowerCase();
      if (
        errMsg.includes('not found') ||
        errMsg.includes('no longer available') ||
        errMsg.includes('unsupported model') ||
        errMsg.includes('404')
      ) {
        const currentIdx = MODEL_FALLBACK_CHAIN.indexOf(modelName);
        const nextModel =
          currentIdx === -1 ? MODEL_FALLBACK_CHAIN[0] : MODEL_FALLBACK_CHAIN[currentIdx + 1];
        if (nextModel && nextModel !== modelName) {
          return executeGeminiVisionOcr({ ...options, model: nextModel });
        }
      }
      if (totalKeys > 1 && attempts < totalKeys) continue;
      throw err;
    }
  }

  throw new Error(`Vision OCR failed across configured keys: ${lastError?.message || 'Unknown error'}`);
}
