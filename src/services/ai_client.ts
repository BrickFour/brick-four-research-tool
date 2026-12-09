import OpenAI from "openai";

/**
 * Central OpenAI access for the whole tool.
 *
 * - Keys: OPENAI_API_KEY (primary) and optional OPENAI_API_KEY1 (failover on quota / auth errors).
 * - Models: OPENAI_MODEL (default gpt-5.5) then OPENAI_FALLBACK_MODEL (default gpt-5.4-mini).
 *   Web-search research uses OPENAI_SEARCH_MODEL first (default gpt-5.4-mini) because it is ~2x faster.
 * - Cheap groundwork (auction extraction / summaries) uses OPENAI_CHEAP_MODEL first (default gpt-5.4-mini).
 * - Uses the Responses API: `search: true` enables OpenAI's hosted web_search tool,
 *   `schema` requests JSON output following a JSON Schema.
 * - Credit safety: the SDK never retries on its own (maxRetries 0), and a request that timed out is
 *   never re-sent, because OpenAI may already have billed it. Every call logs its token usage.
 */

// JSON Schema type names. Kept as `Type.X` so the existing schema definitions read the same.
export const Type = {
  OBJECT: "object",
  ARRAY: "array",
  STRING: "string",
  NUMBER: "number",
  INTEGER: "integer",
  BOOLEAN: "boolean",
} as const;

export type AiKeyName = "OPENAI_API_KEY" | "OPENAI_API_KEY1";

export interface AiKeyEntry {
  name: AiKeyName;
  client: OpenAI;
}

export interface AiSource {
  title: string;
  url: string;
}

export interface AiUsage {
  model: string;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningTokens: number;
  searchCalls: number;
}

export interface AiResult {
  text: string;
  sources: AiSource[];
  usage?: AiUsage;
  /** True when the reply was cut off by max_output_tokens (the text is then usually broken JSON). */
  truncated?: boolean;
}

/** Gemini-style message list ({ role, parts: [{ text } | { inlineData }] }) or a plain prompt string. */
export type AiContents =
  | string
  | Array<{ role?: string; parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> }>;

const clientCache = new Map<string, OpenAI>();
const exhaustedKeyCooldown = new Map<string, number>();
const KEY_COOLDOWN_MS = 2 * 60 * 1000;

export function getModels(): string[] {
  const primary = (process.env.OPENAI_MODEL || "gpt-5.5").trim();
  const fallback = (process.env.OPENAI_FALLBACK_MODEL || "gpt-5.4-mini").trim();
  return Array.from(new Set([primary, fallback].filter(Boolean)));
}

/** Models for web-search research: a fast model first (default gpt-5.4-mini), then the normal models as fallback. */
export function getSearchModels(): string[] {
  const search = (process.env.OPENAI_SEARCH_MODEL || "gpt-5.4-mini").trim();
  return Array.from(new Set([search, ...getModels()].filter(Boolean)));
}

/** Models for cheap groundwork (extraction, intent parsing, short summaries): a small model first, then the normal models. */
export function getCheapModels(): string[] {
  const cheap = (process.env.OPENAI_CHEAP_MODEL || "gpt-5.4-mini").trim();
  return Array.from(new Set([cheap, ...getModels()].filter(Boolean)));
}

function getOrCreateClient(apiKey: string): OpenAI {
  let client = clientCache.get(apiKey);
  if (!client) {
    // maxRetries 0: the SDK would otherwise silently re-send after timeouts / 5xx, and a request
    // that timed out may already have been fully billed. Retries are decided by our own code.
    client = new OpenAI({ apiKey, timeout: 10 * 60 * 1000, maxRetries: 0 });
    clientCache.set(apiKey, client);
  }
  return client;
}

export function aiConfigured(): boolean {
  return Boolean((process.env.OPENAI_API_KEY || "").trim() || (process.env.OPENAI_API_KEY1 || "").trim());
}

export function isAiQuotaError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    err?.status === 429 ||
    err?.code === "insufficient_quota" ||
    err?.code === "rate_limit_exceeded" ||
    msg.includes("429") ||
    msg.includes("quota") ||
    msg.includes("rate limit")
  );
}

/** Billing quota used up (insufficient_quota): waiting will not help. */
export function isAiBillingError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return err?.code === "insufficient_quota" || err?.error?.code === "insufficient_quota" || msg.includes("exceeded your current quota");
}

