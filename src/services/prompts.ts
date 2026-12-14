import { PropertyType } from "../labels";

export const getSharedDateRule = (currentDate?: string): string => {
  const d = currentDate || new Date().toISOString().split("T")[0];
  return `Today's date is ${d}. All time-relative analysis — "Last 12 Months," "Analysis Period," quarterly trends, upcoming pipeline timelines — MUST be anchored to this actual date, not any other date. "Last 12 Months" means the four most recent quarters up to and including the current quarter as of ${d}. Do not use quarters or years from before ${d} minus 12 months.`;
};

// ----------------------------------------------------
// ASSET-CLASS SCOPE (keeps Residential / Commercial / Industrial reports from mixing)
// ----------------------------------------------------
const ASSET_CLASS_SCOPE: Record<PropertyType, { label: string; include: string; exclude: string }> = {
  residential: {
    label: "RESIDENTIAL",
    include:
      "apartments/flats, villas, row houses, independent houses, residential plots and gated housing communities; residential sale prices (₹/sq.ft., ₹ Lakh/Cr ticket sizes); residential rents for 1/2/3/4 BHK homes; residential RERA registrations; housing sales, launches and absorption.",
    exclude:
      "office buildings, IT/SEZ parks, co-working, shops, showrooms, malls, high-street retail, commercial complexes, hotels, warehouses, logistics/industrial parks, MIDC/industrial land, and any commercial or industrial rents, lease rates, vacancy or yields. For a mixed-use project, report ONLY its residential component (flats/BHK units) and ignore its shops/offices.",
  },
  commercial: {
    label: "COMMERCIAL",
    include:
      "Grade A/B office buildings, IT/ITES & SEZ parks, co-working centres, retail shops, showrooms, high-street retail, malls and commercial complexes; commercial sale rates (₹/sq.ft.), office/retail lease rents (₹/sq.ft./month), vacancy, absorption and commercial yields.",
    exclude:
      "apartments/flats, BHK homes, villas, housing societies, residential plots and residential rents/prices, as well as warehouses, logistics parks, factories, MIDC/GIDC industrial land and industrial lease rates. For a mixed-use project, report ONLY its office/retail component and ignore its residential flats.",
  },
  industrial: {
    label: "INDUSTRIAL",
    include:
      "industrial parks, MIDC/GIDC/KIADB/SIPCOT/IDCO industrial estates, warehouses, logistics and fulfilment parks, factories, manufacturing sheds and industrial land; industrial land rates (₹/acre or ₹/sq.ft.), warehouse/shed lease rents (₹/sq.ft./month), industrial vacancy and occupier demand.",
    exclude:
      "apartments/flats, BHK homes, villas, residential plots and residential prices/rents, as well as office buildings, IT parks, co-working, shops, malls and retail/office lease rates. Mention a residential or commercial project ONLY as infrastructure/workforce context, never as a project row, price benchmark or supply figure.",
  },
};

/**
 * Hard rule that confines a report to the selected asset class. Used in the research (web-search)
 * prompt, the report prompt, and the final grounding block, so data from other asset classes that
 * shows up in search results is dropped instead of being mixed into the report.
 */
export function getAssetClassScopeRule(propertyType: PropertyType, target_area: string): string {
  const scope = ASSET_CLASS_SCOPE[propertyType] || ASSET_CLASS_SCOPE.residential;
  return `ASSET-CLASS SCOPE — ${scope.label} ONLY (MANDATORY, OVERRIDES EVERY OTHER INSTRUCTION)
This report covers ONLY the ${scope.label} property market of '${target_area}'.
- INCLUDE ONLY: ${scope.include}
- EXCLUDE COMPLETELY: ${scope.exclude}
- Every project row, competitor, developer, price, rent, yield, inventory/supply number, trend, pipeline launch and recommendation MUST belong to the ${scope.label} asset class. If a search result or research note covers another asset class, DROP it — do not use it as a project, a benchmark, or a supporting figure.
- Use city/market averages ONLY when the source states they are ${scope.label.toLowerCase()} figures. Never blend residential, commercial and industrial numbers into one average.
- If little ${scope.label.toLowerCase()} data exists, say so and use the ${scope.label.toLowerCase()} catchment benchmarks — never fill the gap with another asset class.
- EXCEPTION: futurePipeline.upcomingCompanies (companies setting up in the area) is demand context, not supply — list real companies of ANY industry there.`;
}

