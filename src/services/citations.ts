export interface CitationSource {
  id: number;
  title: string;
  url: string;
}

export const MAX_CITATIONS = 10;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

/** Strips markdown/bullet noise from a scraped page title and caps its length. */
function cleanTitle(title: string, url: string, maxLen = 95): string {
  let t = (title || "").replace(/^[\s#•*\-–—>]+/, "").replace(/\s+/g, " ").trim();
  if (!t) t = hostOf(url);
  if (t.length > maxLen) t = t.slice(0, maxLen - 1).trimEnd() + "…";
  return t;
}

/**
 * The citations shown in a report: the top 10 sources, renumbered 1–10.
 * Sources arrive ranked (pages the answer actually cited come first), so the
 * first entries are the most relevant. Within that ranking, entries with a real
 * page title are preferred over bare domain names.
 */
export function getTopCitations(sources: CitationSource[] | undefined, limit = MAX_CITATIONS): CitationSource[] {
  if (!sources || sources.length === 0) return [];

  const seenUrls = new Set<string>();
  const unique = sources.filter((s) => {
    if (!s?.url || seenUrls.has(s.url)) return false;
    seenUrls.add(s.url);
    return true;
  });

  const isTitled = (s: CitationSource) => {
    const t = cleanTitle(s.title, s.url);
    return t.length > 0 && t.toLowerCase() !== hostOf(s.url).toLowerCase();
  };

  const ranked = [...unique.filter(isTitled), ...unique.filter((s) => !isTitled(s))];

  return ranked.slice(0, limit).map((s, i) => ({ id: i + 1, title: cleanTitle(s.title, s.url), url: s.url }));
}