/**
 * Per-minute rate limit (requests or tokens per minute). The refused request is not billed,
 * so it is safe to wait and send it again.
 */
export function isAiRateLimitError(err: any): boolean {
  const is429 = err?.status === 429 || err?.code === "rate_limit_exceeded" || err?.error?.code === "rate_limit_exceeded";
  // A timeout is never treated as a rate limit, even if its message mentions one: it may already be billed.
  return is429 && !isAiBillingError(err) && !isAiTimeoutError(err);
}

/** The 429 kind for logs: "insufficient_quota", "rate_limit_exceeded", or the raw code. */
export function aiErrorCode(err: any): string {
  return String(err?.code || err?.error?.code || (isAiBillingError(err) ? "insufficient_quota" : err?.status || "error"));
}

/** How long OpenAI asked us to wait before retrying, in ms (null when it did not say). */
export function retryAfterMs(err: any): number | null {
  const h = err?.headers;
  const get = (k: string) => (typeof h?.get === "function" ? h.get(k) : h?.[k]);
  const ms = Number(get("retry-after-ms"));
  if (Number.isFinite(ms) && ms > 0) return ms;
  const s = Number(get("retry-after"));
  if (Number.isFinite(s) && s > 0) return s * 1000;
  // e.g. "Please try again in 6.5s" / "in 820ms" in the error message
  const m = String(err?.message || "").match(/try again in ([\d.]+)\s*(ms|s)\b/i);
  if (m) return Number(m[1]) * (m[2].toLowerCase() === "ms" ? 1 : 1000);
  return null;
}

/** Sleeps for the wait OpenAI asked for after a rate limit (default 15s, max 30s, plus a small buffer). */
export async function waitForRateLimit(err: any, label: string): Promise<void> {
  const wait = Math.min((retryAfterMs(err) ?? 15_000) + 500, 30_000);
  console.log(`[${label}] Rate limited (${aiErrorCode(err)}) — waiting ${(wait / 1000).toFixed(1)}s before retrying. A refused request is not billed.`);
  await new Promise((r) => setTimeout(r, wait));
}

export function isAiAuthError(err: any): boolean {
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    err?.status === 401 ||
    err?.status === 403 ||
    err?.code === "invalid_api_key" ||
    msg.includes("incorrect api key") ||
    msg.includes("invalid api key")
  );
}

/**
 * True when the request timed out or was aborted after it was sent. OpenAI may have processed
 * (and billed) it anyway, so it must NOT be re-sent to another model or key.
 */
export function isAiTimeoutError(err: any): boolean {
  const name = String(err?.name || err?.constructor?.name || "");
  const msg = String(err?.message || err || "").toLowerCase();
  return (
    name === "APIConnectionTimeoutError" ||
    name === "AbortError" ||
    err?.status === 408 ||
    err?.status === 504 ||
    msg.includes("timed out") ||
    msg.includes("timeout")
  );
}

/** Thrown instead of re-sending a timed-out request. */
export class AiTimeoutError extends Error {
  statusCode = 504;
  constructor(label: string) {
    super(`The AI request for ${label} took too long and was stopped. It was not retried automatically, to avoid paying twice. Please try again.`);
    this.name = "AiTimeoutError";
  }
}

/** True for errors where retrying the same request on another model makes sense (bad model name, unsupported param). */
function isModelOrParamError(err: any): boolean {
  return err?.status === 400 || err?.status === 404;
}

export function markAiKeyExhausted(keyName: string): void {
  exhaustedKeyCooldown.set(keyName, Date.now() + KEY_COOLDOWN_MS);
}

export function getAiKeyStatus() {
  const primary = (process.env.OPENAI_API_KEY || "").trim();
  const secondary = (process.env.OPENAI_API_KEY1 || "").trim();
  return {
    primarySet: Boolean(primary),
    secondarySet: Boolean(secondary),
    keysIdentical: Boolean(primary && secondary && primary === secondary),
  };
}