// ----------------------------------------------------
// RESALE / TRANSACTION RATE SOURCES (ranked by reliability)
// Feeds Competitor report section 14 "Rental & Investment".
// ----------------------------------------------------
export interface RankedRateSource {
  source: string;
  dataType: string;
  reliability: "Very high" | "High" | "High, subject to coverage" | "Medium" | "Low to medium";
}

export const RESALE_RATE_SOURCES: Record<PropertyType, RankedRateSource[]> = {
  industrial: [
    { source: "IGR Maharashtra – Index II & Sale Deed", dataType: "Registered transaction value", reliability: "Very high" },
    { source: "Sub-Registrar Office", dataType: "Certified transaction records", reliability: "Very high" },
    { source: "MIDC completed plot transfer", dataType: "Industrial leasehold transfer evidence, where accessible", reliability: "High" },
    { source: "CRE Matrix", dataType: "Registered property transaction intelligence", reliability: "High, subject to coverage" },
    { source: "Propstack", dataType: "Property transaction analytics", reliability: "High, subject to coverage" },
    { source: "Colliers", dataType: "Industrial land market benchmarks", reliability: "High" },
    { source: "Cushman & Wakefield", dataType: "Industrial market rates", reliability: "High" },
    { source: "Knight Frank", dataType: "Industrial and warehousing research", reliability: "High" },
    { source: "Local industrial brokers", dataType: "Asking and negotiated prices", reliability: "Medium" },
    { source: "Property listing websites", dataType: "Advertised asking prices", reliability: "Low to medium" },
  ],
  residential: [
    { source: "IGR Maharashtra – Index II & Sale Deed", dataType: "Registered transaction value", reliability: "Very high" },
    { source: "Sub-Registrar Office", dataType: "Certified transaction records", reliability: "Very high" },
    { source: "State RERA portal (e.g. MahaRERA)", dataType: "Registered project filings, sold units and declared rates", reliability: "High" },
    { source: "CRE Matrix", dataType: "Registered property transaction intelligence", reliability: "High, subject to coverage" },
    { source: "Propstack", dataType: "Property transaction analytics", reliability: "High, subject to coverage" },
    { source: "ANAROCK", dataType: "Residential price and absorption research", reliability: "High" },
    { source: "Knight Frank", dataType: "Residential market research", reliability: "High" },
    { source: "JLL / PropEquity", dataType: "Residential launch, sales and price benchmarks", reliability: "High" },
    { source: "Local residential brokers", dataType: "Asking and negotiated resale prices", reliability: "Medium" },
    { source: "Property listing websites (99acres, MagicBricks, Housing.com)", dataType: "Advertised asking prices", reliability: "Low to medium" },
  ],
  commercial: [
    { source: "IGR Maharashtra – Index II & Sale Deed", dataType: "Registered transaction value", reliability: "Very high" },
    { source: "Sub-Registrar Office", dataType: "Certified transaction records", reliability: "Very high" },
    { source: "Registered lease deeds (via IGR)", dataType: "Registered office/retail lease rentals", reliability: "High" },
    { source: "CRE Matrix", dataType: "Registered property transaction intelligence", reliability: "High, subject to coverage" },
    { source: "Propstack", dataType: "Property transaction analytics", reliability: "High, subject to coverage" },
    { source: "Colliers", dataType: "Office and retail market benchmarks", reliability: "High" },
    { source: "Cushman & Wakefield", dataType: "Office and retail market rates", reliability: "High" },
    { source: "CBRE / JLL", dataType: "Office leasing, vacancy and capital value research", reliability: "High" },
    { source: "Local commercial brokers", dataType: "Asking and negotiated prices/rents", reliability: "Medium" },
    { source: "Property listing websites", dataType: "Advertised asking prices", reliability: "Low to medium" },
  ],
};

