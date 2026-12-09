import "dotenv/config"; // load .env before anything reads process.env
import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { generateReport, chatAboutReport } from "./src/services/llm_service";
import { processAuctionChat } from "./src/services/auction_agent";
import { buildMarketResearchPdfBuffer, buildCompetitorResearchPdfBuffer } from "./src/services/export_service";
import { addJob } from "./src/services/scheduler_service";
import { initMonthlyScheduler } from "./src/services/monthly_runner";
import { geocodeQuery, verifyAreaLocation, validateTargetAreaFormat } from "./src/services/geocode_service";
import StaticMaps from "staticmaps";
import { loadProspects, getProspect, createProspect, updateProspect, deleteProspect, saveProspectRaw, appendAudit } from "./src/services/prospect_store";
import { researchProspect } from "./src/services/prospect_ai_service";
import { loadSources, addSource, updateSource, removeSource, scrapeAuctionSites } from "./src/services/multi_site_scraper";
import { assertPublicHttpUrl } from "./src/services/web_fetch_util";
import { reportCacheKey, getCachedReport, saveCachedReport, pruneReportCache, runOnce } from "./src/services/report_cache";

async function buildMapSnapshotBase64(
  center: { lat: number; lng: number },
  points: { latitude?: number; longitude?: number; isApproximateLocation?: boolean }[]
): Promise<string | undefined> {
  try {
    const maptilerKey = process.env.MAPTILER_API_KEY || "";
    const tileUrl = maptilerKey
      ? `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${maptilerKey}`
      : "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

    const map = new StaticMaps({
      width: 640,
      height: 400,
      tileUrl,
    });

    const pinGreenPath = path.join(process.cwd(), "src/assets/images/pin_green.svg");
    const pinGrayPath = path.join(process.cwd(), "src/assets/images/pin_gray.svg");

    points.forEach((p) => {
      if (p.latitude === undefined || p.longitude === undefined) return;
      map.addMarker({
        coord: [p.longitude, p.latitude], // note: [lng, lat] order
        img: p.isApproximateLocation ? pinGrayPath : pinGreenPath,
        width: 24,
        height: 24,
      });
    });

    await map.render([center.lng, center.lat], 13);
    const buffer = await map.image.buffer("image/png");
    return `data:image/png;base64,${buffer.toString("base64")}`;
  } catch (err) {
    console.error("[Static map snapshot failed]:", err);
    return undefined;
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Middleware to parse JSON request bodies
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // API routes go here FIRST
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Verify real Indian area location and resolve State name for double confirmation
  app.post("/api/location/verify", async (req: any, res: any) => {
    try {
      const targetArea = typeof req.body?.target_area === "string"
        ? req.body.target_area
        : typeof req.body?.targetArea === "string"
        ? req.body.targetArea
        : "";

      const formatErr = validateTargetAreaFormat(targetArea);
      if (formatErr) {
        return res.status(400).json({ valid: false, error: formatErr });
      }

      const result = await verifyAreaLocation(targetArea);
      res.setHeader("Content-Type", "application/json");
      if (!result.valid) {
        return res.status(200).json(result);
      }
      return res.json(result);
    } catch (error: any) {
      console.error("[API Location Verify Error]:", error);
      res.setHeader("Content-Type", "application/json");
      return res.status(500).json({
        valid: false,
        error: "Unable to verify target area at this moment. Please try again.",
      });
    }
  });

  // Structured report generator endpoint
  app.post("/api/research/generate", async (req: any, res: any) => {
    try {
      const { report_type, business_name, business_type, target_area, website_url, report_date } = req.body;
      const rawPropertyType = req.body.property_type || req.body.propertyType;
      const propertyType: "residential" | "industrial" | "commercial" =
        rawPropertyType === "industrial" || rawPropertyType === "commercial"
          ? rawPropertyType
          : "residential";

      const formatErr = validateTargetAreaFormat(target_area);
      if (formatErr) {
        return res.status(400).json({ error: formatErr });
      }

      // Restrict future report dates
      const todayIso = new Date().toISOString().split("T")[0];
      if (report_date && typeof report_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(report_date)) {
        // Allow small timezone drift (+1 day max for UTC vs local) only if needed, otherwise reject strictly future dates
        const maxAllowedDate = new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().split("T")[0];
        if (report_date > maxAllowedDate) {
          return res.status(400).json({ error: "Future dates are not allowed for Report Date. Please select today or an earlier date." });
        }
      }

      // Double-check that target_area actually exists in India before generating report
      const locationCheck = await verifyAreaLocation(target_area);
      if (!locationCheck.valid || !locationCheck.bestMatch) {
        return res.status(400).json({
          error: locationCheck.error || `Target area "${target_area}" could not be verified as a real location. Please enter a valid locality or city name.`,
        });
      }

      const verifiedTargetArea = target_area.trim();

      console.log(`[API Research Generate] Request received:`, {
        report_type,
        property_type: propertyType,
        business_name,
        business_type,
        target_area: verifiedTargetArea,
        verified_state: locationCheck.bestMatch.state,
        website_url,
      });

      const normalizedReportType = report_type === "competitor_research" ? "competitor_research" : "market_research";
      const cacheParts = {
        report_type: normalizedReportType,
        property_type: propertyType,
        target_area: verifiedTargetArea,
        website_url: website_url || "",
        // Reports for today share one key; an explicit past date gets its own.
        report_date: report_date && report_date < todayIso ? report_date : undefined,
      };
      const cacheKey = reportCacheKey(cacheParts);
      const regenerate = req.body.regenerate === true;

      // 1. Saved report from the last few days: no AI credits used.
      if (!regenerate) {
        const cached = getCachedReport(cacheKey);
        if (cached) {
          console.log(`[Report Cache] Hit for ${normalizedReportType}/${propertyType} "${verifiedTargetArea}" (saved ${new Date(cached.createdAt).toISOString()}). No AI call made.`);
          res.setHeader("Content-Type", "application/json");
          return res.json({ ...cached.report, cached: true, cachedAt: new Date(cached.createdAt).toISOString() });
        }
      }

      // 2. Identical report already being generated: wait for it instead of paying twice.
      const { value: report, joined } = await runOnce(cacheKey, async () => {
        const report = await generateReport({
          report_type: report_type === "competitor_research" ? "competitor_research" : "market_research",
          property_type: propertyType,
          business_name: business_name || "Hearthside Bakery",
          business_type: business_type || "Bakery Cafe",
          target_area: verifiedTargetArea,
          website_url: website_url || "",
          current_date: report_date || todayIso,
        });

        // Geocoding pass
        try {
          console.log(`[Geocoding] Starting geocoding pass for target area: ${verifiedTargetArea}`);
          const center =
            locationCheck.bestMatch && !isNaN(locationCheck.bestMatch.lat) && !isNaN(locationCheck.bestMatch.lng)
              ? { lat: locationCheck.bestMatch.lat, lng: locationCheck.bestMatch.lng }
              : await geocodeQuery(`${verifiedTargetArea}, India`);
          if (center) {
            report.mapCenter = center;

            // Get items depending on report type
            const items = report.reportType === "Competitor Research" 
              ? report.competitorDatabase 
              : report.projectIntelligence?.projects || [];

            if (items && items.length > 0) {
              // Sequential geocoding with an 8-second total budget so HTTP responses never hit proxy timeouts
              const geocodeDeadline = Date.now() + 8000;
              for (const item of items) {
                const assignApproximate = () => {
                  const latOffset = (Math.random() * 0.001 + 0.0005) * (Math.random() > 0.5 ? 1 : -1);
                  const lngOffset = (Math.random() * 0.001 + 0.0005) * (Math.random() > 0.5 ? 1 : -1);
                  item.latitude = center.lat + latOffset;
                  item.longitude = center.lng + lngOffset;
                  item.isApproximateLocation = true;
                };

                if (Date.now() >= geocodeDeadline) {
                  assignApproximate();
                  continue;
                }

                try {
                  const query = `${item.project}, ${target_area}, India`;
                  const itemCoords = await geocodeQuery(query);
                  if (itemCoords) {
                    item.latitude = itemCoords.lat;
                    item.longitude = itemCoords.lng;
                    item.isApproximateLocation = false;
                  } else {
                    assignApproximate();
                  }
                } catch {
                  assignApproximate();
                }
              }

              console.log(`[Geocoding] Generating static map snapshot via staticmaps...`);
              const base64Map = await Promise.race<string | undefined>([
                buildMapSnapshotBase64(center, items),
                new Promise<undefined>((resolve) => setTimeout(() => resolve(undefined), 6000)),
              ]);
              if (base64Map) {
                report.mapSnapshotBase64 = base64Map;
                console.log(`[Geocoding] Static map snapshot captured successfully.`);
              } else {
                console.log(`[Geocoding] Static map snapshot skipped (timeout or unavailable).`);
              }
            }
          } else {
            console.log(`[Geocoding] Could not geocode map center for: ${target_area}. Skipping map generation.`);
          }
        } catch (geocodeError) {
          console.error("[Geocoding Error] Map/Geocoding process failed:", geocodeError);
        }

        saveCachedReport(cacheKey, cacheParts, report);
        return report;
      });
      if (joined) {
        console.log(`[Report Cache] Joined an identical report already in progress for "${verifiedTargetArea}". No extra AI call made.`);
        res.setHeader("Content-Type", "application/json");
        return res.json({ ...report, cached: false });
      }

      // Fire-and-forget: optional job registration without sending emails
      (async () => {
        try {
          addJob({
            id: crypto.randomUUID(),
            reportType: report_type === "competitor_research" ? "competitor_research" : "market_research",
            propertyType: propertyType,
            targetArea: target_area,
            websiteUrl: website_url || "",
            businessName: business_name || "Hearthside Bakery",
            businessType: business_type || "Bakery Cafe",
            createdAt: new Date().toISOString(),
            monthsRemaining: 3,
            lastSentAt: new Date().toISOString(),
          });
        } catch (err) {
          console.error("[Background Task Failed] Registration error:", err);
        }
      })();

      res.setHeader("Content-Type", "application/json");
      return res.json({ ...report, cached: false });
    } catch (error: any) {
      res.setHeader("Content-Type", "application/json");
      if (error?.name === "AiTimeoutError") {
        return res.status(504).json({ error: error.message });
      }
      if (error?.statusCode === 429 || error?.status === 429) {
        return res.status(429).json({
          error: error?.message || "OpenAI API quota or rate limit reached. Please check billing at platform.openai.com.",
        });
      }
      console.error("[API Research Generate Error]:", error);
      if (error?.message === "AI service temporarily busy, please retry.") {
        return res.status(503).json({ error: "AI service temporarily busy, please retry." });
      }

      return res.status(500).json({
        error: error?.message || "An unexpected error occurred during report generation.",
      });
    }
  });

  // Chat about report endpoint
  app.post("/api/research/chat", async (req: any, res: any) => {
    try {
      const { report, history, user_message } = req.body;

      if (!report) {
        return res.status(400).json({ error: "Report data is required for contextual chat." });
      }
      if (!user_message) {
        return res.status(400).json({ error: "User message is required." });
      }

      console.log(`[API Research Chat] Contextual message received.`);
      const responseText = await chatAboutReport(report, history || [], user_message);
      return res.json({ response: responseText });
    } catch (error: any) {
      console.error("[API Research Chat Error]:", error);
      return res.status(500).json({
        error: error?.message || "An unexpected error occurred during chat conversation.",
      });
    }
  });

  // Bank Property Auction Finder Endpoint
  app.post("/api/auctions/chat", async (req: any, res: any) => {
    try {
      const { sessionId, userMessage, categoryFilter, propertyTypeContext, targetAreaContext } = req.body;

      if (!userMessage || typeof userMessage !== "string") {
        return res.status(400).json({ error: "userMessage is required." });
      }

      console.log(`[API Auctions Chat] Message received: "${userMessage}"`);

      const result = await processAuctionChat({
        sessionId,
        userMessage,
        categoryFilter,
        propertyTypeContext,
        targetAreaContext,
      });

      res.setHeader("Content-Type", "application/json");
      return res.json(result);
    } catch (error: any) {
      console.error("[API Auctions Chat Error]:", error);
      res.setHeader("Content-Type", "application/json");
      
      // SOP QC rule: never invent auction listings. Return an honest, empty result.
      return res.json({
        sessionId: req.body.sessionId || `session_${Date.now()}`,
        replyText:
          "The auction search could not be completed right now (" +
          (error?.message || "service error") +
          "). No listings are shown because BrickFour never displays placeholder auctions. Please retry, or use **Scrape My Websites** to pull listings directly from your saved auction sites.\n\n*Verify on the bank or e-auction portal before bidding. This is not legal advice or proof of title.*",
        results: [],
        meta: { totalResults: 0, registryCalls: 0, estimatedCostInr: 0, isRefinement: false },
      });
    }
  });

  // ---------------- Multi-website auction scraping (SOP §2 sourcing) ----------------
  app.get("/api/auction-sources", (_req: any, res: any) => {
    res.json(loadSources());
  });

  app.post("/api/auction-sources", async (req: any, res: any) => {
    const urls: string[] = Array.isArray(req.body?.urls)
      ? req.body.urls
      : typeof req.body?.url === "string"
      ? [req.body.url]
      : [];
    const added = [];
    const errors: { url: string; error: string }[] = [];
    for (const raw of urls.map((u) => String(u).trim()).filter(Boolean).slice(0, 50)) {
      try {
        await assertPublicHttpUrl(raw);
        added.push(addSource(raw, urls.length === 1 ? req.body?.label : undefined));
      } catch (e: any) {
        errors.push({ url: raw, error: e?.message || "Invalid URL" });
      }
    }
    res.json({ added, errors, sources: loadSources() });
  });

  app.patch("/api/auction-sources/:id", (req: any, res: any) => {
    const s = updateSource(req.params.id, req.body || {});
    if (!s) return res.status(404).json({ error: "Source not found" });
    res.json(s);
  });

  app.delete("/api/auction-sources/:id", (req: any, res: any) => {
    removeSource(req.params.id);
    res.json({ ok: true, sources: loadSources() });
  });

  app.post("/api/auctions/scrape", async (req: any, res: any) => {
    try {
      const body = req.body || {};
      const all = loadSources();
      let sites = Array.isArray(body.sourceIds) && body.sourceIds.length
        ? all.filter((s) => body.sourceIds.includes(s.id))
        : all.filter((s) => s.enabled);
      // Ad-hoc URLs (not saved) are allowed too
      if (Array.isArray(body.urls)) {
        for (const u of body.urls.map((x: any) => String(x).trim()).filter(Boolean)) {
          if (!sites.some((s) => s.url === u)) sites.push({ id: `adhoc_${sites.length}`, label: u, url: u, enabled: true, addedAt: new Date().toISOString() });
        }
      }
      if (!sites.length) return res.status(400).json({ error: "No auction websites selected. Add or enable at least one source." });
      sites = sites.slice(0, 25);
      console.log(`[Auction Scrape] Scraping ${sites.length} site(s)...`);
      const out = await scrapeAuctionSites(sites, {
        maxPages: Number(body.maxPages) || 2,
        useAI: body.useAI === "always" || body.useAI === "never" ? body.useAI : "auto",
        city: body.city,
        category: body.category,
        priceMin: Number(body.priceMin) || undefined,
        priceMax: Number(body.priceMax) || undefined,
        upcomingOnly: Boolean(body.upcomingOnly),
      });
      res.json(out);
    } catch (error: any) {
      console.error("[Auction Scrape Error]:", error);
      res.status(500).json({ error: error?.message || "Scraping failed" });
    }
  });

  // ---------------- Prospect register & analysis (SOP §2–§17) ----------------
  app.get("/api/prospects", (_req: any, res: any) => {
    res.json(loadProspects());
  });

  app.get("/api/prospects/:id", (req: any, res: any) => {
    const p = getProspect(req.params.id);
    if (!p) return res.status(404).json({ error: "Prospect not found" });
    res.json(p);
  });

  app.post("/api/prospects", (req: any, res: any) => {
    try {
      const p = createProspect(req.body?.register || {}, req.body?.by || "user");
      if (req.body?.fromAuction) appendAudit(p.id, "sourced", `Imported from auction listing: ${req.body.fromAuction}`, "system");
      res.json(getProspect(p.id));
    } catch (e: any) {
      res.status(500).json({ error: e?.message || "Could not create prospect" });
    }
  });

  app.put("/api/prospects/:id", (req: any, res: any) => {
    const p = updateProspect(req.params.id, req.body?.prospect, req.body?.by || "user");
    if (!p) return res.status(404).json({ error: "Prospect not found" });
    res.json(p);
  });

  app.delete("/api/prospects/:id", (req: any, res: any) => {
    const ok = deleteProspect(req.params.id);
    if (!ok) return res.status(404).json({ error: "Prospect not found" });
    res.json({ ok: true });
  });

  app.post("/api/prospects/:id/research", async (req: any, res: any) => {
    const p = getProspect(req.params.id);
    if (!p) return res.status(404).json({ error: "Prospect not found" });
    try {
      const research = await researchProspect(p);
      const latest = getProspect(req.params.id) || p;
      latest.aiResearch = research;
      latest.updatedAt = new Date().toISOString();
      latest.audit.push({
        at: latest.updatedAt,
        by: "AI",
        action: "AI research",
        detail: research.error ? `Completed with note: ${research.error}` : `Research generated with ${research.sources.length} web sources`,
      });
      if (latest.status === "NEW" || latest.status === "SCREENING") latest.status = "RESEARCH";
      saveProspectRaw(latest);
      res.json(latest);
    } catch (e: any) {
      console.error("[Prospect Research Error]:", e);
      res.status(500).json({ error: e?.message || "Research failed" });
    }
  });

  // Vite middleware setup for assets/frontend
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { 
        middlewareMode: true,
        hmr: false // Disable development HMR WebSocket connection
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log(`[Vite] Middleware active in development mode. HMR disabled.`);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log(`[Production] Static asset routing active.`);
  }

  // Initialize monthly job scheduler and run safety catch-up checks
  initMonthlyScheduler();
  pruneReportCache();
  setInterval(pruneReportCache, 24 * 60 * 60 * 1000).unref();

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