/** Configured keys in priority order; keys cooling down after a quota error go last. */
export function getConfiguredAiClients(): AiKeyEntry[] {
  const primary = (process.env.OPENAI_API_KEY || "").trim();
  const secondary = (process.env.OPENAI_API_KEY1 || "").trim();

  const entries: AiKeyEntry[] = [];
  if (primary) entries.push({ name: "OPENAI_API_KEY", client: getOrCreateClient(primary) });
  if (secondary && secondary !== primary) entries.push({ name: "OPENAI_API_KEY1", client: getOrCreateClient(secondary) });

  if (entries.length === 0) {
    throw new Error("OPENAI_API_KEY is not configured. Please add your OpenAI API key to the .env file and restart the server.");
  }

  const now = Date.now();
  const healthy = entries.filter((e) => (exhaustedKeyCooldown.get(e.name) || 0) <= now);
  const cooling = entries.filter((e) => (exhaustedKeyCooldown.get(e.name) || 0) > now);
  return [...healthy, ...cooling];
}

export function buildQuotaErrorMessage(exhaustedKeyNames: string[], kind: "billing" | "rate_limit" = "billing"): string {
  if (kind === "rate_limit") {
    return "The AI service is busy right now (OpenAI per-minute rate limit). Nothing was charged for the refused requests. Please wait a minute and try again.";
  }
  const status = getAiKeyStatus();
  const unique = Array.from(new Set(exhaustedKeyNames));
  if (unique.length >= 2) {
    return `OpenAI API quota reached on BOTH ${unique.join(" and ")}. Please check billing at platform.openai.com and try again.`;
  }
  if (unique.length === 1 && !status.secondarySet) {
    return `OpenAI API quota reached on ${unique[0]}. Please check your billing and usage limits at platform.openai.com, or add a backup key as OPENAI_API_KEY1 in .env, then try again.`;
  }
  return "OpenAI API quota reached. Please check your billing and usage limits at platform.openai.com and try again.";
}

function supportsReasoning(model: string): boolean {
  return /^(gpt-5|gpt-6|o\d)/i.test(model);
}

