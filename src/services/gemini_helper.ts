import { ThinkingLevel } from "@google/genai";
import { getConfiguredGeminiClients, isGeminiAuthError, isGeminiQuotaError, markGeminiKeyExhausted } from "./llm_service";

const MODELS = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];

export interface GeminiCallResult {
  text: string;
  sources: { title: string; url: string }[];
}

export function geminiConfigured(): boolean {
  return Boolean((process.env.GEMINI_API_KEY || "").trim() || (process.env.GEMINI_API_KEY1 || "").trim());
}

/**
 * Calls Gemini with key + model failover.
 * - `search: true` enables Google Search grounding (cannot be combined with a JSON schema).
 * - `schema` requests structured JSON output.
 * Returns null when no key/model succeeds.
 */
export async function callGemini(
  contents: any,
  opts: { search?: boolean; schema?: any; label?: string } = {}
): Promise<GeminiCallResult | null> {
  if (!geminiConfigured()) return null;
  const label = opts.label || "Gemini";
  for (const key of getConfiguredGeminiClients()) {
    let quota = false;
    for (const model of MODELS) {
      try {
        const config: any = {};
        if (opts.search) config.tools = [{ googleSearch: {} }];
        if (opts.schema) {
          config.responseMimeType = "application/json";
          config.responseSchema = opts.schema;
        }
        if (model.startsWith("gemini-4-") && !opts.search) config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        const res = await key.client.models.generateContent({ model, contents, config });
        const text = (res.text || "").trim();
        if (!text) continue;
        const sources: { title: string; url: string }[] = [];
        const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(chunks)) {
          const seen = new Set<string>();
          chunks.forEach((c: any) => {
            const url = c.web?.uri;
            if (url && !seen.has(url)) {
              seen.add(url);
              sources.push({ title: c.web?.title || url, url });
            }
          });
        }
        return { text, sources };
      } catch (err: any) {
        if (isGeminiAuthError(err)) {
          markGeminiKeyExhausted(key.name);
          break;
        }
        if (isGeminiQuotaError(err)) {
          quota = true;
          if (opts.search) break; // search quota is per key
          continue;
        }
        console.warn(`[${label}] ${key.name}/${model}:`, err?.message || err);
      }
    }
    if (quota) markGeminiKeyExhausted(key.name);
  }
  return null;
}

export function safeJsonParse<T>(text: string, fallback: T): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (m) {
      try {
        return JSON.parse(m[1]) as T;
      } catch {
        /* ignore */
      }
    }
    return fallback;
  }
}