/** Prompt block telling the AI to build section 14's resale-rate evidence from the ranked sources. */
export function getResaleRateSourcesRule(propertyType: PropertyType, target_area: string): string {
  const list = RESALE_RATE_SOURCES[propertyType] || RESALE_RATE_SOURCES.residential;
  const rows = list.map((s, i) => `${i + 1}. ${s.source} — ${s.dataType} — Reliability: ${s.reliability}`).join("\n");
  return `RESALE / TRANSACTION RATE SOURCES (MANDATORY FOR rentalInvestment, section 14)
Determine the resale/transaction rate for '${target_area}' from these sources, in this priority order (1 = most reliable):
${rows}
- rentalInvestment.resaleRateEvidence MUST contain EXACTLY these ${list.length} rows, in this order, with "rank" = "1"…"${list.length}", and "source", "dataType" and "reliability" copied exactly as above.
- "rateFound": the rate this source gives for '${target_area}' (₹/sq.ft., ₹/acre, ₹ Lakh/Cr, or ₹/sq.ft./month for leases — say which), ONLY if it appears in <GROUNDED_RESEARCH_CONTEXT>. Registry sources (IGR Index II, Sub-Registrar) are rarely online: if no figure was found, write "Not available in public sources — verify at source". Never invent a figure.
- "notes": where the figure comes from (report name/date, listing, broker survey) or what to check at the source.
- rentalYields[].averagePrice and capitalAppreciation MUST use the highest-ranked source that has a figure, and name that source (e.g. "₹6,200/sq.ft. (Knight Frank)"). Prefer registered transaction values over asking prices; never use listing-site asking prices when a higher-ranked figure exists.`;
}

export const getStrictRealDataRules = (target_area: string): string => {
  return `STRICT VERIFIED REAL-DATA RULES (ANTI-HALLUCINATION & CATCHMENT BENCHMARKING)
1. ZERO FABRICATION: NEVER invent, fabricate, or guess fictional project names, developer/builder names, industrial park names, or RERA numbers. Every project name, park name, and developer name MUST be a real, verifiable entity grounded in <GROUNDED_RESEARCH_CONTEXT> for '${target_area}' or its immediate city/district catchment.
2. IMMEDIATE CITY/DISTRICT CATCHMENT EXPANSION: If '${target_area}' is a dense inner-city neighborhood/CBD (for example, Shivajinagar in Pune) where 0 or fewer than 3 organized developments of the requested property type (such as Industrial/MIDC parks or Grade-A office campuses) exist directly inside its immediate 2 km pin code, DO NOT leave the report empty with "N/A" and "0"s! Instead:
   - Explicitly note in Key Observations that direct supply inside '${target_area}' is limited/non-existent due to urban zoning/density, and that this analysis benchmarks the verified competing supply in the immediate metropolitan/district catchment (e.g., Bhosari MIDC, Pimpri-Chinchwad MIDC, Chakan MIDC, Talegaon MIDC for Pune Industrial).
   - Populate the project/competitor tables with REAL, VERIFIED projects and developers from that immediate city/district catchment (clearly noting their sub-location/hub and actual km distance from '${target_area}').
3. RURAL / UNORGANIZED DISTRICT HONESTY: ONLY if <GROUNDED_RESEARCH_CONTEXT> shows 0 verified organized projects in BOTH '${target_area}' AND its surrounding district (e.g., a remote rural village like Baner, Kalahandi, Odisha), return a single honest project row stating "No verified organized projects found in ${target_area}" — and STILL provide practical, non-"N/A" local land/market strategy in the advisory sections.
4. ZERO "N/A" SPAM: NEVER fill analytical, buyer-decision, SWOT, positioning, or management-recommendation tables with repetitive "N/A" rows. Keep every number grounded in real verified benchmarks (using "Est. ..." for market-derived estimates and "Not publicly disclosed" only for an individual undisclosed metric).
5. The top-level companyName field must always be returned as an empty string "".`;
};

