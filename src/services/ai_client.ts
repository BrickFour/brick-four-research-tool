import OpenAI from "openai";

/**
 * Central OpenAI access for the whole tool.
 *
 * - Keys: OPENAI_API_KEY (primary) and optional OPENAI_API_KEY1 (failover on quota / auth errors).
 * - Models: OPENAI_MODEL (default gpt-5.5) then OPENAI_FALLBACK_MODEL (default gpt-5.4-mini).
 *   Web-search research uses OPENAI_SEARCH_MODEL first (default gpt-5.4-mini) because it is ~2x faster.
 * - Uses the Responses API: `search: true` enables OpenAI's hosted web_search tool,
 *   `schema` requests JSON output following a JSON Schema.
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

export interface AiResult {
  text: string;
  sources: AiSource[];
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

function getOrCreateClient(apiKey: string): OpenAI {
  let client = clientCache.get(apiKey);
  if (!client) {
    client = new OpenAI({ apiKey, timeout: 10 * 60 * 1000, maxRetries: 1 });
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

export function buildQuotaErrorMessage(exhaustedKeyNames: string[]): string {
  const status = getAiKeyStatus();
  const unique = Array.from(new Set(exhaustedKeyNames));
  if (unique.length >= 2) {
    return `OpenAI API quota / rate limit reached on BOTH ${unique.join(" and ")}. Please check billing at platform.openai.com and try again.`;
  }
  if (unique.length === 1 && !status.secondarySet) {
    return `OpenAI API quota / rate limit reached on ${unique[0]}. Please check your billing and usage limits at platform.openai.com, or add a backup key as OPENAI_API_KEY1 in .env, then try again.`;
  }
  return "OpenAI API quota / rate limit reached. Please check your billing and usage limits at platform.openai.com and try again.";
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

  const res: any = await client.responses.create(body);
  return { text: (res.output_text || "").trim(), sources: extractSources(res) };
}

/**
 * Calls OpenAI with key + model failover. Returns null when nothing succeeds.
 * `onQuotaKey` is told about each key that hit a quota / rate limit.
 */
export async function generateWithFailover(
  req: AiRequest,
  opts: { label?: string; onQuotaKey?: (name: AiKeyName) => void } = {}
): Promise<AiResult | null> {
  if (!aiConfigured()) return null;
  const label = opts.label || "OpenAI";
  for (const key of getConfiguredAiClients()) {
    let quota = false;
    for (const model of req.search ? getSearchModels() : getModels()) {
      try {
        const res = await generateOnce(key.client, model, req);
        if (res.text) return res;
      } catch (err: any) {
        if (isAiAuthError(err)) {
          markAiKeyExhausted(key.name);
          console.log(`[${label}] ${key.name} rejected (auth) — trying next key if configured.`);
          break;
        }
        if (isAiQuotaError(err)) {
          quota = true;
          console.log(`[${label}] ${key.name} / ${model} quota or rate limit reached.`);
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
  opts: { search?: boolean; schema?: any; label?: string; system?: string } = {}
): Promise<AiResult | null> {
  return generateWithFailover(
    { contents, search: opts.search, schema: opts.schema, system: opts.system },
    { label: opts.label }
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
