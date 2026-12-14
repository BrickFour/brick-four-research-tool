import { PropertyType } from "../labels";

export interface LiveWebSource {
  id: number;
  title: string;
  url: string;
  publisher?: string;
  publishedAt?: string;
}

export interface LiveWebGroundingResult {
  contextText: string;
  sources: LiveWebSource[];
  articleCount: number;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Builds a strict location anchor from target_area so similarly named places in different
 * districts/states (e.g., "Baner, Kalahandi, Odisha" vs "Baner, Pune, Maharashtra")
 * never cross-contaminate search results.
 */
function buildLocationAnchor(targetArea: string): {
  quotedAnchor: string;
  plainAnchor: string;
  cityOrDistrict: string | null;
} {
  const parts = targetArea
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 0 && p.toLowerCase() !== "india");

  if (parts.length === 0) {
    return { quotedAnchor: `"${targetArea.trim()}"`, plainAnchor: targetArea.trim(), cityOrDistrict: null };
  }
  if (parts.length === 1) {
    return { quotedAnchor: `"${parts[0]}"`, plainAnchor: parts[0], cityOrDistrict: null };
  }
  // Use Locality + City/District (first two parts) to keep results accurate to the exact city/district
  const primaryParts = parts.slice(0, 2);
  return {
    quotedAnchor: primaryParts.map((p) => `"${p}"`).join(" "),
    plainAnchor: primaryParts.join(" "),
    cityOrDistrict: parts[1],
  };
}

interface RawRssItem {
  title: string;
  url: string;
  publisher: string;
  publishedAt: string;
}

async function fetchGoogleNewsRss(query: string): Promise<RawRssItem[]> {
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-IN&gl=IN&ceid=IN:en`;
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-IN,en;q=0.9",
      },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items: RawRssItem[] = [];
    const itemRegex = /<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>[\s\S]*?(?:<pubDate>([\s\S]*?)<\/pubDate>)?[\s\S]*?(?:<source[^>]*>([\s\S]*?)<\/source>)?[\s\S]*?<\/item>/g;

    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null) {
      const title = decodeHtmlEntities(match[1] || "");
      const link = (match[2] || "").trim();
      const pubDate = decodeHtmlEntities(match[3] || "");
      const sourceName = decodeHtmlEntities(match[4] || "");
      if (title && link) {
        items.push({
          title,
          url: link,
          publisher: sourceName,
          publishedAt: pubDate,
        });
      }
    }
    return items;
  } catch {
    return [];
  } finally {
    clearTimeout(timeoutId);
  }
}

async function fetchWikipediaSummary(plainAnchor: string): Promise<{ title: string; extract: string; url: string } | null> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(plainAnchor + " India")}&format=json&srlimit=3`;
    const searchRes = await fetch(searchUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "BrickfourResearch/1.0" },
    });
    if (!searchRes.ok) return null;
    const searchJson: any = await searchRes.json();
    const results: any[] = searchJson?.query?.search || [];
    if (results.length === 0) return null;

    // Require at least one token from plainAnchor to match the Wikipedia article title
    const anchorTokens = plainAnchor
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    const best = results.find((r) => {
      const tLower = String(r.title || "").toLowerCase();
      return anchorTokens.some((tok) => tLower.includes(tok));
    });
    if (!best?.title) return null;

    const extractUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=true&explaintext=true&titles=${encodeURIComponent(best.title)}&format=json`;
    const extractRes = await fetch(extractUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "BrickfourResearch/1.0" },
    });
    if (!extractRes.ok) return null;
    const extractJson: any = await extractRes.json();
    const pages = extractJson?.query?.pages || {};
    const page: any = Object.values(pages)[0];
    const extract = String(page?.extract || "").trim();
    if (!extract) return null;

    return {
      title: best.title,
      extract: extract.slice(0, 1200),
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(best.title.replace(/\s+/g, "_"))}`,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

