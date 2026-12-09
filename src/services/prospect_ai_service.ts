// SOP §4, §5, §6, §15 — AI-assisted prospect research.
// Pass 1: Google-Search-grounded research (plus the listing page / brochure if a URL is given).
// Pass 2: structured extraction into labelled facts, benchmarks and risk notes.
// QC rules enforced in the prompt and in post-processing: no invented numbers, every rate is classified
// and carries a source + date, suggestions are never auto-applied over analyst inputs.
import { Prospect, AIResearchResult, RATE_CLASSIFICATIONS, RateClassification, RiskRating } from "../prospect/types";
import { uid, todayIso } from "../prospect/defaults";
import { Type, callAI, aiConfigured, safeJsonParse, envLimit } from "./ai_client";
import { fetchPage, htmlToText } from "./web_fetch_util";

const researchSchema = {
  type: Type.OBJECT,
  properties: {
    factSheet: { type: Type.ARRAY, items: { type: Type.STRING } },
    locationSummary: { type: Type.STRING },
    connectivity: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { node: { type: Type.STRING }, name: { type: Type.STRING }, distance: { type: Type.STRING } }, required: ["node", "name", "distance"] },
    },
    nearbyInfrastructure: { type: Type.ARRAY, items: { type: Type.STRING } },
    nearbyBusinesses: { type: Type.ARRAY, items: { type: Type.STRING } },
    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
    weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
    demandDrivers: { type: Type.ARRAY, items: { type: Type.STRING } },
    constraints: { type: Type.ARRAY, items: { type: Type.STRING } },
    missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
    extractedFacts: {
      type: Type.OBJECT,
      properties: {
        village: { type: Type.STRING },
        taluka: { type: Type.STRING },
        district: { type: Type.STRING },
        state: { type: Type.STRING },
        surveyGatPlotNo: { type: Type.STRING },
        landAreaSqft: { type: Type.NUMBER },
        builtUpAreaSqft: { type: Type.NUMBER },
        carpetAreaSqft: { type: Type.NUMBER },
        reserveOrAskingPrice: { type: Type.NUMBER },
        emd: { type: Type.NUMBER },
        auctionDate: { type: Type.STRING },
        lender: { type: Type.STRING },
        auctionReference: { type: Type.STRING },
        possessionStatus: { type: Type.STRING },
        auctionTerms: { type: Type.STRING },
      },
    },
    benchmarks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          description: { type: Type.STRING },
          classification: { type: Type.STRING },
          rate: { type: Type.NUMBER },
          unit: { type: Type.STRING },
          source: { type: Type.STRING },
          sourceUrl: { type: Type.STRING },
        },
        required: ["description", "classification", "rate", "unit", "source"],
      },
    },
    comparables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          location: { type: Type.STRING },
          type: { type: Type.STRING },
          area: { type: Type.STRING },
          price: { type: Type.STRING },
          ratePerSqft: { type: Type.NUMBER },
          classification: { type: Type.STRING },
          source: { type: Type.STRING },
          sourceUrl: { type: Type.STRING },
        },
        required: ["name", "location", "classification", "source"],
      },
    },
    riskNotes: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { category: { type: Type.STRING }, rating: { type: Type.STRING }, comment: { type: Type.STRING } }, required: ["category", "rating", "comment"] },
    },
    ddNotes: {
      type: Type.ARRAY,
      items: { type: Type.OBJECT, properties: { check: { type: Type.STRING }, note: { type: Type.STRING } }, required: ["check", "note"] },
    },
  },
  required: ["factSheet", "locationSummary", "strengths", "weaknesses", "missingInformation", "benchmarks"],
};