export const getMandatoryDataRules = (target_area: string): string => {
  return `MANDATORY DATA RULES
1. Populate every section in the provided schema using ONLY real, verifiable projects, developers, and market intelligence grounded in <GROUNDED_RESEARCH_CONTEXT> for '${target_area}' (or its verified immediate city/district catchment when the inner pin code has no direct supply of the selected property type).
2. NEVER invent fictional project names, developer names, or RERA registration numbers. Every competitor project and developer name MUST be a 100% real, verifiable entity.
3. INNER-CITY CATCHMENT BENCHMARKING (NO EMPTY N/A REPORTS): If '${target_area}' is an urban locality/CBD with zero or <3 direct projects of the selected asset class (e.g., Industrial parks inside a central city core), explicitly note that in Key Observations and populate ALL 19 sections using REAL, VERIFIED competing projects from the immediate city/district catchment (clearly stating their real micro-market/MIDC/hub and distance in km in distanceFromSubject, e.g., "12 km (Bhosari MIDC)", "28 km (Chakan MIDC)"). Do NOT output empty tables of "0" and "N/A"!
4. RURAL / UNORGANIZED DISTRICT HONESTY: ONLY when BOTH '${target_area}' AND its surrounding district have zero verified organized developments (confirmed by 0 live real estate sources in <GROUNDED_RESEARCH_CONTEXT>), include a single honest entry noting "No verified organized projects found in ${target_area}" rather than fabricating names — and still write substantive, actionable guidance (never repetitive "N/A" rows) in Customer Decision Analysis, SWOT, Positioning Strategy, and Management Recommendations.
5. Use real, specific numbers grounded in the research (e.g., "₹28–₹36/sq.ft./month", "₹14,200/sq.ft."). Where an exact metric (such as exact unsold unit count) is not publicly disclosed for a real project, write "Not publicly disclosed" or prefix a market-derived benchmark with "Est." — never fabricate fake precision.
6. Insight fields (reasoning, justification, impact, keyInsights, behaviourNote) must reflect genuine institutional analysis — NEVER write "N/A" in insight/strategy/recommendation fields.
7. executiveDashboard ratings must be exactly one of: "Strong", "Moderate", or "Weak". No other values, no emoji.
8. For swotAnalysis, include the subject project (isSubjectProject: true) followed by 3–5 real verified competitors (isSubjectProject: false) from '${target_area}' or its immediate city catchment.
9. Maintain a strict, objective, institutional tone. The top-level companyName field must always be returned as an empty string "".`;
};

// ----------------------------------------------------
// RESIDENTIAL PROMPTS (Strictly Grounded Real Data)
// ----------------------------------------------------
export function residentialResearchPrompt(target_area: string): string {
  return `Search Google right now for REAL, VERIFIED residential real estate data in "${target_area}, India" using live sources such as MagicBricks, 99acres, Housing.com, SquareYards, NoBroker, state RERA portals (e.g. MahaRERA, GujRERA, RERA Odisha, etc.), ANAROCK, Knight Frank, and JLL.

Find and list ONLY real, verifiable facts:
1. Actual active/recent residential projects in "${target_area}" with exact real Project Names, exact real Developer/Builder names, RERA status, possession timeline, BHK configurations, and real ₹/sq.ft. or ₹ Cr/Lakh prices.
2. Actual average property price per sq.ft., 12-month price trend, and average monthly rent for 1/2/3 BHK in "${target_area}".
3. Actual nearby infrastructure (highways, metro, IT hubs, schools, hospitals) and real upcoming launches.

CRITICAL: Report ONLY real projects and real developers that appear in your Google Search results. If "${target_area}" is a rural village or small locality with NO verified organized residential projects or builders, explicitly state: "NO VERIFIED ORGANIZED RESIDENTIAL PROJECTS FOUND IN ${target_area}" and report whatever real local land/market facts exist. NEVER invent or guess project or builder names.`;
}

