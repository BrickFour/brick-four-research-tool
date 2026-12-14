// Saved finished reports (data/report_cache/<key>.json) so the same request within REPORT_CACHE_DAYS
// costs no AI credits, plus a guard so identical requests running at the same time share one AI run.
import fs from "fs";
import path from "path";
import crypto from "crypto";

const CACHE_DIR = path.join(process.cwd(), "data", "report_cache");

export interface ReportCacheParts {
  report_type: string;
  property_type: string;
  target_area: string;
  website_url?: string;
  /** Only set when the user asked for a past report date; today's reports share one key. */
  report_date?: string;
}

interface CacheEntry {
  key: string;
  params: ReportCacheParts;
  createdAt: number;
  report: any;
}

/** Days a saved report is reused (REPORT_CACHE_DAYS, default 7; 0 turns the cache off). */
export function reportCacheDays(): number {
  const n = Number(process.env.REPORT_CACHE_DAYS ?? 7);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Bump when the prompts change in a way that makes older saved reports wrong, so they are not reused.
 * v2: reports are confined to the selected asset class (no residential/commercial/industrial mixing).
 * v3: competitor section 14 adds source-ranked resale rate evidence.
 * v4: competitor section 15 adds the upcoming companies table.
 */
const REPORT_CACHE_VERSION = 4;

export function reportCacheKey(parts: ReportCacheParts): string {
  const normalized = {
    v: REPORT_CACHE_VERSION,
    report_type: parts.report_type,
    property_type: parts.property_type,
    target_area: parts.target_area.toLowerCase().replace(/\s+/g, " ").trim(),
    website_url: (parts.website_url || "").toLowerCase().trim().replace(/\/+$/, ""),
    report_date: parts.report_date || "",
  };
  return crypto.createHash("sha256").update(JSON.stringify(normalized)).digest("hex");
}

function fileFor(key: string): string {
  return path.join(CACHE_DIR, `${key}.json`);
}

/** Returns the saved report and when it was made, or null when missing / expired / cache disabled. */
export function getCachedReport(key: string): { report: any; createdAt: number } | null {
  const days = reportCacheDays();
  if (!days) return null;
  try {
    const entry = JSON.parse(fs.readFileSync(fileFor(key), "utf8")) as CacheEntry;
    if (!entry?.report || Date.now() - entry.createdAt > days * 86_400_000) return null;
    return { report: entry.report, createdAt: entry.createdAt };
  } catch {
    return null;
  }
}

export function saveCachedReport(key: string, params: ReportCacheParts, report: any): void {
  if (!reportCacheDays()) return;
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const entry: CacheEntry = { key, params, createdAt: Date.now(), report };
    const tmp = fileFor(key) + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(entry), "utf8");
    fs.renameSync(tmp, fileFor(key));
  } catch (err) {
    console.error("[Report Cache] Could not save report:", err);
  }
}

/** Deletes expired cache files. Cheap; called on startup and once a day. */
export function pruneReportCache(): void {
  const days = reportCacheDays();
  try {
    if (!fs.existsSync(CACHE_DIR)) return;
    for (const name of fs.readdirSync(CACHE_DIR)) {
      const file = path.join(CACHE_DIR, name);
      const ageMs = Date.now() - fs.statSync(file).mtimeMs;
      if (!days || ageMs > days * 86_400_000) fs.unlinkSync(file);
    }
  } catch (err) {
    console.error("[Report Cache] Prune failed:", err);
  }
}

const inFlight = new Map<string, Promise<any>>();

/**
 * Runs `produce` once per key at a time: a second identical request (double-click, second tab,
 * second user) waits for the running one instead of paying for another AI run.
 * Returns `joined: true` for callers that attached to a run started by someone else.
 */
export async function runOnce<T>(key: string, produce: () => Promise<T>): Promise<{ value: T; joined: boolean }> {
  const running = inFlight.get(key);
  if (running) return { value: await running, joined: true };
  const p = produce().finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return { value: await p, joined: false };
}