function getPropertyQueries(propertyType: PropertyType, quotedAnchor: string): { label: string; query: string }[] {
  if (propertyType === "industrial") {
    return [
      { label: "Industrial Parks, MIDC/GIDC & Developers", query: `${quotedAnchor} industrial park OR warehouse OR MIDC OR GIDC OR logistics developer` },
      { label: "Industrial Land Rates, Rentals & Leasing", query: `${quotedAnchor} industrial land price OR warehouse rent OR sq ft OR leasing` },
      { label: "Infrastructure, Highways & Manufacturing Demand", query: `${quotedAnchor} industrial corridor OR freight OR highway OR manufacturing investment` },
    ];
  }
  if (propertyType === "commercial") {
    return [
      { label: "Commercial Projects, IT Parks & Developers", query: `${quotedAnchor} commercial project OR IT park OR office space OR mall developer` },
      { label: "Office & Retail Leasing Rates and Yields", query: `${quotedAnchor} office lease OR commercial rent OR sq ft OR real estate` },
      { label: "Corporate Demand, Metro & Business Infrastructure", query: `${quotedAnchor} corporate office OR GCC OR metro OR commercial hub` },
    ];
  }
  return [
    { label: "Residential Projects, Launches & Developers", query: `${quotedAnchor} residential project OR housing project OR apartments OR BHK OR RERA housing launch` },
    { label: "Housing Prices, Per Sq Ft Rates & Residential Rents", query: `${quotedAnchor} flat price OR apartment price OR housing prices OR BHK rent OR residential market` },
    { label: "Connectivity, Metro & Civic Infrastructure", query: `${quotedAnchor} metro OR infrastructure OR expressway OR IT hub OR civic` },
  ];
}

/**
 * Fetches live real-world Indian real estate news, project launches, pricing reports,
 * and geographic verification directly from Google News India RSS & Wikipedia API.
 * If an inner-city neighborhood has sparse direct supply for an asset class (e.g., Industrial
 * inside a dense CBD like Shivajinagar, Pune), automatically fetches verified immediate
 * City/District catchment benchmarks while keeping rural villages free of fabrication.
 */