export function residentialMarketPrompt({
  target_area,
  websiteLine,
  currentDate,
}: {
  target_area: string;
  websiteLine: string;
  currentDate?: string;
}): string {
  return `Act as a top-tier real estate market research firm (like JLL / Knight Frank / ANAROCK) with deep expertise in Indian residential micro-markets.
Create a strictly data-backed, factual, investor-grade market research report for:
Location: ${target_area}
${getSharedDateRule(currentDate)}
Radius: 2 KM
Market Type: Residential (Primary + Secondary Market)
${websiteLine}

DELIVERABLE STRUCTURE:
1. MICRO-MARKET SNAPSHOT
● Total active projects (based on real verified search data)
● Total estimated inventory
● Configuration split (1 / 2 / 3 / 4 BHK %)
● Market positioning (Mid / Premium / Luxury / Unorganized Rural if applicable)
2. PROJECT-LEVEL INTELLIGENCE TABLE
List ONLY real, verified projects from <GROUNDED_RESEARCH_CONTEXT> with:
● Project Name (real verified name only)
● Developer (real verified builder only)
● Stage (Launch / UC / Ready)
● Possession Timeline
● Total Units (or "Not publicly disclosed")
● Available Inventory (or "Not publicly disclosed")
● 2 BHK: Carpet + Price
● 3 BHK: Carpet + Price
● Price per sq ft (carpet/built-up as reported)
Also summarize aggregated supply totals based on verified data.
3. PRICING BENCHMARKING
● Lowest priced, highest priced, and average market price (₹/sq ft) from verified listings
● Segment classification (Mid / Upper Mid / Premium / Luxury) and % price gaps
4. DEMAND vs SUPPLY ANALYSIS
● Supply distribution, resale depth, rental demand trends, and real builder/developer market share from search findings
5. RENTAL & YIELD ANALYSIS
● Verified average monthly rents (1 / 2 / 3 BHK) and gross yield %
6. PRICE TREND ANALYSIS
● Last 12 months price movement (₹/sq ft), QoQ and YoY growth, and market phase conclusion
7. NEW LAUNCH & PIPELINE RISK
● Real upcoming projects/launches found in search, expected pricing, and impact assessment
8. DEVELOPER STRATEGY INSIGHTS
● Actionable configuration mix, ticket size, pricing strategy, differentiation levers, and pitfalls to avoid
9. FINAL INVESTMENT SUMMARY
● Ideal Buyer Profile, Market Position, Key Catalysts, Key Risks, Strategic Takeaways, and Final Verdict

${getStrictRealDataRules(target_area)}

You must structure the report EXACTLY according to the schema provided. Maintain a strict professional institutional tone throughout.`;
}

export function residentialCompetitorPrompt({
  target_area,
  website_line,
  currentDate,
}: {
  target_area: string;
  website_line: string;
  currentDate?: string;
}): string {
  return `Act as an elite real estate research and strategic consulting firm with the combined expertise of JLL, Knight Frank, ANAROCK, CBRE, and Colliers.

Produce an institutional-grade, boardroom-ready Competitor Intelligence Report delivering 360° factual insight into REAL competing residential projects in ${target_area}.

INPUT
Subject Location: ${target_area}
Micro-Market Radius: 2 KM
Market Type: Primary Residential Market
Analysis Period: Current Market + Last 12 Months + Upcoming 24 Months Pipeline
${getSharedDateRule(currentDate)}
${website_line}

The report must answer, strictly using verified evidence from <GROUNDED_RESEARCH_CONTEXT>:
- Who are the REAL competing projects and developers, and how are they positioned?
- Why are customers buying from them?
- What pricing strategy are they following?
- Which customer segments are they targeting, and what is their real digital/portal presence?
- How can a developer compete against them effectively?

${getMandatoryDataRules(target_area)}

Return ONLY valid JSON conforming exactly to the schema. No markdown, no code fences, no preamble.`;
}

