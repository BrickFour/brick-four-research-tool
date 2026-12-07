import { AuctionResult } from "../types";

interface CacheItem<T> {
  data: T;
  expiry: number;
}

const BASE_URL = "https://indiapropertyregister.com/api/v1";

// Memory Caches with TTL
const statesCache = new Map<string, CacheItem<any>>();
const locationCache = new Map<string, CacheItem<any>>();
const auctionListCache = new Map<string, CacheItem<{ items: any[]; calls: number }>>();
const auctionDetailCache = new Map<string, CacheItem<any>>();

const TTL_24H = 24 * 60 * 60 * 1000;
const TTL_15M = 15 * 60 * 1000;
const TTL_6H = 6 * 60 * 60 * 1000;

export interface IPRLocationResolution {
  districtLgd?: string;
  stateLgd?: string;
  pincode?: string;
  districtName?: string;
  stateName?: string;
}

export interface IPRAuctionFetchResult {
  items: any[];
  registryCalls: number;
  estimatedCostInr: number;
  error?: string;
}

function getApiKey(): string {
  return process.env.INDIA_PROPERTY_REGISTER_API_KEY || "";
}

function getAuthHeaders(): Record<string, string> {
  const apiKey = getApiKey();
  return {
    "Authorization": `Bearer ${apiKey}`,
    "Content-Type": "application/json",
    "User-Agent": "aistudio-build",
  };
}

async function fetchWithRetry(url: string, options: RequestInit, retries = 1): Promise<Response> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeoutId);

    if ((res.status === 503 || res.status === 429) && retries > 0) {
      await new Promise((r) => setTimeout(r, 1200));
      return fetchWithRetry(url, options, retries - 1);
    }
    return res;
  } catch (err) {
    if (retries > 0) {
      await new Promise((r) => setTimeout(r, 1200));
      return fetchWithRetry(url, options, retries - 1);
    }
    throw err;
  }
}

/**
 * Fetch States from IPR API
 */
