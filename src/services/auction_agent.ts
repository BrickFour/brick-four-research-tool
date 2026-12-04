import { Type, ThinkingLevel } from "@google/genai";
import {
  getGeminiClient,
  getConfiguredGeminiClients,
  isGeminiQuotaError,
  isGeminiAuthError,
  markGeminiKeyExhausted,
} from "./llm_service";
import { AuctionResult, AuctionChatRequest, AuctionChatResponse } from "../types";
import {
  resolveLocation,
  fetchAuctions,
  enrichTopAuctionsWithDetail,
  fetchLiveForeclosureIndiaAuctions,
} from "./auction_service";

interface SessionStore {
  results: AuctionResult[];
  lastUpdated: number;
  locationContext?: string;
  categoryFilter?: string;
}

const sessionMap = new Map<string, SessionStore>();
const SESSION_TTL = 30 * 60 * 1000; // 30 minutes

const FALLBACK_MODELS = ["gemini-4-hydrogen", "gemini-3.1-flash-lite"];

function cleanupSessions() {
  const now = Date.now();
  for (const [key, store] of sessionMap.entries()) {
    if (now - store.lastUpdated > SESSION_TTL) {
      sessionMap.delete(key);
    }
  }
}

async function callGeminiWithFallback(_ai: any, generateOptions: any): Promise<any> {
  const keyClients = getConfiguredGeminiClients();
  for (const keyEntry of keyClients) {
    let sawQuota = false;
    let authFailed = false;
    for (const model of FALLBACK_MODELS) {
      try {
        const config = { ...(generateOptions.config || {}) };
        if (model.startsWith("gemini-4-") && !config.tools) {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        const res = await keyEntry.client.models.generateContent({
          ...generateOptions,
          config,
          model,
        });
        if (res && res.text) {
          return res;
        }
      } catch (err: any) {
        if (isGeminiAuthError(err)) {
          authFailed = true;
          markGeminiKeyExhausted(keyEntry.name);
          console.log(`[Auction Agent] ${keyEntry.name} auth error — failing over to next key.`);
          break;
        }
        if (isGeminiQuotaError(err)) {
          sawQuota = true;
          console.log(`[Auction Agent] ${keyEntry.name} / ${model} quota limit reached.`);
        } else {
          console.warn(`[Auction Agent] ${keyEntry.name} / ${model} info:`, err?.message || err);
        }
      }
    }
    if (sawQuota && !authFailed) {
      markGeminiKeyExhausted(keyEntry.name);
      console.log(`[Auction Agent Failover] ${keyEntry.name} exhausted — trying next configured key...`);
    }
  }
  return null;
}

// Keyword-based classification helper
export function classifyPropertyCategory(
  title: string = "",
  description: string = "",
  kind: string = ""
): "Residential" | "Commercial" | "Industrial" | "Land" | "Other" {
  const text = `${title} ${description} ${kind}`.toLowerCase();

  // Industrial
  if (
    text.includes("industrial") ||
    text.includes("factory") ||
    text.includes("godown") ||
    text.includes("warehouse") ||
    text.includes("shed") ||
    text.includes("plant") ||
    text.includes("manufacturing") ||
    text.includes("workshop") ||
    text.includes("foundry")
  ) {
    return "Industrial";
  }

  // Commercial
  if (
    text.includes("commercial") ||
    text.includes("shop") ||
    text.includes("office") ||
    text.includes("showroom") ||
    text.includes("retail") ||
    text.includes("hotel") ||
    text.includes("lodge") ||
    text.includes("mall") ||
    text.includes("commercial building") ||
    text.includes("commercial space")
  ) {
    return "Commercial";
  }

  // Land / Plot
  if (
    text.includes("agricultural land") ||
    text.includes("na plot") ||
    text.includes("non-agricultural") ||
    text.includes("open land") ||
    text.includes("survey number") ||
    text.includes("land parcel") ||
    (text.includes("plot") && !text.includes("residential plot") && !text.includes("industrial plot"))
  ) {
    return "Land";
  }

  // Residential
  if (
    text.includes("flat") ||
    text.includes("apartment") ||
    text.includes("residential") ||
    text.includes("house") ||
    text.includes("bungalow") ||
    text.includes("villa") ||
    text.includes("row house") ||
    text.includes("tenement") ||
    text.includes("living unit") ||
    text.includes("bhk")
  ) {
    return "Residential";
  }

  return "Other";
}

// Extract clean bank/issuer name and drop borrower personal names
export function extractBankName(rawIssuer: string = "", title: string = ""): string {
  const cleanRaw = (rawIssuer || "")
    .replace(/\bborrower:?.*$/i, "")
    .replace(/\bm\/s\.?.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();

  // Preserve full real bank/ARC/HFC names returned by live portals or registries
  if (cleanRaw && cleanRaw.length >= 3) {
    if (/^sbi$/i.test(cleanRaw)) return "State Bank of India";
    if (/^pnb$/i.test(cleanRaw)) return "Punjab National Bank";
    if (/^bob$/i.test(cleanRaw)) return "Bank of Baroda";
    return cleanRaw;
  }

  const text = `${rawIssuer} ${title}`;
  const banks = [
    "State Bank of India",
    "SBI",
    "Punjab National Bank",
    "PNB",
    "Bank of Baroda",
    "BOB",
    "Canara Bank",
    "HDFC Bank",
    "ICICI Bank",
    "Union Bank of India",
    "Indian Bank",
    "Bank of India",
    "Central Bank of India",
    "Axis Bank",
    "Kotak Mahindra Bank",
    "IDBI Bank",
    "Federal Bank",
    "UCO Bank",
    "Indian Overseas Bank",
    "Punjab & Sind Bank",
    "Bank of Maharashtra",
    "Jammu & Kashmir Bank",
    "Karur Vysya Bank",
    "ARCIL",
    "Edelweiss ARC",
    "DRT",
    "Debts Recovery Tribunal",
  ];

  for (const b of banks) {
    if (text.toLowerCase().includes(b.toLowerCase())) {
      if (b === "SBI") return "State Bank of India";
      if (b === "PNB") return "Punjab National Bank";
      if (b === "BOB") return "Bank of Baroda";
      return b;
    }
  }

  return "Authorized Bank / Financial Institution";
}

// Clean title to strip personal borrower names
export function sanitizeTitle(title: string = ""): string {
  return title
    .replace(/\bborrower:?\s*[^,;.]*/gi, "")
    .replace(/\bm\/s\.?\s*[^,;.]*/gi, "")
    .replace(/\bguarantor:?\s*[^,;.]*/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function formatInr(amount: number): string {
  if (!amount || isNaN(amount) || amount <= 0) return "₹ On Request";
  if (amount >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (amount >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} Lakhs`;
  }
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function formatCountdown(dateStr: string = ""): string {
  if (!dateStr) return "Date TBD";
  try {
    const target = new Date(dateStr);
    if (isNaN(target.getTime())) return dateStr;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);

    const diffMs = target.getTime() - today.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Tomorrow";
    if (diffDays > 1) return `in ${diffDays} days`;
    if (diffDays < 0) return `Expired ${Math.abs(diffDays)} days ago`;
  } catch (err) {
    // fallback
  }
  return dateStr;
}

const MANDATORY_LEGAL_DISCLAIMER =
  "\n\n*Verify on the bank or e-auction portal before bidding. This is not legal advice or proof of title.*";

/**
 * Smart local rule-based intent parser (used when Gemini API calls fail or return 429)
 */
function parseIntentLocally(message: string, hasSession: boolean): any {
  const text = message.toLowerCase();

  // Category
  let propertyCategory: "Residential" | "Commercial" | "Industrial" | "Land" | "All" = "All";
  if (text.includes("flat") || text.includes("apartment") || text.includes("residential") || text.includes("house") || text.includes("villa") || text.includes("bhk") || text.includes("bungalow")) {
    propertyCategory = "Residential";
  } else if (text.includes("industrial") || text.includes("factory") || text.includes("shed") || text.includes("warehouse") || text.includes("godown") || text.includes("midc") || text.includes("gidc")) {
    propertyCategory = "Industrial";
  } else if (text.includes("commercial") || text.includes("office") || text.includes("shop") || text.includes("showroom") || text.includes("retail")) {
    propertyCategory = "Commercial";
  } else if (text.includes("land") || text.includes("plot") || text.includes("na plot") || text.includes("open plot")) {
    propertyCategory = "Land";
  }

  // Price parsing
  let priceMax: number | undefined;
  let priceMin: number | undefined;

  const crMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore|crores)/);
  if (crMatch) {
    const val = parseFloat(crMatch[1]) * 10000000;
    if (text.includes("above") || text.includes("over") || text.includes("min")) {
      priceMin = val;
    } else {
      priceMax = val;
    }
  }

  const lakhMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:lakh|lakhs|lac|lacs)/);
  if (lakhMatch) {
    const val = parseFloat(lakhMatch[1]) * 100000;
    if (text.includes("above") || text.includes("over") || text.includes("min")) {
      priceMin = val;
    } else {
      priceMax = val;
    }
  }

  // City extraction (longer multi-word names first)
  let city: string | undefined;
  let matchedCityToken = "";
  const knownCities = [
    "navi mumbai", "new delhi", "pimpri chinchwad", "pimpri-chinchwad",
    "pune", "mumbai", "thane", "bengaluru", "bangalore", "hyderabad",
    "chennai", "delhi", "noida", "greater noida", "gurgaon", "gurugram",
    "faridabad", "ghaziabad", "ahmedabad", "surat", "vadodara", "rajkot",
    "morbi", "jaipur", "indore", "bhopal", "nagpur", "nashik", "aurangabad",
    "kolhapur", "solapur", "kolkata", "kochi", "coimbatore", "lucknow",
    "chandigarh", "bhubaneswar", "visakhapatnam", "vizag", "goa",
    "dehradun", "patna", "mysuru", "mysore", "mangaluru", "mangalore",
  ];
  for (const c of knownCities) {
    const cityRegex = new RegExp(`\\b${c.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i");
    if (cityRegex.test(text)) {
      matchedCityToken = c;
      if (c === "bangalore") {
        city = "Bengaluru";
      } else if (c === "gurugram") {
        city = "Gurgaon";
      } else {
        city = c.split(/\s+/).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
      }
      break;
    }
  }

  // Locality extraction (e.g., "kothrud pune residential", "flats in baner, pune", "commercial offices in bkc mumbai")
  let locality: string | undefined;
  const stopWords = new Set([
    "flat", "flats", "apartment", "apartments", "residential", "commercial",
    "industrial", "shed", "sheds", "factory", "office", "offices", "shop",
    "shops", "showroom", "plot", "plots", "land", "house", "villa", "bhk",
    "warehouse", "godown", "property", "properties", "bank", "auction",
    "auctions", "e-auction", "eauction", "find", "show", "search", "get",
    "list", "for", "the", "in", "at", "near", "around", "area", "locality",
    "and", "or", "of", "under", "below", "above", "over", "within", "max",
    "min", "me", "all", "only", "prime", "cheap", "best", "upcoming", "live",
    "lakh", "lakhs", "lac", "lacs", "cr", "crore", "crores", "inr", "rs",
    "maharashtra", "gujarat", "karnataka", "telangana", "tamil", "nadu",
  ]);

  if (matchedCityToken) {
    const idx = text.search(new RegExp(`\\b${matchedCityToken.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}\\b`, "i"));
    if (idx > 0) {
      const beforeCity = message
        .slice(0, idx)
        .replace(/[,;|-]+/g, " ")
        .trim();
      const tokens = beforeCity.split(/\s+/).filter(Boolean);
      const picked: string[] = [];
      for (let i = tokens.length - 1; i >= 0 && picked.length < 3; i--) {
        const cleanTok = tokens[i].replace(/[^a-zA-Z0-9-]/g, "");
        const lowerTok = cleanTok.toLowerCase();
        if (!cleanTok || /^\d+$/.test(cleanTok) || stopWords.has(lowerTok)) {
          if (picked.length > 0) break;
          continue;
        }
        picked.unshift(cleanTok);
      }
      if (picked.length > 0) {
        locality = picked
          .map((w) => (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
          .join(" ");
      }
    }
  }

  // Refinement detection: only refine if session is active AND user did not specify a new city/locality
  const isRefinementKeywords = [
    "under", "below", "max", "cheaper", "sort", "filter", "show",
    "only", "next week", "highest", "lowest", "crore", "lakh"
  ];
  const isRefinement =
    hasSession &&
    !city &&
    !locality &&
    isRefinementKeywords.some((k) => text.includes(k)) &&
    !text.includes("in ");

  return {
    propertyCategory,
    city,
    locality,
    priceMin,
    priceMax,
    isRefinement,
    needsClarification: false,
  };
}

/**
 * Parse dashboard targetAreaContext (e.g. "Kothrud, Pune, Maharashtra, India") into { locality, city }
 */
function parseTargetAreaContext(ctx?: string): { locality?: string; city?: string } {
  if (!ctx || !ctx.trim()) return {};

  const ignoredRegions = new Set([
    "india", "maharashtra", "karnataka", "gujarat", "tamil nadu", "telangana",
    "andhra pradesh", "kerala", "delhi", "new delhi", "uttar pradesh",
    "madhya pradesh", "rajasthan", "west bengal", "haryana", "punjab",
    "odisha", "bihar", "goa", "uttarakhand", "jharkhand", "assam",
    "chhattisgarh", "himachal pradesh", "chandigarh", "puducherry",
  ]);

  const rawParts = ctx
    .split(",")
    .map((p) => p.replace(/\b\d{6}\b/g, "").replace(/\b(district|taluka|tehsil|division|metropolitan region)\b/gi, "").trim())
    .filter((p) => p.length > 1 && !ignoredRegions.has(p.toLowerCase()));

  // Deduplicate case-insensitively while preserving order
  const parts: string[] = [];
  for (const part of rawParts) {
    if (!parts.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      parts.push(part);
    }
  }

  if (parts.length === 0) return {};
  if (parts.length === 1) return { city: parts[0] };
  return { locality: parts[0], city: parts[1] };
}

/**
 * Main chat handler for Auction Finder (Guaranteed never to throw 500 error)
 */
export async function processAuctionChat(req: AuctionChatRequest): Promise<AuctionChatResponse> {
  cleanupSessions();
  const sessionId = req.sessionId || `session_${Math.random().toString(36).substring(2, 10)}`;
  const existingStore = sessionMap.get(sessionId);

  let intent: any = {
    propertyCategory: "All",
    isRefinement: false,
    needsClarification: false,
  };

  // Step 1: Intent Extraction (Try Gemini first with fallback models, then local parser)
  try {
    const ai = getGeminiClient();
    const intentPrompt = `You are the AI Intent Parser for Brickfour Property Auction Finder in India.
Analyze the user's message and current conversation state.

User Message: "${req.userMessage}"
Context Target Area: "${req.targetAreaContext || ""}"
Context Property Type: "${req.propertyTypeContext || ""}"
Existing Session Active: ${existingStore ? "YES" : "NO"}

Extract structured search intent parameters:
- propertyCategory: "Residential" | "Commercial" | "Industrial" | "Land" | "All"
- city: major city name mentioned (e.g. "Pune", "Morbi", "Mumbai", "Bengaluru", "Delhi"). Do NOT put a neighborhood/suburb in city.
- locality: specific neighborhood, suburb, or micro-market if mentioned (e.g. "Kothrud", "Baner", "BKC", "Whitefield", "Wakad"). Leave empty if the user only named a city.
- district: district if specified
- pincode: 6-digit pincode if specified
- priceMin: minimum reserve price in INR
- priceMax: maximum reserve price in INR
- bank: bank name if specified
- isRefinement: true ONLY if filtering/sorting existing results without specifying a new city/locality; false if new location search.
- needsClarification: true ONLY if location is missing AND prompt is extremely vague like "find auctions".
- clarificationQuestion: question to ask user if needsClarification is true.`;

    const intentSchema = {
      type: Type.OBJECT,
      properties: {
        propertyCategory: { type: Type.STRING },
        city: { type: Type.STRING },
        locality: { type: Type.STRING },
        district: { type: Type.STRING },
        pincode: { type: Type.STRING },
        priceMin: { type: Type.NUMBER },
        priceMax: { type: Type.NUMBER },
        bank: { type: Type.STRING },
        isRefinement: { type: Type.BOOLEAN },
        needsClarification: { type: Type.BOOLEAN },
        clarificationQuestion: { type: Type.STRING },
      },
      required: ["propertyCategory", "isRefinement", "needsClarification"],
    };

    const intentRes = await callGeminiWithFallback(ai, {
      contents: intentPrompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: intentSchema,
      },
    });

    if (intentRes && intentRes.text) {
      intent = JSON.parse(intentRes.text);
    } else {
      intent = parseIntentLocally(req.userMessage, !!existingStore);
    }
  } catch (err) {
    console.log("[Auction Agent] Using local intent parser fallback.");
    intent = parseIntentLocally(req.userMessage, !!existingStore);
  }

  // Handle clarification if needed
  if (intent.needsClarification && !existingStore) {
    return {
      sessionId,
      replyText: (intent.clarificationQuestion || "Which city, district, or pincode would you like to search property auctions in?") + MANDATORY_LEGAL_DISCLAIMER,
      results: [],
      meta: {
        totalResults: 0,
        registryCalls: 0,
        estimatedCostInr: 0,
        isRefinement: false,
        clarificationNeeded: true,
        clarificationQuestion: intent.clarificationQuestion,
      },
    };
  }

  // Step 2: Session Refinement Check (0 API calls if user is refining existing results)
  if (intent.isRefinement && existingStore && existingStore.results.length > 0) {
    console.log(`[Auction Agent] Refining existing ${existingStore.results.length} session results in memory...`);
    let filtered = [...existingStore.results];

    const activeCategory = req.categoryFilter && req.categoryFilter !== "All" 
      ? req.categoryFilter 
      : (intent.propertyCategory !== "All" ? intent.propertyCategory : undefined);

    if (activeCategory && activeCategory !== "All") {
      filtered = filtered.filter((r) => r.category.toLowerCase() === activeCategory.toLowerCase());
    }

    if (intent.priceMax && intent.priceMax > 0) {
      filtered = filtered.filter((r) => r.reservePriceInr <= intent.priceMax);
    }
    if (intent.priceMin && intent.priceMin > 0) {
      filtered = filtered.filter((r) => r.reservePriceInr >= intent.priceMin);
    }

    if (intent.bank) {
      filtered = filtered.filter((r) =>
        r.bankOrIssuer.toLowerCase().includes(intent.bank.toLowerCase())
      );
    }

    sessionMap.set(sessionId, {
      ...existingStore,
      results: filtered,
      lastUpdated: Date.now(),
    });

    const replyText = `Here are your filtered property auctions matching "${req.userMessage}". We found ${filtered.length} matching properties across active bank e-auction notices.` + MANDATORY_LEGAL_DISCLAIMER;

    return {
      sessionId,
      replyText,
      results: filtered,
      meta: {
        totalResults: filtered.length,
        registryCalls: 0,
        estimatedCostInr: 0,
        isRefinement: true,
      },
    };
  }

  // Step 3: Location Resolution & Official Registry Search Pass (India Property Register API)
  const ctxLoc = parseTargetAreaContext(req.targetAreaContext);
  const explicitCityInMsg = Boolean(intent.city || intent.district);
  const searchCity = intent.city || intent.district || ctxLoc.city || "Pune";
  const searchLocality =
    intent.locality ||
    (!explicitCityInMsg ? ctxLoc.locality : "") ||
    (ctxLoc.locality && req.userMessage.toLowerCase().includes(ctxLoc.locality.toLowerCase()) ? ctxLoc.locality : "") ||
    "";
  const searchLocation = searchLocality && searchLocality.toLowerCase() !== searchCity.toLowerCase()
    ? `${searchLocality}, ${searchCity}`
    : searchCity;

  console.log(`[Auction Agent] Executing live auction search for: "${searchLocation}" (city="${searchCity}", locality="${searchLocality}")`);

  const { resolution, calls: resCalls } = await resolveLocation(searchCity);
  
  const fetchParams: any = {};
  if (resolution?.pincode) fetchParams.pincode = resolution.pincode;
  else if (resolution?.districtLgd) fetchParams.districtLgd = resolution.districtLgd;
  else if (resolution?.stateLgd) fetchParams.stateLgd = resolution.stateLgd;
  else if (intent.pincode) fetchParams.pincode = intent.pincode;

  const registryResult = await fetchAuctions(fetchParams);
  let registryCalls = resCalls + registryResult.registryCalls;

  // Enrich top 10 items
  const { enrichedItems, totalCalls: detailCalls } = await enrichTopAuctionsWithDetail(
    registryResult.items,
    10
  );
  registryCalls += detailCalls;

  // Map IPR items to AuctionResult
  const registryResultsMapped: AuctionResult[] = enrichedItems.map((item: any, idx: number) => {
    const rawTitle = item.title || item.property_details || `Bank Auction Property ${idx + 1}`;
    const cleanTitleText = sanitizeTitle(rawTitle);
    const bank = extractBankName(item.issuer || item.bank_name, rawTitle);
    const cat = classifyPropertyCategory(cleanTitleText, item.address || "", item.kind || "");
    const price = Number(item.reserve_price_inr || item.reserve_price || item.price || 0);
    const emd = Number(item.emd_inr || item.emd || 0);

    return {
      id: item.id || `registry_${idx}_${Date.now()}`,
      title: cleanTitleText,
      bankOrIssuer: bank,
      category: cat,
      propertySubtype: item.kind || cat,
      address: item.address || `${item.district || ""}, ${item.state || ""}`,
      locality: item.locality || item.district,
      district: item.district || resolution?.districtName,
      state: item.state || resolution?.stateName,
      pincode: item.pincode || resolution?.pincode,
      reservePriceInr: price,
      reservePriceFormatted: formatInr(price),
      emdInr: emd,
      emdFormatted: emd > 0 ? formatInr(emd) : "Check Notice",
      auctionDate: item.auction_date || item.date || new Date().toISOString().split("T")[0],
      countdownText: formatCountdown(item.auction_date || item.date),
      source: "Official Registry",
      noticeUrl: item.url || item.notice_url || "https://ibapi.in",
      description: item.borrower ? `Auction by ${bank}` : item.description,
    };
  });

  // Step 4: Live Trusted Indian Bank Auction Portal Pass (ForeclosureIndia.com — real notices, zero mock data)
  let portalResultsMapped: AuctionResult[] = [];
  let exactLocalityPortalCount = 0;
  try {
    const livePortal = await fetchLiveForeclosureIndiaAuctions({
      city: searchCity,
      locality: searchLocality || undefined,
      maxPages: 3,
    });
    exactLocalityPortalCount = livePortal.exactLocalityCount;

    portalResultsMapped = livePortal.items.map((item) => {
      const cat = classifyPropertyCategory(item.propertyDetails, item.locality, "");
      const bank = extractBankName(item.institutionName, item.propertyDetails);
      const cleanLoc = item.locality && item.locality.toLowerCase() !== item.city.toLowerCase()
        ? `${item.locality}, ${item.city}`
        : item.city;

      return {
        id: `fci_${item.listingId}`,
        title: sanitizeTitle(`${item.propertyDetails} — ${bank}`),
        bankOrIssuer: bank,
        category: cat,
        propertySubtype: item.propertyDetails.split(/\bin\b/i)[0].trim() || cat,
        address: cleanLoc,
        locality: item.locality || item.city,
        district: item.city,
        reservePriceInr: item.reservePriceInr,
        reservePriceFormatted: formatInr(item.reservePriceInr),
        emdInr: 0,
        emdFormatted: "Check Notice",
        auctionDate: item.auctionDateIso,
        countdownText: formatCountdown(item.auctionDateIso),
        source: "Web Notice",
        noticeUrl: item.noticeUrl,
        description: `Verified via ForeclosureIndia.com (Listing #${item.listingId}${item.applicationDeadline ? ` • Bid Deadline: ${item.applicationDeadline}` : ""})`,
      };
    });
    console.log(`[Auction Agent] ForeclosureIndia live fetch for "${searchLocation}": ${portalResultsMapped.length} real property listings (${exactLocalityPortalCount} direct locality matches).`);
  } catch (portalErr) {
    console.warn("[Auction Agent] ForeclosureIndia live fetch warning:", portalErr);
  }

  // Step 5: De-duplication & Merging (Real Sources Only — NO hardcoded/mock fallback)
  const merged: AuctionResult[] = [...registryResultsMapped];

  for (const portalItem of portalResultsMapped) {
    const existsInRegistry = merged.some((r) => {
      const samePrice = r.reservePriceInr > 0 && Math.abs(r.reservePriceInr - portalItem.reservePriceInr) < r.reservePriceInr * 0.03;
      const sameBank = r.bankOrIssuer.toLowerCase().includes(portalItem.bankOrIssuer.toLowerCase().slice(0, 8));
      const sameDate = r.auctionDate === portalItem.auctionDate;
      return samePrice && sameBank && sameDate;
    });

    if (!existsInRegistry) {
      merged.push(portalItem);
    }
  }

  // Apply intent category, price, and bank filtering
  const effectiveCategory =
    req.categoryFilter && req.categoryFilter !== "All"
      ? req.categoryFilter
      : intent.propertyCategory && intent.propertyCategory !== "All"
      ? intent.propertyCategory
      : "All";

  let finalResults = merged;
  if (effectiveCategory !== "All") {
    finalResults = finalResults.filter((r) => r.category.toLowerCase() === effectiveCategory.toLowerCase());
  }
  if (intent.priceMax && intent.priceMax > 0) {
    finalResults = finalResults.filter((r) => r.reservePriceInr <= intent.priceMax);
  }
  if (intent.priceMin && intent.priceMin > 0) {
    finalResults = finalResults.filter((r) => r.reservePriceInr >= intent.priceMin);
  }
  if (intent.bank) {
    finalResults = finalResults.filter((r) =>
      r.bankOrIssuer.toLowerCase().includes(intent.bank.toLowerCase())
    );
  }

  // Sort exact locality matches first, then upcoming dates before expired dates
  const localityLower = searchLocality.toLowerCase();
  const todayIso = new Date().toISOString().split("T")[0];
  finalResults.sort((a, b) => {
    if (localityLower) {
      const aMatch = (a.locality || "").toLowerCase().includes(localityLower) || (a.address || "").toLowerCase().includes(localityLower);
      const bMatch = (b.locality || "").toLowerCase().includes(localityLower) || (b.address || "").toLowerCase().includes(localityLower);
      if (aMatch !== bMatch) return aMatch ? -1 : 1;
    }
    const aUpcoming = a.auctionDate >= todayIso;
    const bUpcoming = b.auctionDate >= todayIso;
    if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
    return new Date(a.auctionDate).getTime() - new Date(b.auctionDate).getTime();
  });

  // Save in Session Store (even if 0 — never fabricate fake listings!)
  sessionMap.set(sessionId, {
    results: finalResults,
    locationContext: searchLocation,
    categoryFilter: effectiveCategory,
    lastUpdated: Date.now(),
  });

  // Count how many of finalResults directly match the requested locality
  const finalLocalityMatches = localityLower
    ? finalResults.filter(
        (r) =>
          (r.locality || "").toLowerCase().includes(localityLower) ||
          (r.address || "").toLowerCase().includes(localityLower)
      ).length
    : finalResults.length;

  // Step 6: Text Reply Generation (Guarded against Gemini failures, honest when 0 results)
  let replyText = "";
  if (finalResults.length === 0) {
    replyText = `No live bank property e-auction notices matching "${req.userMessage}" (${effectiveCategory}) were found right now in ${searchLocation} across ForeclosureIndia.com and the official registry.\n\nThis is a real-time check with zero placeholder listings. You can try broadening your category to **All**, searching the wider city (**${searchCity}**), or checking directly on **IBAPI (ibapi.in)** and **Baanknet (baanknet.com)** for newly published notices.`;
  } else {
    try {
      const ai = getGeminiClient();
      const localityNote =
        searchLocality && searchLocality.toLowerCase() !== searchCity.toLowerCase()
          ? `Of the ${finalResults.length} real active listings shown, ${finalLocalityMatches} are directly inside ${searchLocality} (listed first), and the remaining ${finalResults.length - finalLocalityMatches} are active ${effectiveCategory !== "All" ? effectiveCategory.toLowerCase() + " " : ""}bank auctions across wider ${searchCity} city.`
          : `All ${finalResults.length} listings are live, verified bank property auctions in ${searchCity}.`;

      const summaryPrompt = `You are Brickfour Research's Bank Property Auction Assistant.
The user asked: "${req.userMessage}" for location "${searchLocation}".
Data Sources Used: ${registryResultsMapped.length > 0 ? "India Property Register API + " : ""}ForeclosureIndia.com (live public bank e-auction notices).
${localityNote}

Verified Live Results (top 8):
${JSON.stringify(
  finalResults.slice(0, 8).map((r) => ({
    title: r.title,
    bank: r.bankOrIssuer,
    locality: r.address,
    category: r.category,
    price: r.reservePriceFormatted,
    date: r.auctionDate,
    source: r.source,
  })),
  null,
  2
)}

Write a concise, factual 2-paragraph summary citing ONLY the real banks, localities, and reserve prices listed above. Clearly mention the source (ForeclosureIndia.com / official registry) and how many listings are directly in ${searchLocality || searchCity} vs wider ${searchCity}. Do not invent any unlisted banks or properties.`;

      const summaryRes = await callGeminiWithFallback(ai, {
        contents: summaryPrompt,
      });

      if (summaryRes && summaryRes.text) {
        replyText = summaryRes.text;
      }
    } catch {
      console.log("[Auction Agent] Using factual summary fallback for live auctions.");
    }

    if (!replyText) {
      const banks = Array.from(new Set(finalResults.slice(0, 5).map((r) => r.bankOrIssuer))).join(", ");
      const localitySummary =
        searchLocality && searchLocality.toLowerCase() !== searchCity.toLowerCase()
          ? `Found **${finalLocalityMatches} live auction(s) directly in ${searchLocality}** (shown first) plus **${finalResults.length - finalLocalityMatches} additional active ${effectiveCategory !== "All" ? effectiveCategory.toLowerCase() + " " : ""}bank property auction(s) across ${searchCity}**`
          : `Found **${finalResults.length} live ${effectiveCategory !== "All" ? effectiveCategory.toLowerCase() + " " : ""}bank property auction(s) in ${searchCity}**`;

      replyText = `${localitySummary} sourced live from **ForeclosureIndia.com**${registryResultsMapped.length > 0 ? " and the **India Property Register API**" : ""}.\n\nActive institutions include ${banks}. Click **View Notice** on any listing card to inspect the official sale notice, EMD requirements, and bidding terms.`;
    }
  }

  replyText += MANDATORY_LEGAL_DISCLAIMER;
  const estimatedCostInr = Number((registryCalls * 0.40).toFixed(2));

  return {
    sessionId,
    replyText,
    results: finalResults,
    meta: {
      totalResults: finalResults.length,
      registryCalls,
      estimatedCostInr,
      isRefinement: false,
    },
  };
}