// ----------------------------------------------------
// INDUSTRIAL PROMPTS (Strictly Grounded Real Data)
// ----------------------------------------------------
export function industrialResearchPrompt(target_area: string): string {
  return `Search Google right now for REAL, VERIFIED industrial, logistics, and warehousing real estate data in "${target_area}, India" using sources such as MIDC/GIDC/IDCO/KIADB/SIPCOT official industrial area portals, JLL Industrial, CBRE Logistics, Knight Frank Industrial, Colliers, 99acres Industrial, MagicBricks Commercial/Industrial, and real park operators (IndoSpace, ESR, Welspun One, Horizon Industrial Parks, Logos, NDR, etc.).

Find and list ONLY real, verifiable facts:
1. Actual industrial parks, MIDC/GIDC/IDCO zones, logistics parks, and warehousing clusters in "${target_area}" with exact real Park/Zone names and real Developer/Operator names.
2. Actual industrial land rates (₹/acre or ₹/sq.ft.) and warehouse lease rates (₹/sq.ft./month).
3. Actual occupier sectors (3PL, manufacturing, auto, FMCG, etc.), vacancy rates, and nearby expressways/freight corridors/ports.

CRITICAL: Report ONLY real industrial parks, industrial estates, and operators found in Google Search results. If "${target_area}" has NO verified organized industrial or logistics parks, explicitly state: "NO VERIFIED ORGANIZED INDUSTRIAL PARKS FOUND IN ${target_area}". NEVER invent fictional park or developer names.`;
}

export function industrialMarketPrompt({
  target_area,
  websiteLine,
  currentDate,
}: {
  target_area: string;
  websiteLine: string;
  currentDate?: string;
}): string {
  return `Act as a top-tier industrial real estate market research and advisory firm (like JLL Industrial / Knight Frank Industrial / CBRE Industrial & Logistics).
Create a strictly data-backed, factual, investor-grade industrial and logistics market research report for:
Location: ${target_area}
${getSharedDateRule(currentDate)}
Radius: 5-10 KM (Industrial micro-market corridor)
Market Type: Industrial & Logistics (Warehousing, Manufacturing, Industrial Parks, MIDC/GIDC/IDCO clusters)
${websiteLine}

DELIVERABLE STRUCTURE:
1. MICRO-MARKET SNAPSHOT (active real parks/clusters, inventory, grade split, positioning)
2. PROJECT-LEVEL INTELLIGENCE TABLE (ONLY real verified industrial parks, zones, and operators from <GROUNDED_RESEARCH_CONTEXT>)
3. PRICING BENCHMARKING (real land & lease rate spectrum, segment classification, % gaps)
4. DEMAND vs SUPPLY ANALYSIS (real occupier demand across 3PL, e-commerce, manufacturing, real developer/operator share)
5. LEASE & YIELD ANALYSIS (monthly lease rates ₹/sq ft/month and gross lease yields %)
6. PRICE & RENT TREND ANALYSIS (last 12 months rental & land price movement, QoQ, YoY)
7. NEW SUPPLY & EXPANSION RISK (real upcoming industrial/logistics parks found in search)
8. DEVELOPER & PARK OPERATOR STRATEGY INSIGHTS (specs, clear height, unit sizes, lease strategy, ESG/infrastructure)
9. FINAL INVESTMENT SUMMARY (occupier profiles, market position, catalysts, risks, takeaways, verdict)

${getStrictRealDataRules(target_area)}

You must structure the report EXACTLY according to the schema provided. Maintain a strict professional institutional tone throughout.`;
}

