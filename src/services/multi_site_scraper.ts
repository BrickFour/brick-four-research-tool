// Multi-website bank auction scraping (SOP §2 "Prospect Sourcing").
// The analyst registers any number of auction websites / listing pages / PDF sale notices.
// Each is fetched server-side and run through an extraction cascade:
//   1. site adapter (known layouts, e.g. ForeclosureIndia)
//   2. schema.org JSON-LD
//   3. generic HTML table parser (header-keyword column mapping)
//   4. text heuristic around "Reserve Price" blocks
//   5. OpenAI extraction (HTML text or PDF) when the above yield weak results
// Every result keeps its source URL, listing reference, extraction method and date accessed.
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { AuctionResult, AuctionSource, SiteScrapeReport, AuctionScrapeResponse } from "../types";
import { fetchPage, htmlToText, stripTags, absoluteUrl, parseInrAmount, parseIndianDate, decodeEntities } from "./web_fetch_util";
import { parseForeclosureIndiaPage } from "./auction_service";
import { classifyPropertyCategory, extractBankName, sanitizeTitle, formatInr, formatCountdown } from "./auction_agent";
import { Type, callAI, aiConfigured, safeJsonParse } from "./ai_client";

// ---------------- source registry (persisted) ----------------

const DATA_DIR = path.join(process.cwd(), "data");
const SOURCES_FILE = path.join(DATA_DIR, "auction_sources.json");

const DEFAULT_SOURCES: Omit<AuctionSource, "id" | "addedAt">[] = [
  { label: "ForeclosureIndia — Pune", url: "https://foreclosureindia.com/bank-auctions/pune", enabled: true },
  { label: "ForeclosureIndia — Mumbai", url: "https://foreclosureindia.com/bank-auctions/mumbai", enabled: false },
  { label: "IBAPI (Indian Banks Auction Properties)", url: "https://ibapi.in/", enabled: false },
  { label: "eAuctionsIndia", url: "https://www.eauctionsindia.com/", enabled: false },
  { label: "BankEauctions", url: "https://www.bankeauctions.com/", enabled: false },
];

export function loadSources(): AuctionSource[] {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(SOURCES_FILE)) {
    const seeded = DEFAULT_SOURCES.map((s) => ({ ...s, id: crypto.randomUUID(), addedAt: new Date().toISOString() }));
    fs.writeFileSync(SOURCES_FILE, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
  try {
    const d = JSON.parse(fs.readFileSync(SOURCES_FILE, "utf8"));
    return Array.isArray(d) ? d : [];
  } catch {
    return [];
  }
}

export function saveSources(list: AuctionSource[]) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SOURCES_FILE, JSON.stringify(list, null, 2), "utf8");
}

export function addSource(url: string, label?: string): AuctionSource {
  const list = loadSources();
  const clean = url.trim();
  const existing = list.find((s) => s.url === clean);
  if (existing) return existing;
  let host = clean;
  try {
    host = new URL(clean).hostname.replace(/^www\./, "");
  } catch {
    /* keep raw */
  }
  const src: AuctionSource = { id: crypto.randomUUID(), label: label?.trim() || host, url: clean, enabled: true, addedAt: new Date().toISOString() };
  list.push(src);
  saveSources(list);
  return src;
}

export function updateSource(id: string, patch: Partial<AuctionSource>): AuctionSource | null {
  const list = loadSources();
  const s = list.find((x) => x.id === id);
  if (!s) return null;
  Object.assign(s, { label: patch.label ?? s.label, url: patch.url ?? s.url, enabled: patch.enabled ?? s.enabled });
  saveSources(list);
  return s;
}

export function removeSource(id: string): boolean {
  const list = loadSources();
  const next = list.filter((s) => s.id !== id);
  saveSources(next);
  return next.length !== list.length;
}

// ---------------- raw item model ----------------

interface RawItem {
  title: string;
  bank?: string;
  address?: string;
  city?: string;
  state?: string;
  reservePrice: number;
  emd?: number;
  auctionDate?: string;
  lastDateOfBid?: string;
  area?: string;
  possession?: string;
  listingReference?: string;
  detailUrl?: string;
  method: NonNullable<AuctionResult["extractionMethod"]>;
}

// ---------------- 1. site adapters ----------------