/** Converts Gemini-style contents into Responses API input. */
function toResponsesInput(contents: AiContents): any {
  if (typeof contents === "string") return contents;
  return contents.map((msg) => {
    const role = msg.role === "model" || msg.role === "assistant" ? "assistant" : "user";
    const hasFile = msg.parts.some((p) => p.inlineData);
    if (role === "assistant" || !hasFile) {
      return { role, content: msg.parts.map((p) => p.text || "").join("\n") };
    }
    let fileNo = 0;
    return {
      role,
      content: msg.parts.map((p) => {
        if (p.inlineData) {
          fileNo += 1;
          const ext = p.inlineData.mimeType === "application/pdf" ? "pdf" : "bin";
          return {
            type: "input_file",
            filename: `document-${fileNo}.${ext}`,
            file_data: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`,
          };
        }
        return { type: "input_text", text: p.text || "" };
      }),
    };
  });
}

function hostTitle(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/**
 * Collects web sources from a Responses API result:
 * first the url_citation annotations in the answer (these have page titles),
 * then every other page the web_search tool consulted (action.sources).
 */
function extractSources(res: any): AiSource[] {
  const seen = new Set<string>();
  const sources: AiSource[] = [];
  const add = (url: string, title?: string) => {
    if (!url || seen.has(url)) return;
    seen.add(url);
    sources.push({ title: title || hostTitle(url), url });
  };
  for (const item of res?.output || []) {
    if (item?.type !== "message") continue;
    for (const part of item.content || []) {
      for (const ann of part?.annotations || []) {
        if (ann?.type === "url_citation") add(ann.url, ann.title);
      }
    }
  }
  for (const item of res?.output || []) {
    if (item?.type !== "web_search_call") continue;
    for (const src of item.action?.sources || []) {
      if (src?.url) add(src.url, src.title);
    }
  }
  return sources;
}

export interface AiRequest {
  contents: AiContents;
  /** System instructions. */
  system?: string;
  /** Enable OpenAI hosted web search. */
  search?: boolean;
  /** How much page content web search pulls in: low is fastest. */
  searchContext?: "low" | "medium" | "high";
  /** JSON Schema for structured output (uses the `Type` constants above). */
  schema?: any;
  /** Strict mode: every field of the schema must be returned. Use for full reports. */
  strict?: boolean;
  /** Reasoning effort for reasoning models; defaults to "low" for speed. */
  effort?: "none" | "low" | "medium" | "high";
  /** Hard cap on output tokens (reasoning included). Omit for no cap. */
  maxOutputTokens?: number;
  /** Max web searches the model may run in this request (only with `search`). */
  maxSearchCalls?: number;
  /** Step name for the usage log, e.g. "report:research". */
  step?: string;
}

/**
 * Converts a schema to OpenAI strict-mode form: every object lists all of its
 * properties as required and disallows extra keys. Returns a new object.
 */
export function toStrictSchema(schema: any): any {
  if (Array.isArray(schema)) return schema.map(toStrictSchema);
  if (!schema || typeof schema !== "object") return schema;
  const out: any = {};
  for (const [k, v] of Object.entries(schema)) {
    out[k] = k === "properties"
      ? Object.fromEntries(Object.entries(v as any).map(([pk, pv]) => [pk, toStrictSchema(pv)]))
      : toStrictSchema(v);
  }
  if (out.type === "object") {
    out.properties = out.properties || {};
    out.required = Object.keys(out.properties);
    out.additionalProperties = false;
  }
  return out;
}

/**
 * Makes `value` match `schema`: missing objects/arrays/strings are filled with
 * empty values, and a single value where a list is expected is wrapped in a list.
 * Keeps any extra keys already present. Used so a partial AI reply can never crash the UI.
 */
export function fillFromSchema(schema: any, value: any): any {
  if (!schema || typeof schema !== "object") return value;
  switch (schema.type) {
    case "object": {
      const obj = value && typeof value === "object" && !Array.isArray(value) ? { ...value } : {};
      for (const [k, sub] of Object.entries(schema.properties || {})) obj[k] = fillFromSchema(sub, obj[k]);
      return obj;
    }
    case "array": {
      const arr = Array.isArray(value) ? value : value === undefined || value === null || value === "" ? [] : [value];
      return arr.map((item) => fillFromSchema(schema.items, item));
    }
    case "string":
      if (value === undefined || value === null) return "";
      return typeof value === "string" ? value : typeof value === "object" ? JSON.stringify(value) : String(value);
    case "number":
    case "integer":
      return value === undefined || value === null || value === "" ? 0 : value;
    case "boolean":
      return value === undefined || value === null ? false : value;
    default:
      return value;
  }
}

/** One request against one key + model. Throws the OpenAI error on failure. */
export async function generateOnce(client: OpenAI, model: string, req: AiRequest): Promise<AiResult> {
  const body: any = { model, input: toResponsesInput(req.contents) };
  if (req.system) body.instructions = req.system;
  if (req.search) {
    // "low" pulls less page content per search: ~40% faster research with a similar number of sources.
    const envContext = (process.env.OPENAI_SEARCH_CONTEXT || "").trim().toLowerCase();
    const searchContext = req.searchContext || (["low", "medium", "high"].includes(envContext) ? envContext : "low");
    body.tools = [{ type: "web_search", search_context_size: searchContext }];
    body.include = ["web_search_call.action.sources"];
  }
  if (req.schema) {
    // Strict mode makes OpenAI return every section/field of the schema (no silently skipped sections).
    body.text = req.strict
      ? { format: { type: "json_schema", name: "report", schema: toStrictSchema(req.schema), strict: true } }
      : { format: { type: "json_schema", name: "report", schema: req.schema, strict: false } };
  }
  if (supportsReasoning(model)) body.reasoning = { effort: req.effort || "low" };
  if (req.maxOutputTokens && req.maxOutputTokens > 0) body.max_output_tokens = Math.floor(req.maxOutputTokens);
  if (req.search && req.maxSearchCalls && req.maxSearchCalls > 0) body.max_tool_calls = Math.floor(req.maxSearchCalls);

  const started = Date.now();
  const res: any = await client.responses.create(body);
  const usage = readUsage(res, model);
  const truncated = res?.status === "incomplete" && res?.incomplete_details?.reason === "max_output_tokens";
  logUsage(req.step || "ai", usage, Date.now() - started, truncated);
  return { text: (res.output_text || "").trim(), sources: extractSources(res), usage, truncated };
}

function readUsage(res: any, model: string): AiUsage {
  const u = res?.usage || {};
  return {
    model: String(res?.model || model),
    inputTokens: Number(u.input_tokens) || 0,
    cachedInputTokens: Number(u.input_tokens_details?.cached_tokens) || 0,
    outputTokens: Number(u.output_tokens) || 0,
    reasoningTokens: Number(u.output_tokens_details?.reasoning_tokens) || 0,
    searchCalls: (res?.output || []).filter((o: any) => o?.type === "web_search_call").length,
  };
}

/** One line per AI call; `pm2 logs darpan | grep "\[AI usage\]"` shows where the credits go. */
function logUsage(step: string, u: AiUsage, ms: number, truncated: boolean): void {
  console.log(
    `[AI usage] step=${step} model=${u.model} in=${u.inputTokens} (cached=${u.cachedInputTokens}) ` +
      `out=${u.outputTokens} (reasoning=${u.reasoningTokens}) searches=${u.searchCalls} time=${(ms / 1000).toFixed(1)}s` +
      (truncated ? " TRUNCATED(max_output_tokens)" : "")
  );
}

/** Adds up usage across the calls of one report / job. */
export function sumUsage(list: Array<AiUsage | undefined>): Omit<AiUsage, "model"> & { calls: number } {
  const total = { calls: 0, inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, reasoningTokens: 0, searchCalls: 0 };
  for (const u of list) {
    if (!u) continue;
    total.calls += 1;
    total.inputTokens += u.inputTokens;
    total.cachedInputTokens += u.cachedInputTokens;
    total.outputTokens += u.outputTokens;
    total.reasoningTokens += u.reasoningTokens;
    total.searchCalls += u.searchCalls;
  }
  return total;
}

/** Reads a positive integer from the environment; 0 or blank means "no limit" (undefined). */
export function envLimit(name: string, fallback: number): number | undefined {
  const raw = (process.env[name] ?? "").trim();
  const n = raw === "" ? fallback : Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined;
}

/**
 * Calls OpenAI with key + model failover. Returns null when nothing succeeds.
 * `onQuotaKey` is told about each key that hit a quota / rate limit.
 */
export async function generateWithFailover(
  req: AiRequest,
  opts: { label?: string; onQuotaKey?: (name: AiKeyName) => void; models?: string[] } = {}
): Promise<AiResult | null> {
  if (!aiConfigured()) return null;
  const label = opts.label || "OpenAI";
  const models = opts.models || (req.search ? getSearchModels() : getModels());
  for (const key of getConfiguredAiClients()) {
    let quota = false;
    for (const model of models) {
      let rateLimitWaits = 0;
      try {
        for (;;) {
          try {
            const res = await generateOnce(key.client, model, { ...req, step: req.step || label });
            if (res.text) return res;
            break;
          } catch (err: any) {
            // A per-minute rate limit is not billed: wait once and send the same request again.
            if (isAiRateLimitError(err) && rateLimitWaits++ < 1) {
              await waitForRateLimit(err, label);
              continue;
            }
            throw err;
          }
        }
      } catch (err: any) {
        if (isAiTimeoutError(err)) {
          // May already be billed: do not re-send to another model or key.
          console.warn(`[${label}] ${key.name} / ${model} timed out — not retrying (it may already be charged).`);
          return null;
        }
        if (isAiAuthError(err)) {
          markAiKeyExhausted(key.name);
          console.log(`[${label}] ${key.name} rejected (auth) — trying next key if configured.`);
          break;
        }
        if (isAiQuotaError(err)) {
          quota = true;
          console.log(`[${label}] ${key.name} / ${model} quota or rate limit reached (${aiErrorCode(err)}).`);
          break; // quota is per key / org, not per model
        }
        // Bad model name / unsupported parameter or transient error: try the next model.
        console.warn(`[${label}] ${key.name} / ${model}${isModelOrParamError(err) ? " (model/param)" : ""}:`, err?.message || err);
      }
    }
    if (quota) {
      markAiKeyExhausted(key.name);
      opts.onQuotaKey?.(key.name);
    }
  }
  return null;
}

/** Shorthand used by the auction scraper and prospect research. */
export function callAI(
  contents: AiContents,
  opts: { search?: boolean; schema?: any; label?: string; system?: string; cheap?: boolean; maxSearchCalls?: number } = {}
): Promise<AiResult | null> {
  return generateWithFailover(
    { contents, search: opts.search, schema: opts.schema, system: opts.system, maxSearchCalls: opts.maxSearchCalls },
    { label: opts.label, models: opts.cheap && !opts.search ? getCheapModels() : undefined }
  );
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
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1)) as T;
      } catch {
        /* ignore */
      }
    }
    return fallback;
  }
}