export function industrialCompetitorPrompt({
  target_area,
  website_line,
  currentDate,
}: {
  target_area: string;
  website_line: string;
  currentDate?: string;
}): string {
  return `Act as an elite industrial and commercial real estate research and strategy firm (JLL Industrial, CBRE Logistics, Colliers, Knight Frank).

Produce an institutional-grade, boardroom-ready Competitor Intelligence Report delivering 360° factual insight into REAL competing industrial and logistics parks in ${target_area}.

INPUT
Subject Location: ${target_area}
Micro-Market Radius: 5-10 KM Industrial Corridor
Market Type: Industrial & Logistics Parks (Warehousing / Manufacturing)
Analysis Period: Current Market + Last 12 Months + Upcoming 24 Months Pipeline
${getSharedDateRule(currentDate)}
${website_line}

${getMandatoryDataRules(target_area)}

Return ONLY valid JSON conforming exactly to the schema. No markdown, no code fences, no preamble.`;
}

// ----------------------------------------------------
// COMMERCIAL PROMPTS (Strictly Grounded Real Data)
// ----------------------------------------------------
export function commercialResearchPrompt(target_area: string): string {
  return `Search Google right now for REAL, VERIFIED commercial office and retail real estate data in "${target_area}, India" using live sources such as MagicBricks Commercial, 99acres Commercial, Housing.com, CBRE India, JLL India, Cushman & Wakefield, Knight Frank, Colliers, and state RERA portals.

Find and list ONLY real, verifiable facts:
1. Actual commercial office towers, IT/SEZ parks, malls, and retail complexes in "${target_area}" with exact real Project Names and exact real Developer/Landlord names.
2. Actual commercial sale rates (₹/sq.ft.), office/retail monthly lease rates (₹/sq.ft./month), vacancy rates, and gross yields.
3. Actual corporate/retail tenant demand, metro/transit connectivity, and real upcoming commercial projects.

CRITICAL: Report ONLY real commercial projects and real developers found in Google Search results. If "${target_area}" has NO verified organized commercial buildings or IT parks, explicitly state: "NO VERIFIED ORGANIZED COMMERCIAL DEVELOPMENTS FOUND IN ${target_area}". NEVER invent fictional commercial building or developer names.`;
}

export function commercialMarketPrompt({
  target_area,
  websiteLine,
  currentDate,
}: {
  target_area: string;
  websiteLine: string;
  currentDate?: string;
}): string {
  return `Act as a top-tier commercial real estate market research firm (like JLL Commercial / CBRE Office & Retail / Knight Frank / Cushman & Wakefield).
Create a strictly data-backed, factual, investor-grade commercial real estate market research report for:
Location: ${target_area}
${getSharedDateRule(currentDate)}
Radius: 2-3 KM Commercial Hub
Market Type: Commercial Real Estate (Grade A/B Office Buildings, IT/SEZ Parks, High-Street & Mall Retail)
${websiteLine}

DELIVERABLE STRUCTURE:
1. MICRO-MARKET SNAPSHOT (active real commercial developments, inventory, asset split, market positioning)
2. PROJECT-LEVEL INTELLIGENCE TABLE (ONLY real verified commercial projects & developers from <GROUNDED_RESEARCH_CONTEXT>)
3. PRICING BENCHMARKING (real sale & lease spectrum, Grade C/B/A/A+ segmentation, % price gaps)
4. DEMAND vs SUPPLY ANALYSIS (office vs retail supply, vacancy, tenant absorption, real developer market share)
5. RENTAL & LEASE YIELD ANALYSIS (monthly rent ₹/sq ft/month and gross yields %)
6. PRICE & RENTAL TREND ANALYSIS (last 12 months capital & rental trend, QoQ, YoY)
7. NEW SUPPLY & VACANCY RISK (real upcoming commercial projects found in search)
8. DEVELOPER & ASSET STRATEGY INSIGHTS (floor plates, strata vs pre-leased, green certifications, amenities)
9. FINAL INVESTMENT SUMMARY (tenant/buyer profiles, market position, catalysts, risks, takeaways, verdict)

${getStrictRealDataRules(target_area)}

You must structure the report EXACTLY according to the schema provided. Maintain a strict professional institutional tone throughout.`;
}

