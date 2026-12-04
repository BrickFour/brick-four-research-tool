export interface GeoPoint { lat: number; lng: number; }

export interface VerifiedLocationCandidate {
  areaName: string;
  cityOrDistrict: string;
  state: string;
  displayName: string;
  formattedLabel: string;
  lat: number;
  lng: number;
}

export interface LocationVerificationResult {
  valid: boolean;
  error?: string;
  bestMatch?: VerifiedLocationCandidate;
  candidates?: VerifiedLocationCandidate[];
}

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const verificationCache = new Map<string, CacheEntry<LocationVerificationResult>>();
const VERIFY_TTL = 24 * 60 * 60 * 1000; // 24 hours

// Nominatim's usage policy caps requests at 1/second — serialize & throttle to respect that.
let lastCallAt = 0;
let throttleQueue: Promise<void> = Promise.resolve();
async function throttle() {
  const previous = throttleQueue;
  let release!: () => void;
  throttleQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await previous;
  try {
    const elapsed = Date.now() - lastCallAt;
    if (elapsed < 1050) {
      await new Promise((r) => setTimeout(r, 1050 - elapsed));
    }
    lastCallAt = Date.now();
  } finally {
    release();
  }
}

export function validateTargetAreaFormat(query: string): string | null {
  const trimmed = (query || "").trim();
  if (!trimmed) {
    return "Target Area / Region is required.";
  }
  if (/\d/.test(trimmed)) {
    return "Invalid target area: numeric values are not allowed. Please enter a valid area or city name.";
  }
  if (!/^[a-zA-Z\s,.'-]+$/.test(trimmed)) {
    return "Invalid target area: please use letters, spaces, and commas only.";
  }
  const lettersOnly = trimmed.replace(/[^a-zA-Z]/g, "");
  if (lettersOnly.length < 2) {
    return "Please enter a valid area or city name (at least 2 letters).";
  }
  return null;
}

function extractIndianState(address: any): string {
  if (!address) return "";
  if (address.state) return String(address.state).trim();

  // Union Territories sometimes appear under city / region in Nominatim
  const utCandidates = [
    address.city,
    address.state_district,
    address.county,
    address.region,
  ]
    .filter(Boolean)
    .map((v: any) => String(v).trim());

  const knownUTs = [
    "Delhi",
    "New Delhi",
    "Chandigarh",
    "Puducherry",
    "Pondicherry",
    "Ladakh",
    "Jammu and Kashmir",
    "Lakshadweep",
    "Andaman and Nicobar Islands",
    "Dadra and Nagar Haveli and Daman and Diu",
  ];

  for (const candidate of utCandidates) {
    const matchedUt = knownUTs.find((ut) => candidate.toLowerCase().includes(ut.toLowerCase()));
    if (matchedUt) {
      return matchedUt === "New Delhi" ? "Delhi" : matchedUt;
    }
  }
  return "";
}

function isReasonableMatch(query: string, item: any): boolean {
  const displayName = String(item.display_name || "").toLowerCase();
  const itemName = String(item.name || "").toLowerCase();
  const addressValues = item.address
    ? Object.values(item.address)
        .map((v) => String(v || "").toLowerCase())
        .join(" ")
    : "";
  const haystack = `${itemName} ${displayName} ${addressValues}`;

  // Split query into meaningful alphabetic tokens
  const tokens = query
    .toLowerCase()
    .split(/[\s,.'-]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !["india", "near", "area", "region", "city", "district"].includes(t));

  if (tokens.length === 0) return false;

  // At least one meaningful token must appear in the matched place/address
  // And for single-token queries, require a direct substring match on the token
  const matchedTokens = tokens.filter((token) => haystack.includes(token));
  if (tokens.length === 1) {
    return matchedTokens.length === 1;
  }
  return matchedTokens.length >= Math.ceil(tokens.length / 2);
}

export async function verifyAreaLocation(query: string): Promise<LocationVerificationResult> {
  const formatError = validateTargetAreaFormat(query);
  if (formatError) {
    return { valid: false, error: formatError };
  }

  const trimmed = query.trim();
  const cacheKey = trimmed.toLowerCase();
  const cached = verificationCache.get(cacheKey);
  if (cached && cached.expiry > Date.now()) {
    return cached.data;
  }

  await throttle();
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&countrycodes=in&limit=10&q=${encodeURIComponent(trimmed)}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "SyncAI-ResearchDashboard/1.0 (contact: adityasuryawanshi.syncai@gmail.com)",
        "Accept-Language": "en",
      },
    });
    clearTimeout(timeoutId);

    if (!res.ok) {
      return {
        valid: false,
        error: "Location verification service is temporarily busy. Please try again in a few seconds.",
      };
    }

    const data = await res.json();
    if (!Array.isArray(data) || data.length === 0) {
      const notFoundResult: LocationVerificationResult = {
        valid: false,
        error: `Area "${trimmed}" was not found. Please enter a real Indian locality, city, or micro-market name.`,
      };
      verificationCache.set(cacheKey, { data: notFoundResult, expiry: Date.now() + 10 * 60 * 1000 });
      return notFoundResult;
    }

    const validPlaceTypes = new Set([
      "city",
      "town",
      "village",
      "suburb",
      "neighbourhood",
      "quarter",
      "borough",
      "municipality",
      "county",
      "district",
      "state_district",
      "state",
      "region",
      "hamlet",
      "locality",
      "city_district",
      "industrial",
      "commercial",
      "residential",
      "isolated_dwelling",
      "administrative",
      "postcode",
    ]);

    const placeTypePriority: Record<string, number> = {
      city: 0.45,
      municipality: 0.42,
      suburb: 0.42,
      city_district: 0.4,
      borough: 0.38,
      quarter: 0.38,
      neighbourhood: 0.36,
      town: 0.32,
      industrial: 0.32,
      commercial: 0.32,
      residential: 0.3,
      district: 0.28,
      state_district: 0.28,
      state: 0.24,
      region: 0.22,
      locality: 0.18,
      administrative: 0.15,
      county: 0.12,
      village: 0.04,
      hamlet: 0.02,
      isolated_dwelling: 0.01,
    };

    const scoredCandidates: Array<{ score: number; candidate: VerifiedLocationCandidate }> = [];
    const seenKeys = new Set<string>();
    const normalizedQuery = trimmed.toLowerCase();

    for (const item of data) {
      const state = extractIndianState(item.address);
      if (!state) continue;

      const addresstype = String(item.addresstype || item.type || "").toLowerCase();
      const cls = String(item.class || "").toLowerCase();
      const isPlaceLike =
        validPlaceTypes.has(addresstype) ||
        cls === "place" ||
        cls === "boundary" ||
        cls === "landuse";

      if (!isPlaceLike && !isReasonableMatch(trimmed, item)) continue;
      if (!isReasonableMatch(trimmed, item)) continue;

      const addr = item.address || {};
      const areaName =
        item.name ||
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.village ||
        addr.town ||
        addr.city ||
        addr.state_district ||
        trimmed;

      const cityOrDistrict =
        addr.city ||
        addr.town ||
        addr.state_district ||
        addr.county ||
        "";

      const parts = [areaName];
      if (cityOrDistrict && cityOrDistrict.toLowerCase() !== areaName.toLowerCase()) {
        parts.push(cityOrDistrict);
      }
      if (state && state.toLowerCase() !== areaName.toLowerCase() && state.toLowerCase() !== cityOrDistrict.toLowerCase()) {
        parts.push(state);
      }

      const formattedLabel = parts.join(", ");
      const dedupeKey = `${areaName.toLowerCase()}|${cityOrDistrict.toLowerCase()}|${state.toLowerCase()}`;
      if (seenKeys.has(dedupeKey)) continue;
      seenKeys.add(dedupeKey);

      const importance = Number(item.importance) || 0;
      const typeScore = placeTypePriority[addresstype] ?? 0.1;
      const inCityBonus = addr.city ? 0.25 : 0;
      const exactNameBonus = areaName.toLowerCase() === normalizedQuery ? 0.15 : 0;
      const score = importance + typeScore + inCityBonus + exactNameBonus;

      scoredCandidates.push({
        score,
        candidate: {
          areaName,
          cityOrDistrict,
          state,
          displayName: item.display_name || formattedLabel,
          formattedLabel,
          lat: parseFloat(item.lat),
          lng: parseFloat(item.lon),
        },
      });
    }

    scoredCandidates.sort((a, b) => b.score - a.score);
    const candidates = scoredCandidates.map((entry) => entry.candidate);

    if (candidates.length === 0) {
      const noValidResult: LocationVerificationResult = {
        valid: false,
        error: `Area "${trimmed}" does not appear to be a valid location in India. Please check the spelling and enter a real locality or city.`,
      };
      verificationCache.set(cacheKey, { data: noValidResult, expiry: Date.now() + 10 * 60 * 1000 });
      return noValidResult;
    }

    const result: LocationVerificationResult = {
      valid: true,
      bestMatch: candidates[0],
      candidates: candidates.slice(0, 5),
    };
    verificationCache.set(cacheKey, { data: result, expiry: Date.now() + VERIFY_TTL });
    return result;
  } catch (err) {
    console.error("[Location Verification Error]:", err);
    return {
      valid: false,
      error: "Unable to verify area right now due to a network timeout. Please try again.",
    };
  }
}

export async function geocodeQuery(query: string): Promise<GeoPoint | null> {
  await throttle();
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        // Required by Nominatim's usage policy — identifies the app making requests
        "User-Agent": "SyncAI-ResearchDashboard/1.0 (contact: adityasuryawanshi.syncai@gmail.com)",
      },
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
  } catch (err) {
    console.warn("[Geocoding] Skipped slow/failed geocode lookup:", query);
  } finally {
    clearTimeout(timeoutId);
  }
  return null; // no match — caller falls back, never fabricate coordinates
}