function foreclosureIndiaAdapter(html: string, pageUrl: string): RawItem[] {
  const cityFromPath = (pageUrl.match(/bank-auctions\/([^/?#]+)/i)?.[1] || "").replace(/-/g, " ");
  return parseForeclosureIndiaPage(html, cityFromPath && !/^\d+$/.test(cityFromPath) ? cityFromPath : "", false).map((i) => ({
    title: i.propertyDetails,
    bank: i.institutionName,
    address: i.locality && i.city && i.locality.toLowerCase() !== i.city.toLowerCase() ? `${i.locality}, ${i.city}` : i.city || i.locality,
    city: i.city,
    reservePrice: i.reservePriceInr,
    emd: i.emdInr || undefined,
    auctionDate: i.auctionDateIso,
    lastDateOfBid: i.applicationDeadline || undefined,
    listingReference: i.listingId,
    detailUrl: absoluteUrl(i.noticeUrl, pageUrl),
    method: "site-adapter",
  }));
}

const SITE_ADAPTERS: { match: RegExp; parse: (html: string, url: string) => RawItem[]; next?: (html: string, url: string) => string | undefined }[] = [
  {
    match: /foreclosureindia\.com/i,
    parse: foreclosureIndiaAdapter,
    // City pages paginate as /bank-auctions/<city>/<n>
    next: (_html, url) => {
      const m = url.match(/^(.*\/bank-auctions\/[^/?#]+)(?:\/(\d+))?\/?$/i);
      return m ? `${m[1]}/${(Number(m[2]) || 1) + 1}` : undefined;
    },
  },
];

// ---------------- 2. JSON-LD ----------------

function jsonLdItems(html: string, pageUrl: string): RawItem[] {
  const out: RawItem[] = [];
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
  const visit = (node: any) => {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (node["@graph"]) visit(node["@graph"]);
    if (node.itemListElement) visit(node.itemListElement.map((e: any) => e.item || e));
    const type = String(node["@type"] || "").toLowerCase();
    if (/(product|offer|realestatelisting|place|residence|house|apartment|event)/.test(type)) {
      const offer = Array.isArray(node.offers) ? node.offers[0] : node.offers;
      const price = Number(offer?.price || node.price || 0);
      const name = node.name || node.description;
      if (name && price > 0) {
        const addr = node.address || node.location?.address;
        out.push({
          title: String(name),
          address: typeof addr === "string" ? addr : [addr?.streetAddress, addr?.addressLocality, addr?.addressRegion].filter(Boolean).join(", "),
          city: addr?.addressLocality,
          state: addr?.addressRegion,
          reservePrice: price,
          auctionDate: parseIndianDate(String(node.startDate || offer?.availabilityStarts || "")),
          bank: node.seller?.name || offer?.seller?.name,
          detailUrl: node.url ? absoluteUrl(node.url, pageUrl) : undefined,
          method: "json-ld",
        });
      }
    }
  };
  blocks.forEach((b) => {
    try {
      visit(JSON.parse(decodeEntities(b[1].trim())));
    } catch {
      /* malformed JSON-LD */
    }
  });
  return out;
}

// ---------------- 3. generic tables ----------------

const COLUMN_KEYS: { key: keyof RawItem | "location"; re: RegExp }[] = [
  { key: "reservePrice", re: /reserve|price|\brp\b|base\s*value/i },
  { key: "emd", re: /\bemd\b|earnest/i },
  { key: "lastDateOfBid", re: /last\s*date|submission|bid\s*deadline|closing/i },
  { key: "auctionDate", re: /auction\s*date|date\s*of\s*(e-?)?auction|e-?auction\s*date|auction\s*on|^date$/i },
  { key: "bank", re: /bank|institution|lender|secured\s*creditor|seller/i },
  { key: "state", re: /^state$/i },
  { key: "location", re: /city|location|address|locality|district|place/i },
  { key: "area", re: /\barea\b|size|sq\.?\s*ft|sq\.?\s*m/i },
  { key: "possession", re: /possession/i },
  { key: "listingReference", re: /\bid\b|ref|listing|notice\s*no|property\s*no|sr\.?\s*no/i },
  { key: "title", re: /property|description|details|asset|title|type/i },
];

function tableItems(html: string, pageUrl: string): RawItem[] {
  const out: RawItem[] = [];
  for (const t of html.matchAll(/<table[\s\S]*?<\/table>/gi)) {
    const table = t[0];
    const rows = [...table.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((r) => r[0]);
    if (rows.length < 2) continue;
    const headerRow = rows.find((r) => /<th/i.test(r)) || rows[0];
    const headers = [...headerRow.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map((c) => stripTags(c[1]));
    const map = new Map<number, string>();
    headers.forEach((h, idx) => {
      const hit = COLUMN_KEYS.find((c) => c.re.test(h) && ![...map.values()].includes(c.key as string));
      if (hit) map.set(idx, hit.key as string);
    });
    const keys = [...map.values()];
    if (!keys.includes("reservePrice") || !(keys.includes("title") || keys.includes("location"))) continue;

    for (const row of rows) {
      if (row === headerRow) continue;
      const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => c[1]);
      if (cells.length < 2) continue;
      const rec: any = { method: "html-table" };
      cells.forEach((cell, idx) => {
        const k = map.get(idx);
        if (!k) return;
        const text = stripTags(cell);
        if (k === "reservePrice" || k === "emd") rec[k] = parseInrAmount(text);
        else if (k === "auctionDate" || k === "lastDateOfBid") rec[k] = parseIndianDate(text) || text;
        else if (k === "location") rec.address = text;
        else rec[k] = text;
      });
      const href = row.match(/href="([^"#][^"]*)"/i)?.[1];
      if (href && !/^javascript:/i.test(href)) rec.detailUrl = absoluteUrl(href, pageUrl);
      if (!rec.title) rec.title = rec.address || "Auction property";
      if (rec.reservePrice > 0) out.push(rec as RawItem);
    }
  }
  return out;
}

// ---------------- 4. text heuristic ----------------

const PROPERTY_WORDS = /(flat|apartment|plot|land|shop|office|building|shed|factory|godown|warehouse|house|bungalow|villa|unit|industrial|commercial|residential|gala|premises|survey|gat\s*no)/i;
const BANK_RE = /(state bank of india|sbi|punjab national bank|pnb|bank of baroda|canara bank|union bank of india|bank of india|central bank of india|indian bank|indian overseas bank|uco bank|bank of maharashtra|idbi bank|hdfc bank|icici bank|axis bank|kotak mahindra bank|federal bank|yes bank|[a-z ]+ co-?operative bank|[a-z ]+ arc\b|asset reconstruction[a-z ]*|[a-z ]+ housing finance|[a-z ]+ finance limited)/i;

function textItems(html: string): RawItem[] {
  const lines = htmlToText(html).split("\n");
  const out: RawItem[] = [];
  const seen = new Set<string>();
  lines.forEach((line, i) => {
    if (!/reserve\s*price/i.test(line)) return;
    const window = lines.slice(Math.max(0, i - 6), i + 7);
    const blockText = window.join(" | ");
    // Amount on the label line itself; otherwise the neighbouring line — but never an EMD line
    // (many card layouts print "₹ 33,50,000 / Reserve price / ₹ 3,35,000 EMD").
    const isEmdLine = (l: string) => /\bemd\b|earnest/i.test(l);
    const prev = lines[i - 1] || "";
    const next = lines[i + 1] || "";
    const price =
      parseInrAmount(line.replace(/.*reserve\s*price\s*[:\-]?/i, "")) ||
      (!isEmdLine(next) ? parseInrAmount(next) : 0) ||
      (!isEmdLine(prev) ? parseInrAmount(prev) : 0);
    if (price < 10000) return;
    const emdLine = window.find((l) => /\bemd\b|earnest/i.test(l)) || "";
    const dateLine = window.find((l) => /auction\s*(date|on)|date\s*of\s*auction/i.test(l)) || "";
    const auctionDate = parseIndianDate(dateLine) || parseIndianDate(blockText);
    const titleLine = window.slice(0, 7).reverse().find((l) => PROPERTY_WORDS.test(l) && l.length < 220 && !/reserve\s*price/i.test(l)) || "";
    const key = `${price}|${auctionDate}|${titleLine.slice(0, 30)}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({
      title: titleLine || "Bank auction property",
      bank: blockText.match(BANK_RE)?.[0],
      reservePrice: price,
      emd: parseInrAmount(emdLine.replace(/.*(emd|earnest money( deposit)?)\s*[:\-]?/i, "")),
      auctionDate,
      area: window.find((l) => /sq\.?\s*(ft|m|mt|yd)|acre|hectare|guntha/i.test(l))?.slice(0, 120),
      possession: window.find((l) => /possession/i.test(l))?.slice(0, 120),
      method: "text-heuristic",
    });
  });
  return out;
}

// ---------------- 5. AI extraction ----------------

const aiSchema = {
  type: Type.OBJECT,
  properties: {
    listings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          bank: { type: Type.STRING },
          address: { type: Type.STRING },
          city: { type: Type.STRING },
          state: { type: Type.STRING },
          reservePriceInr: { type: Type.NUMBER },
          emdInr: { type: Type.NUMBER },
          auctionDate: { type: Type.STRING },
          lastDateOfBid: { type: Type.STRING },
          area: { type: Type.STRING },
          possession: { type: Type.STRING },
          listingReference: { type: Type.STRING },
          detailUrl: { type: Type.STRING },
        },
        required: ["title", "reservePriceInr"],
      },
    },
  },
  required: ["listings"],
};

function collectLinks(html: string, pageUrl: string): string[] {
  const links: string[] = [];
  for (const m of html.matchAll(/<a[^>]+href="([^"#][^"]*)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (/^(javascript|mailto|tel):/i.test(m[1])) continue;
    const text = stripTags(m[2]).slice(0, 80);
    links.push(`${text} -> ${absoluteUrl(m[1], pageUrl)}`);
    if (links.length >= 300) break;
  }
  return links;
}

async function aiItems(page: { html?: string; bytes?: Buffer; url: string }): Promise<RawItem[]> {
  if (!aiConfigured()) return [];
  const instructions = `Extract every IMMOVABLE property auction listing (bank / SARFAESI / DRT / ARC / government e-auction) from this content.
Rules: use ONLY values present in the content — never invent. Skip vehicles, machinery, gold and other movables.
reservePriceInr and emdInr are rupee numbers (1 lakh = 100000, 1 crore = 10000000). Dates as YYYY-MM-DD.
detailUrl must be one of the provided links (or empty). Return {"listings": []} if none.`;
  let contents: any;
  const allowedLinks = new Set<string>();
  if (page.bytes) {
    contents = [{ role: "user", parts: [{ text: instructions + `\nSource: ${page.url}` }, { inlineData: { mimeType: "application/pdf", data: page.bytes.toString("base64") } }] }];
  } else if (page.html) {
    const text = htmlToText(page.html).slice(0, 40000);
    const links = collectLinks(page.html, page.url);
    links.forEach((l) => allowedLinks.add(l.split(" -> ").pop() || ""));
    contents = `${instructions}\nSource page: ${page.url}\n\nPAGE TEXT:\n${text}\n\nLINKS (text -> url):\n${links.join("\n")}`;
  } else return [];

  const res = await callAI(contents, { schema: aiSchema, label: "Auction AI Extraction", cheap: true });
  if (!res) return [];
  const parsed = safeJsonParse<{ listings: any[] }>(res.text, { listings: [] });
  return (parsed.listings || [])
    .filter((l) => l && l.title && Number(l.reservePriceInr) > 0)
    .map((l) => ({
      title: String(l.title),
      bank: l.bank || undefined,
      address: l.address || [l.city, l.state].filter(Boolean).join(", "),
      city: l.city,
      state: l.state,
      reservePrice: Math.round(Number(l.reservePriceInr)),
      emd: Number(l.emdInr) > 0 ? Math.round(Number(l.emdInr)) : undefined,
      auctionDate: parseIndianDate(String(l.auctionDate || "")) || undefined,
      lastDateOfBid: parseIndianDate(String(l.lastDateOfBid || "")) || undefined,
      area: l.area,
      possession: l.possession,
      listingReference: l.listingReference,
      detailUrl: l.detailUrl && (page.bytes || allowedLinks.has(l.detailUrl)) ? l.detailUrl : undefined,
      method: "ai-extraction" as const,
    }));
}

// ---------------- pagination ----------------

function findNextPage(html: string, pageUrl: string): string | undefined {
  const rel = html.match(/<a[^>]+rel=["']next["'][^>]*href=["']([^"']+)["']/i) || html.match(/<a[^>]+href=["']([^"']+)["'][^>]*rel=["']next["']/i);
  if (rel) return absoluteUrl(rel[1], pageUrl);
  const txt = [...html.matchAll(/<a[^>]+href=["']([^"'#]+)["'][^>]*>([\s\S]{0,40}?)<\/a>/gi)].find((m) => /^\s*(next|›|»|&raquo;|&gt;)\s*(page)?\s*$/i.test(stripTags(m[2])) || /^\s*next\b/i.test(stripTags(m[2])));
  return txt ? absoluteUrl(txt[1], pageUrl) : undefined;
}

// ---------------- normalisation ----------------

function toAuctionResult(raw: RawItem, site: AuctionSource, pageUrl: string, accessed: string): AuctionResult {
  const title = sanitizeTitle(raw.title).slice(0, 220);
  const bank = extractBankName(raw.bank || "", title);
  const category = classifyPropertyCategory(title, raw.address || "", "");
  const auctionDate = raw.auctionDate && /^\d{4}-\d{2}-\d{2}$/.test(raw.auctionDate) ? raw.auctionDate : "";
  const idSeed = `${site.url}|${raw.listingReference || ""}|${title}|${raw.reservePrice}|${auctionDate}`;
  return {
    id: `scr_${crypto.createHash("sha1").update(idSeed).digest("hex").slice(0, 14)}`,
    title,
    bankOrIssuer: bank,
    category,
    propertySubtype: category,
    address: raw.address || raw.city || "See notice",
    locality: raw.city,
    district: raw.city,
    state: raw.state,
    reservePriceInr: raw.reservePrice,
    reservePriceFormatted: formatInr(raw.reservePrice),
    emdInr: raw.emd || 0,
    emdFormatted: raw.emd ? formatInr(raw.emd) : "Check Notice",
    auctionDate: auctionDate || "",
    countdownText: auctionDate ? formatCountdown(auctionDate) : "Date TBD",
    source: "Scraped Website",
    noticeUrl: raw.detailUrl || pageUrl,
    description: `Scraped from ${site.label} via ${raw.method}${raw.lastDateOfBid ? ` • Bid deadline ${raw.lastDateOfBid}` : ""}`,
    sourceSite: site.label,
    sourceUrl: pageUrl,
    listingReference: raw.listingReference,
    dateAccessed: accessed,
    extractionMethod: raw.method,
    areaText: raw.area,
    possessionText: raw.possession,
    lastDateOfBid: raw.lastDateOfBid,
  };
}

const NON_REAL_ESTATE = /\b(vehicle|two wheeler|four wheeler|car\b|truck|bus\b|scooter|motorcycle|tractor|machinery|plant\s*&\s*machinery|equipment|gold|jewell?ery|shares|stocks|movables?|miscellaneous items|inventory|furniture|scrap)\b/i;

// ---------------- public API ----------------

export interface ScrapeOptions {
  maxPages?: number;
  useAI?: "auto" | "always" | "never";
  city?: string;
  category?: "All" | "Residential" | "Commercial" | "Industrial" | "Land";
  priceMin?: number;
  priceMax?: number;
  upcomingOnly?: boolean;
}

async function scrapeOne(site: AuctionSource, opts: ScrapeOptions): Promise<{ items: AuctionResult[]; report: SiteScrapeReport }> {
  const maxPages = Math.min(Math.max(opts.maxPages ?? 2, 1), 10);
  const useAI = opts.useAI ?? "auto";
  const accessed = new Date().toISOString().split("T")[0];
  const methods = new Set<string>();
  const items: AuctionResult[] = [];
  let pages = 0;
  let url: string | undefined = site.url;
  const visited = new Set<string>();
  let message = "";

  try {
    while (url && pages < maxPages && !visited.has(url)) {
      visited.add(url);
      const page = await fetchPage(url);
      pages++;
      if (page.status >= 400) {
        message = `HTTP ${page.status}${page.status === 403 ? " — site blocks automated access" : ""}`;
        break;
      }
      let raws: RawItem[] = [];
      if (page.bytes) {
        raws = useAI === "never" ? [] : await aiItems({ bytes: page.bytes, url: page.finalUrl });
        if (!raws.length) message = aiConfigured() ? "PDF notice: no listings extracted" : "PDF notice: AI extraction needs OPENAI_API_KEY";
      } else if (page.html) {
        const html = page.html;
        const adapter = SITE_ADAPTERS.find((a) => a.match.test(page.finalUrl));
        if (adapter) raws = adapter.parse(html, page.finalUrl);
        if (!raws.length) raws = jsonLdItems(html, page.finalUrl);
        if (!raws.length) raws = tableItems(html, page.finalUrl);
        if (!raws.length) raws = textItems(html);
        const weak = raws.length === 0 || raws.filter((r) => !r.auctionDate).length > raws.length / 2;
        if (useAI === "always" || (useAI === "auto" && weak && !adapter)) {
          const ai = await aiItems({ html, url: page.finalUrl });
          if (ai.length >= raws.length) raws = ai;
        }
        const textLen = htmlToText(html).length;
        if (!raws.length && textLen < 1500) message = "Page renders listings with JavaScript or requires login — no server-side data found. Try a direct listing/search-result URL or a PDF notice.";
        url = raws.length ? adapter?.next?.(html, page.finalUrl) || findNextPage(html, page.finalUrl) : undefined;
      } else {
        url = undefined;
      }
      raws.filter((r) => !NON_REAL_ESTATE.test(r.title)).forEach((r) => {
        methods.add(r.method);
        items.push(toAuctionResult(r, site, page.finalUrl, accessed));
      });
      if (page.bytes) break;
    }
  } catch (err: any) {
    message = err?.name === "AbortError" ? "Timed out" : err?.message || "Fetch failed";
  }

  const dedup = new Map<string, AuctionResult>();
  items.forEach((i) => dedup.set(i.id, i));
  const list = [...dedup.values()];
  return {
    items: list,
    report: {
      url: site.url,
      label: site.label,
      ok: list.length > 0,
      pagesFetched: pages,
      itemsFound: list.length,
      methods: [...methods],
      message: message || (list.length ? `Extracted ${list.length} listing(s)` : "No auction listings found on this page"),
    },
  };
}

export async function scrapeAuctionSites(sites: AuctionSource[], opts: ScrapeOptions = {}): Promise<AuctionScrapeResponse> {
  const results: AuctionResult[] = [];
  const reports: SiteScrapeReport[] = [];
  const queue = [...sites];
  const workers = Array.from({ length: Math.min(4, queue.length) }, async () => {
    while (queue.length) {
      const site = queue.shift()!;
      const { items, report } = await scrapeOne(site, opts);
      results.push(...items);
      reports.push(report);
    }
  });
  await Promise.all(workers);

  // record last status on persisted sources
  const stored = loadSources();
  let dirty = false;
  reports.forEach((r) => {
    const s = stored.find((x) => x.url === r.url);
    if (s) {
      s.lastScrapedAt = new Date().toISOString();
      s.lastStatus = r.message;
      s.lastCount = r.itemsFound;
      dirty = true;
    }
  });
  if (dirty) saveSources(stored);

  // cross-site de-duplication: same bank + price + date
  const seen = new Set<string>();
  let merged = results.filter((r) => {
    const k = `${r.bankOrIssuer.toLowerCase().slice(0, 10)}|${r.reservePriceInr}|${r.auctionDate}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });

  const today = new Date().toISOString().split("T")[0];
  if (opts.city?.trim()) {
    const c = opts.city.trim().toLowerCase();
    merged = merged.filter((r) => `${r.title} ${r.address} ${r.locality || ""} ${r.state || ""}`.toLowerCase().includes(c));
  }
  if (opts.category && opts.category !== "All") merged = merged.filter((r) => r.category === opts.category);
  if (opts.priceMin) merged = merged.filter((r) => r.reservePriceInr >= opts.priceMin!);
  if (opts.priceMax) merged = merged.filter((r) => r.reservePriceInr <= opts.priceMax!);
  if (opts.upcomingOnly) merged = merged.filter((r) => !r.auctionDate || r.auctionDate >= today);

  merged.sort((a, b) => {
    const au = a.auctionDate >= today ? 0 : 1;
    const bu = b.auctionDate >= today ? 0 : 1;
    if (au !== bu) return au - bu;
    return (a.auctionDate || "9999").localeCompare(b.auctionDate || "9999");
  });

  return { results: merged, reports, scrapedAt: new Date().toISOString() };
}