export function commercialCompetitorPrompt({
  target_area,
  website_line,
  currentDate,
}: {
  target_area: string;
  website_line: string;
  currentDate?: string;
}): string {
  return `Act as an elite commercial real estate research and corporate strategy firm (JLL Office, CBRE Advisory, Cushman & Wakefield, Colliers International).

Produce an institutional-grade, boardroom-ready Competitor Intelligence Report delivering 360° factual insight into REAL competing commercial office and retail projects in ${target_area}.

INPUT
Subject Location: ${target_area}
Micro-Market Radius: 2-3 KM Commercial Hub
Market Type: Commercial Real Estate (Office / Retail / IT Parks)
Analysis Period: Current Market + Last 12 Months + Upcoming 24 Months Pipeline
${getSharedDateRule(currentDate)}
${website_line}

${getMandatoryDataRules(target_area)}

Return ONLY valid JSON conforming exactly to the schema. No markdown, no code fences, no preamble.`;
}

// ----------------------------------------------------
// Unified Prompt Selectors
// ----------------------------------------------------
export function getResearchPrompt(
  propertyType: PropertyType,
  target_area: string,
  reportType: "market_research" | "competitor_research" = "market_research"
): string {
  const rateSources =
    reportType === "competitor_research"
      ? `\n\nALSO FIND resale/transaction rate evidence for "${target_area}" from each of these sources, in priority order, noting the figure, its unit, and the report/listing it came from:\n${(RESALE_RATE_SOURCES[propertyType] || RESALE_RATE_SOURCES.residential).map((s, i) => `${i + 1}. ${s.source} (${s.dataType})`).join("\n")}` +
        `\n\nALSO FIND the real companies setting up, expanding or recently announced in or near "${target_area}" (new plants, factories, offices, IT campuses, warehouses, hospitals, institutions). For each, note the exact company name and its type of industry (e.g. "Manufacturing of auto components", "IT services", "Warehousing & logistics").`
      : "";
  const base =
    propertyType === "industrial"
      ? industrialResearchPrompt(target_area)
      : propertyType === "commercial"
        ? commercialResearchPrompt(target_area)
        : residentialResearchPrompt(target_area);
  return `${base}

${getAssetClassScopeRule(propertyType, target_area)}
Search ONLY for this asset class, and leave other asset-class listings out of your notes entirely.${rateSources}`;
}

export function getMarketPrompt(
  propertyType: PropertyType,
  params: { target_area: string; websiteLine: string; currentDate?: string }
): string {
  const base =
    propertyType === "industrial"
      ? industrialMarketPrompt(params)
      : propertyType === "commercial"
        ? commercialMarketPrompt(params)
        : residentialMarketPrompt(params);
  return `${base}

${getAssetClassScopeRule(propertyType, params.target_area)}`;
}

export function getCompetitorPrompt(
  propertyType: PropertyType,
  params: { target_area: string; website_line: string; currentDate?: string }
): string {
  const base =
    propertyType === "industrial"
      ? industrialCompetitorPrompt(params)
      : propertyType === "commercial"
        ? commercialCompetitorPrompt(params)
        : residentialCompetitorPrompt(params);
  return `${base}

${getAssetClassScopeRule(propertyType, params.target_area)}

${getResaleRateSourcesRule(propertyType, params.target_area)}`;
}