export async function fetchLiveWebGrounding(
  targetArea: string,
  propertyType: PropertyType
): Promise<LiveWebGroundingResult> {
  const { quotedAnchor, plainAnchor, cityOrDistrict } = buildLocationAnchor(targetArea);
  const queryDefs = getPropertyQueries(propertyType, quotedAnchor);

  const [newsBuckets, wikiSummary] = await Promise.all([
    Promise.all(queryDefs.map(async (qd) => ({ label: qd.label, items: await fetchGoogleNewsRss(qd.query) }))),
    fetchWikipediaSummary(plainAnchor),
  ]);

  // Check if locality-level Project + Pricing buckets have enough direct coverage
  const directProjectAndPricingCount =
    (newsBuckets[0]?.items.length || 0) + (newsBuckets[1]?.items.length || 0);

  let catchmentBuckets: Array<{ label: string; items: RawRssItem[] }> = [];
  if (directProjectAndPricingCount < 6 && cityOrDistrict) {
    const catchmentQueryDefs = getPropertyQueries(propertyType, `"${cityOrDistrict}"`).slice(0, 2);
    catchmentBuckets = await Promise.all(
      catchmentQueryDefs.map(async (qd) => ({
        label: `Immediate ${cityOrDistrict} Catchment — ${qd.label}`,
        items: await fetchGoogleNewsRss(qd.query),
      }))
    );
  }

  const sources: LiveWebSource[] = [];
  const seenTitles = new Set<string>();
  const sections: string[] = [];

  sections.push(`=== LIVE WEB GROUNDING DIGEST FOR: "${targetArea}" (${propertyType.toUpperCase()}) ===`);
  sections.push(`Collection Date: ${new Date().toISOString().split("T")[0]}`);

  if (wikiSummary) {
    const wikiId = sources.length + 1;
    sources.push({
      id: wikiId,
      title: `${wikiSummary.title} — Wikipedia`,
      url: wikiSummary.url,
      publisher: "Wikipedia",
    });
    sections.push(`\n## VERIFIED LOCALITY PROFILE [${wikiId}]\n${wikiSummary.extract}`);
  } else {
    sections.push(`\n## VERIFIED LOCALITY PROFILE\nNo dedicated Wikipedia locality page found for "${plainAnchor}".`);
  }

  let totalDirectArticles = 0;
  let totalCatchmentArticles = 0;

  const appendBucket = (bucket: { label: string; items: RawRssItem[] }, isCatchment: boolean) => {
    const bucketLines: string[] = [];
    for (const item of bucket.items) {
      const normTitle = item.title.toLowerCase();
      if (seenTitles.has(normTitle)) continue;
      seenTitles.add(normTitle);
      if (bucketLines.length >= 10) break;

      const id = sources.length + 1;
      sources.push({
        id,
        title: item.title,
        url: item.url,
        publisher: item.publisher,
        publishedAt: item.publishedAt,
      });
      if (isCatchment) totalCatchmentArticles++;
      else totalDirectArticles++;
      const dateSuffix = item.publishedAt ? ` (${item.publishedAt.slice(0, 16)})` : "";
      bucketLines.push(`- [${id}] ${item.title}${dateSuffix}`);
    }

    if (bucketLines.length > 0) {
      sections.push(`\n## ${bucket.label.toUpperCase()}\n${bucketLines.join("\n")}`);
    }
  };

  for (const bucket of newsBuckets) {
    appendBucket(bucket, false);
  }
  for (const bucket of catchmentBuckets) {
    appendBucket(bucket, true);
  }

  const totalUniqueArticles = totalDirectArticles + totalCatchmentArticles;

  if (totalUniqueArticles === 0) {
    sections.push(
      `\n## LIVE REAL ESTATE MARKET COVERAGE STATUS\n` +
        `0 verified real-estate project launches, developer announcements, or organized market news articles were found in live Indian web search for "${targetArea}" or its surrounding district. ` +
        `This confirms that "${targetArea}" is likely a small rural village or unorganized market with NO verified organized/branded ${propertyType} developers. ` +
        `CRITICAL INSTRUCTION: DO NOT invent or fabricate fictional project names or builder names for "${targetArea}". State honestly in the project/competitor database that no verified organized ${propertyType} projects exist in "${targetArea}", while still providing practical, non-"N/A" local land/market guidance in the strategic sections.`
    );
  } else if (totalCatchmentArticles > 0 && cityOrDistrict) {
    sections.push(
      `\n## LIVE REAL ESTATE MARKET COVERAGE STATUS (CITY CATCHMENT EXPANSION ACTIVE)\n` +
        `Direct ${propertyType} project supply inside the immediate "${plainAnchor}" pin code is limited/absent (e.g., dense CBD or non-${propertyType} zoning), so ${totalCatchmentArticles} verified ${propertyType} project, developer, and pricing articles from the immediate **${cityOrDistrict} metropolitan/district catchment** have been included above. ` +
        `CRITICAL INSTRUCTION: Do NOT leave tables blank with "N/A" or "0". Explicitly note in Key Observations that direct ${propertyType} inventory inside "${plainAnchor}" is limited/absent and that this report benchmarks the active competing ${propertyType} supply in the immediate ${cityOrDistrict} catchment (clearly showing each project's real micro-market/MIDC/hub and distance in km from "${plainAnchor}"). Use ONLY real, verifiable developers and projects from the sources above and verified ${cityOrDistrict} ${propertyType} hubs — NEVER invent fictional names.`
    );
  } else {
    sections.push(
      `\n## LIVE REAL ESTATE MARKET COVERAGE STATUS\n` +
        `Found ${totalUniqueArticles} real Indian real estate & infrastructure articles for "${targetArea}". ` +
        `CRITICAL INSTRUCTION: Prioritize the REAL developers, projects, corporate tenants, pricing facts, and infrastructure projects cited above (referencing source IDs like [1], [2]). You may also include well-known, 100% real, verifiable Indian developers/projects actually located in "${targetArea}" ONLY if you are certain they exist in reality — NEVER invent fictional project or developer names, and NEVER leave strategic sections filled with "N/A".`
    );
  }

  return {
    contextText: sections.join("\n"),
    sources,
    articleCount: totalUniqueArticles,
  };
}