export async function fetchStates(): Promise<{ states: any[]; calls: number }> {
  const apiKey = getApiKey();
  if (!apiKey) {
    return { states: [], calls: 0 };
  }

  const cacheKey = "all_states";
  const cached = statesCache.get(cacheKey);
  if (cached && cached.expiry > Date.now()) {
    return { states: cached.data, calls: 0 };
  }

  try {
    const res = await fetchWithRetry(`${BASE_URL}/states`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (res.status === 401) {
      console.warn("[IPR API] 401 Unauthorized - Invalid API Key");
      return { states: [], calls: 0 };
    }
    if (res.status === 402) {
      console.warn("[IPR API] 402 Payment Required - Wallet Empty");
      return { states: [], calls: 0 };
    }
    if (!res.ok) {
      return { states: [], calls: 0 };
    }

    const data = await res.json();
    const states = Array.isArray(data) ? data : (data.states || data.data || []);
    statesCache.set(cacheKey, { data: states, expiry: Date.now() + TTL_24H });
    return { states, calls: 1 };
  } catch (err) {
    console.error("[IPR API] fetchStates error:", err);
    return { states: [], calls: 0 };
  }
}

/**
 * Resolve location text or pincode to district LGD / state LGD
 */
export async function resolveLocation(query: string): Promise<{ resolution?: IPRLocationResolution; calls: number }> {
  const apiKey = getApiKey();
  if (!apiKey || !query.trim()) {
    return { calls: 0 };
  }

  const cleanQuery = query.trim().toLowerCase();
  const cached = locationCache.get(cleanQuery);
  if (cached && cached.expiry > Date.now()) {
    return { resolution: cached.data, calls: 0 };
  }

  // Check pincode regex (6 digits)
  if (/^\d{6}$/.test(cleanQuery)) {
    const res: IPRLocationResolution = { pincode: cleanQuery };
    locationCache.set(cleanQuery, { data: res, expiry: Date.now() + TTL_24H });
    return { resolution: res, calls: 0 };
  }

  try {
    const res = await fetchWithRetry(`${BASE_URL}/search?q=${encodeURIComponent(cleanQuery)}`, {
      method: "GET",
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      return { calls: 0 };
    }

    const data = await res.json();
    // Parse result for district LGD code
    const item = Array.isArray(data) ? data[0] : (data.results?.[0] || data.data?.[0] || data);
    if (!item) {
      return { calls: 1 };
    }

    const resolution: IPRLocationResolution = {
      districtLgd: item.district_lgd || item.districtLgd || item.lgd_code || item.district_code,
      stateLgd: item.state_lgd || item.stateLgd || item.state_code,
      districtName: item.district_name || item.district,
      stateName: item.state_name || item.state,
      pincode: item.pincode,
    };

    locationCache.set(cleanQuery, { data: resolution, expiry: Date.now() + TTL_24H });
    return { resolution, calls: 1 };
  } catch (err) {
    console.error("[IPR API] resolveLocation error:", err);
    return { calls: 0 };
  }
}

/**
 * Fetch Auctions by pincode, district LGD, or state LGD
 */
export async function fetchAuctions(params: {
  pincode?: string;
  districtLgd?: string;
  stateLgd?: string;
  page?: number;
}): Promise<IPRAuctionFetchResult> {
  const apiKey = getApiKey();
  if (!apiKey) {
    console.warn("[IPR API] INDIA_PROPERTY_REGISTER_API_KEY is not configured. Returning empty registry results.");
    return { items: [], registryCalls: 0, estimatedCostInr: 0 };
  }

  const cacheKey = JSON.stringify(params);
  const cached = auctionListCache.get(cacheKey);
  if (cached && cached.expiry > Date.now()) {
    return {
      items: cached.data.items,
      registryCalls: cached.data.calls,
      estimatedCostInr: Number((cached.data.calls * 0.40).toFixed(2)),
    };
  }

  let totalCalls = 0;
  let allItems: any[] = [];
  let apiError: string | undefined;

  try {
    // Priority: 1. Pincode, 2. District, 3. State Paging
    if (params.pincode) {
      const url = `${BASE_URL}/auctions?pincode=${encodeURIComponent(params.pincode)}`;
      const res = await fetchWithRetry(url, { headers: getAuthHeaders() });
      if (res.status === 401) return { items: [], registryCalls: 0, estimatedCostInr: 0, error: "401: Invalid API Key" };
      if (res.status === 402) return { items: [], registryCalls: 0, estimatedCostInr: 0, error: "402: IPR API wallet empty. Please top up your account." };

      if (res.ok) {
        totalCalls++;
        const data = await res.json();
        allItems = Array.isArray(data) ? data : (data.auctions || data.data || []);
      }
    } else if (params.districtLgd) {
      const url = `${BASE_URL}/auctions?district=${encodeURIComponent(params.districtLgd)}`;
      const res = await fetchWithRetry(url, { headers: getAuthHeaders() });
      if (res.status === 401) return { items: [], registryCalls: 0, estimatedCostInr: 0, error: "401: Invalid API Key" };
      if (res.status === 402) return { items: [], registryCalls: 0, estimatedCostInr: 0, error: "402: IPR API wallet empty. Please top up your account." };

      if (res.ok) {
        totalCalls++;
        const data = await res.json();
        allItems = Array.isArray(data) ? data : (data.auctions || data.data || []);
      }
    } else if (params.stateLgd) {
      const maxPages = parseInt(process.env.AUCTION_MAX_PAGES || "3", 10);
      for (let p = 1; p <= maxPages; p++) {
        const url = `${BASE_URL}/auctions?state=${encodeURIComponent(params.stateLgd)}&page=${p}`;
        const res = await fetchWithRetry(url, { headers: getAuthHeaders() });
        if (res.status === 401) {
          apiError = "401: Invalid API Key";
          break;
        }
        if (res.status === 402) {
          apiError = "402: IPR API wallet empty. Please top up your account.";
          break;
        }

        if (res.ok) {
          totalCalls++;
          const data = await res.json();
          const pageItems = Array.isArray(data) ? data : (data.auctions || data.data || []);
          allItems.push(...pageItems);
          if (pageItems.length < 50) break; // no more pages
        } else {
          break;
        }
      }
    }

    auctionListCache.set(cacheKey, {
      data: { items: allItems, calls: totalCalls },
      expiry: Date.now() + TTL_15M,
    });

    return {
      items: allItems,
      registryCalls: totalCalls,
      estimatedCostInr: Number((totalCalls * 0.40).toFixed(2)),
      error: apiError,
    };
  } catch (err: any) {
    console.error("[IPR API] fetchAuctions error:", err);
    return {
      items: [],
      registryCalls: totalCalls,
      estimatedCostInr: Number((totalCalls * 0.40).toFixed(2)),
      error: err?.message || "Failed to fetch property auctions from registry.",
    };
  }
}

/**
 * Fetch detail for an auction ID with 6h cache and concurrency cap of 4
 */
export async function fetchAuctionDetail(id: string): Promise<{ detail: any; calls: number }> {
  const apiKey = getApiKey();
  if (!apiKey || !id) {
    return { detail: null, calls: 0 };
  }

  const cached = auctionDetailCache.get(id);
  if (cached && cached.expiry > Date.now()) {
    return { detail: cached.data, calls: 0 };
  }

  try {
    const res = await fetchWithRetry(`${BASE_URL}/auction/${encodeURIComponent(id)}`, {
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      return { detail: null, calls: 0 };
    }

    const data = await res.json();
    const detail = data.auction || data.data || data;
    auctionDetailCache.set(id, { data: detail, expiry: Date.now() + TTL_6H });
    return { detail, calls: 1 };
  } catch (err) {
    console.error(`[IPR API] fetchAuctionDetail error for ${id}:`, err);
    return { detail: null, calls: 0 };
  }
}

/**
 * Fetch details for top N items in parallel with concurrency cap of 4
 */
export async function enrichTopAuctionsWithDetail(
  items: any[],
  topLimit = 10
): Promise<{ enrichedItems: any[]; totalCalls: number }> {
  const targetItems = items.slice(0, topLimit);
  const remainingItems = items.slice(topLimit);

  let totalCalls = 0;
  const enriched: any[] = [];
  const concurrencyLimit = 4;

  for (let i = 0; i < targetItems.length; i += concurrencyLimit) {
    const batch = targetItems.slice(i, i + concurrencyLimit);
    const results = await Promise.all(
      batch.map(async (item) => {
        const id = item.id || item.auction_id;
        if (!id) return { item, calls: 0 };
        const { detail, calls } = await fetchAuctionDetail(id);
        return {
          item: detail ? { ...item, ...detail } : item,
          calls,
        };
      })
    );

    for (const r of results) {
      enriched.push(r.item);
      totalCalls += r.calls;
    }
  }

  return {
    enrichedItems: [...enriched, ...remainingItems],
    totalCalls,
  };
}

export interface LivePortalAuctionItem {
  listingId: string;
  institutionName: string;
  propertyDetails: string;
  locality: string;
  city: string;
  applicationDeadline: string;
  auctionDateIso: string;
  reservePriceInr: number;
  /** Earnest Money Deposit in rupees; 0 when the page does not show it. */
  emdInr: number;
  noticeUrl: string;
  isExactLocalityMatch: boolean;
}

const livePortalCache = new Map<string, CacheItem<LivePortalAuctionItem[]>>();

const CITY_SLUG_ALIASES: Record<string, string> = {
  bangalore: "bengaluru",
  bombay: "mumbai",
  calcutta: "kolkata",
  madras: "chennai",
  gurgaon: "gurugram",
  baroda: "vadodara",
  poona: "pune",
  "new delhi": "delhi",
  "delhi ncr": "delhi",
  cochin: "kochi",
  trivandrum: "thiruvananthapuram",
  mysore: "mysuru",
  mangalore: "mangaluru",
  belgaum: "belagavi",
};

function toSlug(input: string): string {
  const cleaned = input.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, " ").trim();
  const mapped = CITY_SLUG_ALIASES[cleaned] || cleaned;
  return mapped.replace(/\s+/g, "-");
}

function parseDdmmyyyyToIso(dateStr: string): string {
  const m = dateStr.trim().match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (!m) return dateStr.trim();
  const dd = m[1].padStart(2, "0");
  const mm = m[2].padStart(2, "0");
  const yyyy = m[3];
  return `${yyyy}-${mm}-${dd}`;
}

function decodeText(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const NON_REAL_ESTATE_PATTERN = /\b(vehicle|wheeler|car|truck|bus|scooter|motorcycle|bike|auto rickshaw|tractor|machinery|plant\s*&\s*machinery|equipment|gold|jewellery|shares|stocks|movables?)\b/i;

const MONTHS: Record<string, string> = { jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06", jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12" };

/** "24 Dec 2026" -> "2026-12-24" (returns "" when unparseable). */
function parseDayMonYearToIso(text: string): string {
  const m = text.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*\.?\s+(\d{4})/);
  if (!m) return "";
  const mm = MONTHS[m[2].toLowerCase()];
  return mm ? `${m[3]}-${mm}-${m[1].padStart(2, "0")}` : "";
}

function rupeesToNumber(text: string): number {
  return Number((text || "").replace(/[^\d.]/g, "")) || 0;
}

/**
 * Current ForeclosureIndia layout (2026): each listing is an <li> card —
 *   <a href=".../auction/<city>/<id>">Flat in Anekal<span class="sr-only"> listing 2496389</span></a>
 *   <p>Canara Bank</p>
 *   <p>Auction 24 Dec 2026, 10:30 am | Apply by 23 Dec 2026</p>
 *   <p>₹ 33,50,000</p><p>Reserve price</p>
 *   <p><span>₹ 3,35,000</span> EMD</p>
 * Note the amount comes BEFORE its "Reserve price" label, and the EMD follows it.
 */
function parseForeclosureIndiaCards(html: string, expectedCity: string, isExactLocalityMatch: boolean): LivePortalAuctionItem[] {
  const results: LivePortalAuctionItem[] = [];
  const seen = new Set<string>();
  for (const cardMatch of html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)) {
    const card = cardMatch[1];
    const link = card.match(/<a[^>]+href="([^"]*\/auction\/([^/"]+)\/(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/i);
    if (!link) continue;
    const noticeUrl = link[1].trim();
    const citySlug = link[2].replace(/-/g, " ");
    const listingId = link[3];
    if (seen.has(listingId)) continue;

    const propertyDetails = decodeText(link[4].replace(/<span[^>]*sr-only[^>]*>[\s\S]*?<\/span>/gi, ""));
    if (!propertyDetails || NON_REAL_ESTATE_PATTERN.test(propertyDetails)) continue;

    // Text of each <p>, in order, after the title.
    const afterTitle = card.slice(card.indexOf(link[0]) + link[0].length);
    const paras = [...afterTitle.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map((p) => decodeText(p[1]));

    const reserveIdx = paras.findIndex((p) => /reserve\s*price/i.test(p));
    let reservePriceInr = 0;
    if (reserveIdx >= 0) {
      // Amount on the label line itself, otherwise the line just before the label.
      reservePriceInr = rupeesToNumber(paras[reserveIdx].replace(/reserve\s*price/i, ""));
      if (!reservePriceInr && reserveIdx > 0) reservePriceInr = rupeesToNumber(paras[reserveIdx - 1]);
    }
    if (!reservePriceInr) {
      const firstAmount = paras.find((p) => /₹/.test(p) && !/\bemd\b/i.test(p));
      reservePriceInr = rupeesToNumber(firstAmount || "");
    }
    if (!reservePriceInr) continue;

    const emdPara = paras.find((p) => /\bemd\b|earnest/i.test(p)) || "";
    const emdInr = rupeesToNumber(emdPara.replace(/\bemd\b|earnest money( deposit)?/gi, ""));

    const datePara = paras.find((p) => /auction\s+\d/i.test(p) || /apply\s+by/i.test(p)) || "";
    const auctionDateIso = parseDayMonYearToIso(datePara.match(/auction\s+([^|]+)/i)?.[1] || "");
    const applicationDeadline = parseDayMonYearToIso(datePara.match(/apply\s+by\s+([^|]+)/i)?.[1] || "");

    // The institution is the first <p> that is not a date / amount / label line.
    const institutionName =
      paras.find((p) => p && !/₹|reserve\s*price|\bemd\b|auction\s+\d|apply\s+by/i.test(p)) || "";

    const rowCity = expectedCity || citySlug;
    const inMatch = propertyDetails.match(/\bin\s+(.+)$/i);
    const locality = inMatch ? inMatch[1].trim() : rowCity;

    seen.add(listingId);
    results.push({
      listingId,
      institutionName,
      propertyDetails,
      locality,
      city: rowCity,
      applicationDeadline,
      auctionDateIso,
      reservePriceInr,
      emdInr,
      noticeUrl,
      isExactLocalityMatch,
    });
  }
  return results;
}

export function parseForeclosureIndiaPage(
  html: string,
  expectedCity: string,
  isExactLocalityMatch: boolean
): LivePortalAuctionItem[] {
  const cards = parseForeclosureIndiaCards(html, expectedCity, isExactLocalityMatch);
  if (cards.length > 0) return cards;

  // Legacy table layout.
  const theadRaw = html.match(/<thead[\s\S]*?<\/thead>/i)?.[0] || "";
  const theadText = decodeText(theadRaw).toLowerCase();

  // ForeclosureIndia renders a "City" column on its unmatched All-India homepage fallback.
  // Reject pages that fell back to the generic All-India list unless rows explicitly match expectedCity.
  const isUnmatchedAllIndiaFallback = theadText.includes("city");
  const expectedCityLower = expectedCity.trim().toLowerCase();

  const rows = [...html.matchAll(/<tr[^>]*class="top aligned"[^>]*>([\s\S]*?)<\/tr>/gi)];
  const results: LivePortalAuctionItem[] = [];

  for (const rowMatch of rows) {
    const rowHtml = rowMatch[1];
    const tds = [...rowHtml.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((t) => decodeText(t[1]));
    const hrefMatch = rowHtml.match(/href="([^"]+)"/i);
    const noticeUrl = hrefMatch ? hrefMatch[1].trim() : "";

    if (tds.length < 6 || !noticeUrl) continue;

    const listingId = tds[0];
    const institutionName = tds[1];
    const propertyDetails = tds[2];

    // Skip non-real-estate movable assets (vehicles, machinery, gold, etc.)
    if (NON_REAL_ESTATE_PATTERN.test(propertyDetails)) continue;

    let rowCity = expectedCity;
    let applicationDeadline = "";
    let auctionDateRaw = "";
    let reservePriceRaw = "";

    if (isUnmatchedAllIndiaFallback) {
      // Columns: [Listing ID, Institution, Property Details, City, Auction Date, Reserve Price, View]
      rowCity = tds[3];
      if (!rowCity.toLowerCase().includes(expectedCityLower)) continue;
      auctionDateRaw = tds[4];
      reservePriceRaw = tds[5];
    } else {
      // Columns: [Listing ID, Institution, Property Details, Application Deadline, Auction Date, Reserve Price, View]
      applicationDeadline = tds[3];
      auctionDateRaw = tds[4];
      reservePriceRaw = tds[5];
    }

    const reservePriceInr = Number(reservePriceRaw.replace(/[^\d.]/g, "")) || 0;
    const auctionDateIso = parseDdmmyyyyToIso(auctionDateRaw);

    // Extract locality from "Flat in Kothrud" / "Commercial Building in Wakad"
    const inMatch = propertyDetails.match(/\bin\s+(.+)$/i);
    const locality = inMatch ? inMatch[1].trim() : rowCity;

    results.push({
      listingId,
      institutionName,
      propertyDetails,
      locality,
      city: rowCity,
      applicationDeadline: parseDdmmyyyyToIso(applicationDeadline),
      auctionDateIso,
      reservePriceInr,
      emdInr: 0,
      noticeUrl,
      isExactLocalityMatch,
    });
  }

  return results;
}

async function fetchForeclosureHtml(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,*/*",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Fetches live, real Indian bank property e-auction listings from ForeclosureIndia.com
 * (aggregating SBI, Union Bank, Bank of India, HDFC, Canara, ARCIL, Edelweiss ARC, Encore ARC, etc.).
 * Checks exact locality page first (if provided), then fetches up to maxPages of city-wide listings.
 */
export async function fetchLiveForeclosureIndiaAuctions(params: {
  city: string;
  locality?: string;
  maxPages?: number;
}): Promise<{ items: LivePortalAuctionItem[]; exactLocalityCount: number }> {
  const cityClean = (params.city || "").trim();
  const localityClean = (params.locality || "").trim();
  const maxPages = params.maxPages ?? 3;

  if (!cityClean) {
    return { items: [], exactLocalityCount: 0 };
  }

  const citySlug = toSlug(cityClean);
  const localitySlug = localityClean && localityClean.toLowerCase() !== cityClean.toLowerCase()
    ? toSlug(localityClean)
    : "";

  const cacheKey = `${citySlug}|${localitySlug}|${maxPages}`;
  const cached = livePortalCache.get(cacheKey);
  if (cached && cached.expiry > Date.now()) {
    const exactCount = cached.data.filter((i) => i.isExactLocalityMatch).length;
    return { items: cached.data, exactLocalityCount: exactCount };
  }

  const urlsToFetch: Array<{ url: string; isExactLocality: boolean }> = [];
  if (localitySlug) {
    urlsToFetch.push({
      url: `https://foreclosureindia.com/bank-auctions/${citySlug}/${localitySlug}`,
      isExactLocality: true,
    });
  }

  // Always fetch city pages 1..maxPages in parallel for rich, real city-wide coverage
  for (let p = 1; p <= maxPages; p++) {
    urlsToFetch.push({
      url: p === 1
        ? `https://foreclosureindia.com/bank-auctions/${citySlug}`
        : `https://foreclosureindia.com/bank-auctions/${citySlug}/${p}`,
      isExactLocality: false,
    });
  }

  const pageResults = await Promise.all(
    urlsToFetch.map(async (target) => {
      const html = await fetchForeclosureHtml(target.url);
      if (!html) return [];
      return parseForeclosureIndiaPage(html, cityClean, target.isExactLocality);
    })
  );

  // Deduplicate by listingId while preserving exact-locality matches first
  const seenIds = new Set<string>();
  const combined: LivePortalAuctionItem[] = [];
  const localityLower = localityClean.toLowerCase();

  for (const list of pageResults) {
    for (const item of list) {
      if (seenIds.has(item.listingId)) continue;
      seenIds.add(item.listingId);

      // Mark city-page rows that also mention the requested locality as exact matches
      const matchesLocalityText =
        Boolean(localityLower) &&
        (item.locality.toLowerCase().includes(localityLower) ||
          item.propertyDetails.toLowerCase().includes(localityLower));

      combined.push({
        ...item,
        isExactLocalityMatch: item.isExactLocalityMatch || matchesLocalityText,
      });
    }
  }

  // Sort exact locality matches to the top, then by auction date soonest first
  combined.sort((a, b) => {
    if (a.isExactLocalityMatch !== b.isExactLocalityMatch) {
      return a.isExactLocalityMatch ? -1 : 1;
    }
    return new Date(a.auctionDateIso).getTime() - new Date(b.auctionDateIso).getTime();
  });

  livePortalCache.set(cacheKey, {
    data: combined,
    expiry: Date.now() + TTL_15M,
  });

  const exactLocalityCount = combined.filter((i) => i.isExactLocalityMatch).length;
  return { items: combined, exactLocalityCount };
}