function describeProspect(p: Prospect): string {
  const r = p.register;
  const loc = [r.village, r.taluka, r.district, r.state].filter(Boolean).join(", ");
  return [
    `Name: ${r.name || "(unnamed)"}`,
    `Type: ${r.propertyType}`,
    `Location: ${loc || "(not provided)"}`,
    r.mapsLink ? `Maps link: ${r.mapsLink}` : "",
    r.latitude && r.longitude ? `Coordinates: ${r.latitude}, ${r.longitude} (${r.coordinatesVerified ? "verified" : "unverified"})` : "",
    r.surveyGatPlotNo ? `Survey/Gat/Plot: ${r.surveyGatPlotNo}` : "",
    `Land area: ${r.landAreaSqft || "?"} sq.ft.; Built-up: ${r.builtUpAreaSqft || "?"} sq.ft.`,
    `${r.priceIsReserve ? "Reserve" : "Asking"} price: ₹${r.reserveOrAskingPrice || "?"}`,
    r.lender ? `Lender: ${r.lender}` : "",
    r.auctionDate ? `Auction date: ${r.auctionDate}` : "",
    `Possession: ${r.possessionStatus}`,
    r.sourceUrl ? `Listing URL: ${r.sourceUrl}` : "",
    r.auctionTerms ? `Auction terms (as entered): ${r.auctionTerms}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

async function fetchListingContext(url: string): Promise<{ text?: string; pdf?: Buffer; error?: string }> {
  if (!url) return {};
  try {
    const page = await fetchPage(url, 15000);
    if (page.bytes) return { pdf: page.bytes };
    if (page.html) return { text: htmlToText(page.html).slice(0, 25000) };
    return {};
  } catch (err: any) {
    return { error: err?.message || "Could not fetch listing URL" };
  }
}

const VALID_RISK = new Set(["Legal", "Title", "Possession", "Location", "Access", "Development", "Market", "Financial", "Exit"]);

function normaliseClassification(c: string): RateClassification {
  const exact = RATE_CLASSIFICATIONS.find((x) => x.toLowerCase() === (c || "").toLowerCase());
  if (exact) return exact;
  const s = (c || "").toLowerCase();
  if (s.includes("government") || s.includes("ready reckoner") || s.includes("asr") || s.includes("rr")) return "Government rate (RR/ASR)";
  if (s.includes("authority") || s.includes("midc")) return "Authority rate";
  if (s.includes("registered") || s.includes("verified") || s.includes("transaction")) return "Verified transaction";
  if (s.includes("broker")) return "Broker quote";
  if (s.includes("auction")) return "Auction reserve / outcome";
  if (s.includes("rent")) return "Rental asking rate";
  if (s.includes("resale")) return "Resale estimate";
  if (s.includes("ask") || s.includes("listing")) return "Asking rate";
  return "Analyst estimate";
}

export function emptyResearch(error?: string): AIResearchResult {
  return {
    generatedAt: new Date().toISOString(),
    factSheet: [],
    locationSummary: "",
    connectivity: [],
    nearbyInfrastructure: [],
    nearbyBusinesses: [],
    strengths: [],
    weaknesses: [],
    demandDrivers: [],
    constraints: [],
    missingInformation: [],
    sources: [],
    extractedFacts: {},
    suggestedBenchmarks: [],
    suggestedComparables: [],
    riskNotes: [],
    ddNotes: [],
    isFallback: true,
    error,
  };
}

export async function researchProspect(p: Prospect): Promise<AIResearchResult> {
  if (!aiConfigured()) {
    return emptyResearch("OPENAI_API_KEY is not configured — AI research unavailable. All sections remain editable for manual research.");
  }

  const today = todayIso();
  const listing = await fetchListingContext(p.register.sourceUrl);
  const prospectText = describeProspect(p);

  // ---------- Pass 1: grounded research ----------
  const researchPrompt = `You are a property prospect research analyst for BrickFour (India). Research this prospect using live web search.

${prospectText}

Research and report, citing sources:
1. Location verification: confirm village/taluka/district/state; nearest highway, railway station, airport, port/logistics hubs with approximate distances.
2. Nearby industrial estates (MIDC etc.), commercial nodes, residential areas, planned infrastructure projects.
3. Nearby companies/establishments relevant to demand for a ${p.register.propertyType} property.
4. Market rates near this location — clearly label each as: Government rate (RR/ASR), Asking rate, Resale estimate, Verified transaction, Authority rate (MIDC), Broker quote, Auction reserve / outcome, or Rental asking rate. Give the unit (₹/sq.ft., ₹/sq.m., ₹/acre, ₹/sq.ft./month) and the source.
5. Comparable properties for sale/lease nearby (name, area, price, source).
6. Land-use, zoning, possession, title or access concerns that are publicly known for this property or area.
Rules: Do NOT invent numbers, areas, coordinates, permissions, possession or auction status. If something is not found, say "not found". Asking prices are not transaction prices.`;

  const pass1 = await callAI(researchPrompt, { search: true, label: "Prospect Research", maxSearchCalls: envLimit("OPENAI_MAX_SEARCH_CALLS", 10) });
  const groundedText = pass1?.text || "";
  const sources = pass1?.sources || [];

  // ---------- Pass 2: structured extraction ----------
  const parts: any[] = [];
  parts.push({
    text: `Convert the research below into the JSON schema. Today is ${today}.

PROSPECT (analyst inputs — authoritative):
${prospectText}

GROUNDED WEB RESEARCH:
${groundedText || "(web research unavailable)"}

${listing.text ? `LISTING PAGE TEXT (from ${p.register.sourceUrl}):\n${listing.text}` : ""}
${listing.pdf ? "The attached PDF is the auction/sale notice or brochure for this prospect." : ""}

Rules:
- factSheet: short "Label: value" lines of property facts found in the listing/research only.
- extractedFacts: ONLY values explicitly stated in the listing page/PDF. Omit anything not stated. Areas must be converted to sq.ft. (1 sq.m. = 10.764 sq.ft.; 1 acre = 43,560 sq.ft.; 1 hectare = 107,639 sq.ft.; 1 guntha = 1,089 sq.ft.). Prices in rupees (1 lakh = 100000, 1 crore = 10000000). auctionDate as YYYY-MM-DD.
- benchmarks: each rate must have classification from exactly: ${RATE_CLASSIFICATIONS.join(" | ")}. Include source name and sourceUrl when known. Never invent a rate — omit if not found.
- comparables: only real listings/transactions mentioned in sources.
- riskNotes: category from Legal|Title|Possession|Location|Access|Development|Market|Financial|Exit, rating Low|Medium|High, with a factual reason.
- ddNotes: check names such as Title, Encumbrances, Litigation, Land Use / Zoning, Conversion, Tenure, Transfer Restrictions, Outstanding Dues, Auction Terms, Possession, Approvals, Access, Utilities, Environmental — note what the sources say or what must be verified.
- missingInformation: list what the analyst must still obtain (documents, site visit items, unverifiable facts).`,
  });
  if (listing.pdf) parts.push({ inlineData: { mimeType: "application/pdf", data: listing.pdf.toString("base64") } });

  const pass2 = await callAI([{ role: "user", parts }], { schema: researchSchema, label: "Prospect Extraction" });
  if (!pass2) {
    const r = emptyResearch("AI service unavailable or quota exhausted. Please retry later; all sections remain editable.");
    if (groundedText) r.locationSummary = groundedText.slice(0, 4000);
    r.sources = sources;
    return r;
  }

  const raw = safeJsonParse<any>(pass2.text, {});
  const sourceUrls = new Set(sources.map((s) => s.url));
  if (p.register.sourceUrl) sourceUrls.add(p.register.sourceUrl);

  const facts: any = {};
  const ef = raw.extractedFacts || {};
  ["village", "taluka", "district", "state", "surveyGatPlotNo", "lender", "auctionReference", "auctionTerms"].forEach((k) => {
    if (typeof ef[k] === "string" && ef[k].trim() && !/not found|unknown|n\/a/i.test(ef[k])) facts[k] = ef[k].trim();
  });
  ["landAreaSqft", "builtUpAreaSqft", "carpetAreaSqft", "reserveOrAskingPrice", "emd"].forEach((k) => {
    if (typeof ef[k] === "number" && ef[k] > 0) facts[k] = Math.round(ef[k]);
  });
  if (typeof ef.auctionDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(ef.auctionDate)) facts.auctionDate = ef.auctionDate;
  const poss = String(ef.possessionStatus || "").toLowerCase();
  if (poss.includes("physical")) facts.possessionStatus = "Physical";
  else if (poss.includes("symbolic")) facts.possessionStatus = "Symbolic";
  else if (poss.includes("vacant")) facts.possessionStatus = "Vacant";
  else if (poss.includes("occupied")) facts.possessionStatus = "Occupied";

  const str = (a: any): string[] => (Array.isArray(a) ? a.filter((x) => typeof x === "string" && x.trim()).map((x) => x.trim()) : []);

  return {
    generatedAt: new Date().toISOString(),
    factSheet: str(raw.factSheet),
    locationSummary: String(raw.locationSummary || ""),
    connectivity: Array.isArray(raw.connectivity) ? raw.connectivity.filter((c: any) => c?.name) : [],
    nearbyInfrastructure: str(raw.nearbyInfrastructure),
    nearbyBusinesses: str(raw.nearbyBusinesses),
    strengths: str(raw.strengths),
    weaknesses: str(raw.weaknesses),
    demandDrivers: str(raw.demandDrivers),
    constraints: str(raw.constraints),
    missingInformation: str(raw.missingInformation),
    sources,
    extractedFacts: facts,
    suggestedBenchmarks: (Array.isArray(raw.benchmarks) ? raw.benchmarks : [])
      .filter((b: any) => typeof b?.rate === "number" && b.rate > 0)
      .map((b: any) => ({
        id: uid("bm"),
        description: String(b.description || ""),
        classification: normaliseClassification(b.classification),
        rate: b.rate,
        unit: String(b.unit || "₹/sq.ft."),
        source: String(b.source || "AI web research"),
        // Only keep URLs that actually appeared in grounding results / listing — prevents hallucinated links.
        sourceUrl: b.sourceUrl && sourceUrls.has(b.sourceUrl) ? b.sourceUrl : "",
        dateAccessed: today,
      })),
    suggestedComparables: (Array.isArray(raw.comparables) ? raw.comparables : []).map((c: any) => ({
      id: uid("cmp"),
      name: String(c.name || ""),
      location: String(c.location || ""),
      type: String(c.type || ""),
      area: String(c.area || ""),
      price: String(c.price || ""),
      ratePerSqft: typeof c.ratePerSqft === "number" ? c.ratePerSqft : 0,
      classification: normaliseClassification(c.classification),
      source: String(c.source || ""),
      sourceUrl: c.sourceUrl && sourceUrls.has(c.sourceUrl) ? c.sourceUrl : "",
    })),
    riskNotes: (Array.isArray(raw.riskNotes) ? raw.riskNotes : [])
      .filter((r: any) => VALID_RISK.has(r?.category))
      .map((r: any) => ({ category: r.category, rating: (["Low", "Medium", "High"].includes(r.rating) ? r.rating : "Medium") as RiskRating, comment: String(r.comment || "") })),
    ddNotes: (Array.isArray(raw.ddNotes) ? raw.ddNotes : []).filter((d: any) => d?.check && d?.note),
    isFallback: !groundedText,
    error: listing.error ? `Listing URL could not be read: ${listing.error}` : !groundedText ? "Live web search grounding was unavailable; results are based on the listing only." : undefined,
  };
}
