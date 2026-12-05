import React, { useState, useEffect, useRef } from "react";
import { AuctionResult, AuctionChatResponse, AuctionSource, AuctionScrapeResponse, SiteScrapeReport } from "../types";
import {
  Building2,
  Home,
  Factory,
  Map as MapIcon,
  Search,
  X,
  Download,
  Send,
  ShieldCheck,
  Sparkles,
  Calendar,
  Landmark,
  MapPin,
  ExternalLink,
  Filter,
  IndianRupee,
  Globe,
  Plus,
  Trash2,
  RefreshCw,
  ClipboardList,
} from "lucide-react";
import logoImg from "../image/logo.jpeg";

interface AuctionFinderModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPropertyType?: "residential" | "industrial" | "commercial";
  defaultTargetArea?: string;
  onAnalyzeAsProspect?: (auction: AuctionResult) => void;
}

interface ChatMessage {
  id: string;
  sender: "user" | "assistant";
  text: string;
  timestamp: string;
  results?: AuctionResult[];
  meta?: AuctionChatResponse["meta"];
}

const PRESET_SUGGESTIONS = [
  { label: "Flats in Pune under 75 Lakhs", category: "Residential", prompt: "Find residential flats in Pune under 75 lakhs" },
  { label: "Industrial sheds in Morbi under 2 Cr", category: "Industrial", prompt: "Find industrial sheds and factories in Morbi under 2 crore" },
  { label: "Commercial offices in BKC Mumbai", category: "Commercial", prompt: "Find commercial office spaces in BKC Mumbai" },
  { label: "Plots in Bengaluru near airport", category: "Land", prompt: "Find land and plot auctions near Bengaluru airport" },
];

const StepTitle: React.FC<{ n: number; title: string; hint?: string }> = ({ n, title, hint }) => (
  <div className="flex items-center gap-2">
    <span className="w-6 h-6 shrink-0 rounded-full bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center">{n}</span>
    <div>
      <p className="text-[13px] font-bold text-zinc-900 leading-tight">{title}</p>
      {hint && <p className="text-[11px] text-zinc-500">{hint}</p>}
    </div>
  </div>
);

/** Plain-language status for a website (no technical jargon). */
function sourceStatus(s: Pick<AuctionSource, "lastStatus" | "lastCount">): { text: string; cls: string } {
  const msg = (s.lastStatus || "").toLowerCase();
  if (!s.lastStatus) return { text: "Not searched yet", cls: "bg-zinc-100 text-zinc-600 border-zinc-200" };
  if ((s.lastCount || 0) > 0) return { text: `✓ ${s.lastCount} auctions found`, cls: "bg-emerald-50 text-emerald-800 border-emerald-200" };
  if (msg.includes("403") || msg.includes("blocks")) return { text: "Website blocks automatic reading", cls: "bg-rose-50 text-rose-700 border-rose-200" };
  if (msg.includes("javascript") || msg.includes("login")) return { text: "Can't read this page — try a city/search page link", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  if (msg.includes("timed out")) return { text: "Website too slow — try again", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  if (msg.includes("pdf") && (msg.includes("openai") || msg.includes("ai extraction"))) return { text: "PDF needs AI key to read", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  if (msg.includes("no auction")) return { text: "No auctions found on this page", cls: "bg-amber-50 text-amber-800 border-amber-200" };
  return { text: s.lastStatus, cls: "bg-amber-50 text-amber-800 border-amber-200" };
}

export const AuctionFinderModal: React.FC<AuctionFinderModalProps> = ({
  isOpen,
  onClose,
  defaultPropertyType = "residential",
  defaultTargetArea = "",
  onAnalyzeAsProspect,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string>("");
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<"All" | "Residential" | "Commercial" | "Industrial" | "Land">("All");
  const [sortBy, setSortBy] = useState<"relevance" | "date" | "price_asc" | "price_desc">("relevance");
  const [currentResults, setCurrentResults] = useState<AuctionResult[]>([]);
  const [latestMeta, setLatestMeta] = useState<AuctionChatResponse["meta"] | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ---- Multi-website scraping state ----
  // Left column: "websites" (paste URLs & search) is the default first-time view
  const [leftTab, setLeftTab] = useState<"websites" | "chat">("websites");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [sources, setSources] = useState<AuctionSource[]>([]);
  const [newUrls, setNewUrls] = useState("");
  const [scraping, setScraping] = useState(false);
  const [scrapeReports, setScrapeReports] = useState<SiteScrapeReport[]>([]);
  const [scrapeOpts, setScrapeOpts] = useState({ maxPages: 2, useAI: "auto" as "auto" | "always" | "never", upcomingOnly: true, city: "" });
  const [sourceError, setSourceError] = useState<string | null>(null);

  const loadSources = async () => {
    try {
      const res = await fetch("/api/auction-sources");
      if (res.ok) setSources(await res.json());
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (isOpen) loadSources();
  }, [isOpen]);

  const handleAddSources = async () => {
    const urls = newUrls
      .split(/[\n,\s]+/)
      .map((u) => u.trim())
      .filter(Boolean)
      .map((u) => (/^https?:\/\//i.test(u) ? u : `https://${u}`));
    if (!urls.length) return;
    setSourceError(null);
    const res = await fetch("/api/auction-sources", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ urls }) });
    const data = await res.json();
    if (data.sources) setSources(data.sources);
    if (data.errors?.length) setSourceError(data.errors.map((e: any) => `${e.url}: ${e.error}`).join("; "));
    setNewUrls("");
  };

  const toggleSource = async (src: AuctionSource) => {
    setSources((prev) => prev.map((s) => (s.id === src.id ? { ...s, enabled: !s.enabled } : s)));
    await fetch(`/api/auction-sources/${src.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: !src.enabled }) });
  };

  const deleteSource = async (src: AuctionSource) => {
    const res = await fetch(`/api/auction-sources/${src.id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.sources) setSources(data.sources);
  };

  const handleScrape = async () => {
    const enabled = sources.filter((s) => s.enabled);
    if (!enabled.length) {
      setSourceError("Enable at least one website to scrape.");
      return;
    }
    setScraping(true);
    setSourceError(null);
    try {
      const res = await fetch("/api/auctions/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceIds: enabled.map((s) => s.id),
          maxPages: scrapeOpts.maxPages,
          useAI: scrapeOpts.useAI,
          upcomingOnly: scrapeOpts.upcomingOnly,
          city: scrapeOpts.city,
          category: activeCategoryFilter,
        }),
      });
      const data: AuctionScrapeResponse & { error?: string } = await res.json();
      if (!res.ok) throw new Error(data.error || `Scrape failed (${res.status})`);
      setScrapeReports(data.reports);
      setCurrentResults((prev) => {
        const map = new Map(prev.filter((r) => r.source !== "Scraped Website").map((r) => [r.id, r] as [string, AuctionResult]));
        data.results.forEach((r) => map.set(r.id, r));
        return [...map.values()];
      });
      const okSites = data.reports.filter((r) => r.ok).length;
      const lines = data.reports.map((r) => `• ${r.label}: ${r.message}`).join("\n");
      setMessages((prev) => [
        ...prev,
        {
          id: `scrape_${Date.now()}`,
          sender: "assistant",
          text: `Scraped ${data.reports.length} website(s): ${okSites} returned listings, ${data.results.length} unique property auction(s) after de-duplication${scrapeOpts.city ? ` matching "${scrapeOpts.city}"` : ""}.\n\n${lines}\n\n*Verify on the bank or e-auction portal before bidding. This is not legal advice or proof of title.*`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      loadSources();
    } catch (err: any) {
      setSourceError(err.message);
    } finally {
      setScraping(false);
    }
  };

  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const initialLocation = defaultTargetArea || "Pune";
      const initialCatText =
        defaultPropertyType === "industrial"
          ? "Industrial"
          : defaultPropertyType === "commercial"
          ? "Commercial"
          : "Residential";
      const initialPrompt = `Find ${initialCatText.toLowerCase()} property auctions in ${initialLocation}`;

      const welcomeMsg: ChatMessage = {
        id: "welcome",
        sender: "assistant",
        text: `Welcome to Brickfour Bank Property Auction Finder!\n\nI can help you locate live bank e-auctions across India for Residential, Commercial, Industrial, and Land properties. Simply ask a question or click a suggestion below.`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages([welcomeMsg]);

      if (defaultTargetArea && !/\d/.test(defaultTargetArea)) {
        handleSendMessage(initialPrompt);
      }
    }
  }, [isOpen, defaultTargetArea, defaultPropertyType]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  if (!isOpen) return null;

  const handleSendMessage = async (textToSend?: string) => {
    const prompt = (textToSend || inputText).trim();
    if (!prompt || loading) return;

    const userMsgId = `usr_${Date.now()}`;
    const newMsg: ChatMessage = {
      id: userMsgId,
      sender: "user",
      text: prompt,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, newMsg]);
    if (!textToSend) setInputText("");
    setLoading(true);

    try {
      const res = await fetch("/api/auctions/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          userMessage: prompt,
          categoryFilter: activeCategoryFilter,
          propertyTypeContext: defaultPropertyType,
          targetAreaContext: defaultTargetArea,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned status ${res.status}`);
      }

      const data: AuctionChatResponse = await res.json();
      setSessionId(data.sessionId);

      const assistantMsg: ChatMessage = {
        id: `asst_${Date.now()}`,
        sender: "assistant",
        text: data.replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        results: data.results,
        meta: data.meta,
      };

      setMessages((prev) => [...prev, assistantMsg]);
      if (Array.isArray(data.results) && !data.meta?.clarificationNeeded) {
        setCurrentResults(data.results);
      }
      if (data.meta) {
        setLatestMeta(data.meta);
      }
    } catch (err: any) {
      console.error("[Auction Finder Error]:", err);
      const errorMsg: ChatMessage = {
        id: `err_${Date.now()}`,
        sender: "assistant",
        text: `Sorry, we encountered an error while retrieving property auctions: ${err.message || "Please try again in a few moments."}\n\n*Verify on the bank or e-auction portal before bidding. This is not legal advice or proof of title.*`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetClick = (suggestionPrompt: string) => {
    setInputText(suggestionPrompt);
    handleSendMessage(suggestionPrompt);
  };

  // Filter & Sort results displayed
  let displayedResults = [...currentResults];
  if (activeCategoryFilter !== "All") {
    displayedResults = displayedResults.filter(
      (r) => r.category.toLowerCase() === activeCategoryFilter.toLowerCase()
    );
  }

  if (sortBy === "price_asc") {
    displayedResults.sort((a, b) => a.reservePriceInr - b.reservePriceInr);
  } else if (sortBy === "price_desc") {
    displayedResults.sort((a, b) => b.reservePriceInr - a.reservePriceInr);
  } else if (sortBy === "date") {
    displayedResults.sort((a, b) => (a.auctionDate || "9999").localeCompare(b.auctionDate || "9999"));
  }

  // Export CSV handler
  const handleExportCSV = () => {
    if (displayedResults.length === 0) return;

    const headers = [
      "Title",
      "Bank / Issuer",
      "Category",
      "Address",
      "Locality",
      "District",
      "State",
      "Pincode",
      "Reserve Price (INR)",
      "Reserve Price Formatted",
      "EMD (INR)",
      "Auction Date",
      "Countdown",
      "Source",
      "Notice URL",
      "Source Site",
      "Listing Reference",
      "Date Accessed",
      "Extraction Method",
      "Area",
      "Possession",
      "Bid Deadline",
    ];

    const rows = displayedResults.map((r) => [
      `"${(r.title || "").replace(/"/g, '""')}"`,
      `"${(r.bankOrIssuer || "").replace(/"/g, '""')}"`,
      `"${r.category}"`,
      `"${(r.address || "").replace(/"/g, '""')}"`,
      `"${(r.locality || "").replace(/"/g, '""')}"`,
      `"${(r.district || "").replace(/"/g, '""')}"`,
      `"${(r.state || "").replace(/"/g, '""')}"`,
      `"${r.pincode || ""}"`,
      r.reservePriceInr,
      `"${r.reservePriceFormatted}"`,
      r.emdInr || 0,
      `"${r.auctionDate}"`,
      `"${r.countdownText}"`,
      `"${r.source}"`,
      `"${r.noticeUrl || ""}"`,
      `"${(r.sourceSite || "").replace(/"/g, '""')}"`,
      `"${r.listingReference || ""}"`,
      `"${r.dateAccessed || ""}"`,
      `"${r.extractionMethod || ""}"`,
      `"${(r.areaText || "").replace(/"/g, '""')}"`,
      `"${(r.possessionText || "").replace(/"/g, '""')}"`,
      `"${r.lastDateOfBid || ""}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Brickfour_Bank_Auctions_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-zinc-900/75 backdrop-blur-sm overflow-hidden font-sans"
      onClick={onClose}
    >
      <div
        className="relative w-[98vw] max-w-7xl h-[94vh] bg-white border-2 border-zinc-300 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-zinc-900"
        onClick={(e) => e.stopPropagation()}
        id="auction-finder-modal-container"
      >
        {/* Top Corporate Accent Line matching Landing Page */}
        <div className="h-1 w-full shrink-0" style={{ background: "linear-gradient(to right, #023b77, #039583)" }} />

        {/* Header Bar matching Market & Competitor Research Modals */}
        <div className="flex items-center justify-between px-6 sm:px-8 py-4 bg-zinc-100 border-b-2 border-zinc-200 shrink-0">
          <div className="flex items-center gap-4">
            <div className="p-2 bg-white rounded-xl border border-zinc-200 shadow-xs flex items-center justify-center shrink-0">
              <img src={logoImg} alt="Brickfour Logo" className="h-9 w-auto object-contain" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs uppercase font-bold tracking-widest text-emerald-800 font-mono">
                  Live Registry &amp; Web Intelligence
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 tracking-tight leading-tight">
                Bank Property Auction Finder
              </h2>
              <p className="text-xs text-zinc-600 mt-0.5 hidden sm:block">
                Discover Indian bank e-auctions (SBI, PNB, Canara, HDFC, BOB) across Residential, Commercial, Industrial, and Land
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {displayedResults.length > 0 && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-4 py-2 text-xs font-semibold text-emerald-800 bg-white hover:bg-emerald-50 border border-emerald-300 rounded-xl shadow-xs transition cursor-pointer"
              >
                <Download size={15} className="text-emerald-700" />
                <span>Export CSV ({displayedResults.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-zinc-600 hover:text-zinc-950 hover:bg-zinc-200 transition-colors cursor-pointer"
              title="Close Auction Finder"
            >
              <X size={26} />
            </button>
          </div>
        </div>

        {/* Category Tabs & Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 sm:px-8 py-3 bg-zinc-50 border-b border-zinc-200 text-xs shrink-0">
          <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
            <span className="text-zinc-500 font-bold uppercase tracking-wider mr-2 flex items-center gap-1 text-[11px]">
              <Filter size={13} className="text-emerald-700" /> Category:
            </span>
            {(["All", "Residential", "Commercial", "Industrial", "Land"] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                  activeCategoryFilter === cat
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {cat === "Residential" && <Home size={13} />}
                {cat === "Commercial" && <Building2 size={13} />}
                {cat === "Industrial" && <Factory size={13} />}
                {cat === "Land" && <MapIcon size={13} />}
                {cat}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-zinc-500 font-bold uppercase tracking-wider text-[11px]">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="bg-white text-zinc-800 border border-zinc-300 rounded-lg px-3 py-1.5 text-xs font-medium focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 outline-none cursor-pointer"
            >
              <option value="relevance">Best Match (Locality &amp; Date)</option>
              <option value="date">Auction Date (Soonest First)</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Main Body - Split Layout */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden bg-zinc-50/50 min-h-0">
          {/* Left Column: Chat Conversation */}
          <div className="w-full lg:w-5/12 flex flex-col border-b lg:border-b-0 lg:border-r border-zinc-200 bg-white min-h-0">
            {/* Left column tabs */}
            <div className="flex shrink-0 border-b border-zinc-200 bg-zinc-50">
              {([
                { id: "websites", label: "Search Auction Websites", icon: <Globe size={14} /> },
                { id: "chat", label: "Ask AI Chat", icon: <Sparkles size={14} /> },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id)}
                  className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-3 text-xs font-bold border-b-2 transition cursor-pointer ${
                    leftTab === t.id ? "border-indigo-700 text-indigo-800 bg-white" : "border-transparent text-zinc-500 hover:text-zinc-800"
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>

            {leftTab === "websites" ? (
              <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
                {/* How it works */}
                <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-900">
                  <p className="font-bold text-[13px] mb-1">How it works</p>
                  <p className="leading-relaxed">
                    Paste the links of bank auction websites, choose which ones to search, then press <b>Search Auctions</b>. We read those pages and list every property auction on the right, with a link to the original notice.
                  </p>
                </div>

                {/* Step 1 */}
                <div className="space-y-2">
                  <StepTitle n={1} title="Add auction website links" hint="One link per line. You can paste many at once." />
                  <textarea
                    value={newUrls}
                    onChange={(e) => setNewUrls(e.target.value)}
                    rows={3}
                    placeholder={"Example:\nhttps://foreclosureindia.com/bank-auctions/nashik\nhttps://www.your-bank.com/e-auction-notices"}
                    className="w-full bg-white border border-zinc-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-zinc-500">Quick add:</span>
                    {["pune", "mumbai", "nashik", "nagpur", "bengaluru"].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewUrls((v) => (v.trim() ? v.trim() + "\n" : "") + `https://foreclosureindia.com/bank-auctions/${c}`)}
                        className="px-2 py-1 rounded-md border border-zinc-200 bg-white hover:bg-indigo-50 text-[11px] capitalize cursor-pointer"
                      >
                        + {c}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleAddSources}
                    disabled={!newUrls.trim()}
                    className="w-full flex items-center justify-center gap-1.5 px-3 py-2 font-bold text-indigo-800 bg-white border-2 border-indigo-300 rounded-xl hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Plus size={14} /> Add to my website list
                  </button>
                  {sourceError && <p className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{sourceError}</p>}
                </div>

                {/* Step 2 */}
                <div className="space-y-2">
                  <div className="flex items-end justify-between gap-2">
                    <StepTitle n={2} title="Tick the websites to search" hint={`${sources.filter((x) => x.enabled).length} of ${sources.length} selected`} />
                    {sources.length > 0 && (
                      <button
                        type="button"
                        className="text-[11px] font-semibold text-indigo-700 hover:underline cursor-pointer shrink-0"
                        onClick={() => {
                          const allOn = sources.every((x) => x.enabled);
                          sources.forEach((x) => { if (x.enabled === allOn) toggleSource(x); });
                        }}
                      >
                        {sources.every((x) => x.enabled) ? "Unselect all" : "Select all"}
                      </button>
                    )}
                  </div>
                  <div className="border border-zinc-200 rounded-xl divide-y divide-zinc-100 overflow-hidden">
                    {sources.length === 0 && <p className="p-3 text-zinc-500">Your list is empty — add a link in step 1.</p>}
                    {sources.map((src) => {
                      const st = sourceStatus(src);
                      return (
                        <label key={src.id} className={`flex items-start gap-2.5 p-3 cursor-pointer hover:bg-zinc-50 ${src.enabled ? "bg-indigo-50/40" : ""}`}>
                          <input type="checkbox" className="mt-0.5 w-4 h-4 accent-indigo-700" checked={src.enabled} onChange={() => toggleSource(src)} />
                          <div className="flex-1 min-w-0">
                            <div className="font-semibold text-zinc-800 truncate">{src.label}</div>
                            <div className="text-[11px] text-zinc-500 truncate" title={src.url}>{src.url}</div>
                            <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls}`}>{st.text}</span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => { e.preventDefault(); deleteSource(src); }}
                            className="p-1 text-zinc-400 hover:text-rose-600 hover:bg-rose-50 rounded cursor-pointer"
                            title="Remove from list"
                          >
                            <Trash2 size={14} />
                          </button>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Step 3 */}
                <div className="space-y-2">
                  <StepTitle n={3} title="Search" hint="Optional filters" />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={scrapeOpts.city}
                      onChange={(e) => setScrapeOpts({ ...scrapeOpts, city: e.target.value })}
                      placeholder="City or area (optional)"
                      className="px-3 py-2 border border-zinc-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-200"
                    />
                    <label className="flex items-center gap-2 px-3 py-2 border border-zinc-200 rounded-xl cursor-pointer">
                      <input type="checkbox" className="accent-indigo-700" checked={scrapeOpts.upcomingOnly} onChange={(e) => setScrapeOpts({ ...scrapeOpts, upcomingOnly: e.target.checked })} />
                      Hide past auctions
                    </label>
                  </div>
                  <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="text-[11px] text-zinc-500 hover:text-zinc-800 cursor-pointer">
                    {showAdvanced ? "▾" : "▸"} Advanced options
                  </button>
                  {showAdvanced && (
                    <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-zinc-50 border border-zinc-200">
                      <label className="space-y-1">
                        <span className="block text-[11px] text-zinc-600">Pages to read per website</span>
                        <input type="number" min={1} max={10} value={scrapeOpts.maxPages} onChange={(e) => setScrapeOpts({ ...scrapeOpts, maxPages: Number(e.target.value) || 1 })} className="w-full px-2 py-1.5 border border-zinc-300 rounded-lg" />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-zinc-600">Use AI for hard-to-read pages</span>
                        <select value={scrapeOpts.useAI} onChange={(e) => setScrapeOpts({ ...scrapeOpts, useAI: e.target.value as any })} className="w-full px-2 py-1.5 border border-zinc-300 rounded-lg">
                          <option value="auto">Only when needed</option>
                          <option value="always">Always</option>
                          <option value="never">Never</option>
                        </select>
                      </label>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleScrape}
                    disabled={scraping || sources.filter((x) => x.enabled).length === 0}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-bold text-white bg-indigo-700 hover:bg-indigo-800 rounded-xl shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {scraping ? <RefreshCw size={16} className="animate-spin" /> : <Search size={16} />}
                    {scraping
                      ? "Reading websites… this can take up to a minute"
                      : sources.filter((x) => x.enabled).length === 0
                      ? "Select at least one website"
                      : `Search Auctions on ${sources.filter((x) => x.enabled).length} website${sources.filter((x) => x.enabled).length > 1 ? "s" : ""}`}
                  </button>
                </div>

                {/* Results summary */}
                {scrapeReports.length > 0 && !scraping && (
                  <div className="space-y-1.5">
                    <p className="font-bold text-zinc-800">Last search</p>
                    {scrapeReports.map((r) => {
                      const st = sourceStatus({ lastCount: r.itemsFound, lastStatus: r.message } as AuctionSource);
                      return (
                        <div key={r.url} className="flex items-center justify-between gap-2 p-2 rounded-lg border border-zinc-200">
                          <span className="font-semibold text-zinc-800 truncate">{r.label}</span>
                          <span className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${st.cls}`}>{st.text}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="text-[10px] text-zinc-400 leading-relaxed">
                  Tip: a city or search-results page works better than a website's home page. Some sites need a login or block automatic reading — they are marked in red, and you can open them yourself.
                </p>
              </div>
            ) : (
            <>
            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-white">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  <div
                    className={`max-w-[90%] p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed ${
                      msg.sender === "user"
                        ? "bg-emerald-700 text-white font-medium rounded-tr-none shadow-sm"
                        : "bg-zinc-100 text-zinc-800 border border-zinc-200 rounded-tl-none"
                    }`}
                  >
                    <p className="whitespace-pre-line">{msg.text}</p>
                    <span
                      className={`block text-[10px] mt-1.5 text-right font-mono ${
                        msg.sender === "user" ? "text-emerald-100" : "text-zinc-400"
                      }`}
                    >
                      {msg.timestamp}
                    </span>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-800 font-medium animate-pulse">
                  <Sparkles size={15} className="text-emerald-700 animate-spin shrink-0" />
                  <span>Searching bank e-auction portals &amp; official property registries...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Suggestions */}
            <div className="p-3.5 bg-zinc-50 border-t border-zinc-200">
              <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 mb-2 flex items-center gap-1">
                <Sparkles size={13} className="text-emerald-700" /> Suggested:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_SUGGESTIONS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePresetClick(preset.prompt)}
                    className="px-2.5 py-1.5 text-[11px] font-medium bg-white hover:bg-emerald-50 text-zinc-700 hover:text-emerald-800 border border-zinc-200 hover:border-emerald-300 rounded-lg transition text-left cursor-pointer shadow-2xs"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Input Box */}
            <div className="p-3.5 bg-white border-t border-zinc-200">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Ask for flats, industrial sheds, offices or plots..."
                  className="flex-1 bg-white border border-zinc-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-zinc-800 placeholder-zinc-400 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition"
                />
                <button
                  type="submit"
                  disabled={loading || !inputText.trim()}
                  className="p-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold disabled:opacity-40 disabled:hover:bg-emerald-700 transition shadow-sm cursor-pointer"
                  title="Send message"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
            </>
            )}
          </div>

          {/* Right Column: Interactive Result Cards */}
          <div className="w-full lg:w-7/12 flex flex-col bg-zinc-50/70 overflow-hidden min-h-0">
            {/* Results Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-3 bg-white border-b border-zinc-200 text-xs shrink-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-zinc-900">
                  Auction Listings Found ({displayedResults.length})
                </span>
                {latestMeta && (
                  <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-600 border border-zinc-200">
                    Registry Calls: {latestMeta.registryCalls} (Est. Cost: ₹{latestMeta.estimatedCostInr.toFixed(2)})
                  </span>
                )}
              </div>
              <span className="text-[11px] text-zinc-500 font-medium">
                Sorted by: {sortBy === "relevance" ? "Locality & Date" : sortBy === "date" ? "Date" : sortBy === "price_asc" ? "Price Low-High" : "Price High-Low"}
              </span>
            </div>

            {/* Results Grid Scrollable */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
              {displayedResults.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center p-8 text-center text-zinc-500 space-y-3">
                  <div className="p-4 rounded-2xl bg-white border border-zinc-200 text-zinc-400 shadow-xs">
                    <Search size={36} />
                  </div>
                  <h4 className="text-sm font-bold text-zinc-800">{scraping ? "Reading auction websites…" : "No auctions yet"}</h4>
                  <p className="text-xs text-zinc-500 max-w-md leading-relaxed">
                    {scraping
                      ? "Results will appear here as soon as the websites have been read."
                      : "Add auction website links on the left, tick the ones you want, and press Search Auctions. Matching property auctions will be listed here."}
                  </p>
                </div>
              ) : (
                displayedResults.map((auction) => (
                  <div
                    key={auction.id}
                    className="p-4 sm:p-5 rounded-xl bg-white border border-zinc-200 hover:border-emerald-400 transition shadow-xs hover:shadow-md space-y-3 group"
                  >
                    {/* Card Top Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-center flex-wrap gap-1.5">
                          <span
                            className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${
                              auction.category === "Residential"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                : auction.category === "Industrial"
                                ? "bg-teal-50 text-teal-800 border-teal-200"
                                : auction.category === "Commercial"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-zinc-100 text-zinc-700 border-zinc-300"
                            }`}
                          >
                            {auction.category}
                          </span>

                          <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-zinc-100 text-zinc-700 border border-zinc-200 flex items-center gap-1">
                            <Landmark size={11} className="text-zinc-500" />
                            {auction.bankOrIssuer}
                          </span>

                          <span
                            className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full border ${
                              auction.source === "Official Registry"
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : "bg-sky-50 text-sky-800 border-sky-200"
                            }`}
                          >
                            {auction.source === "Official Registry"
                              ? "Official Registry"
                              : auction.source === "Scraped Website"
                              ? `Scraped: ${auction.sourceSite || "website"}`
                              : auction.noticeUrl?.includes("foreclosureindia.com")
                              ? "ForeclosureIndia Notice"
                              : "Web - verify on official notice"}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-zinc-900 group-hover:text-emerald-800 transition line-clamp-2">
                          {auction.title}
                        </h3>
                      </div>

                      <div className="text-right shrink-0 pl-2">
                        <div className="text-base sm:text-lg font-extrabold text-emerald-800 font-mono">
                          {auction.reservePriceFormatted}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider font-bold text-zinc-500">
                          Reserve Price
                        </div>
                      </div>
                    </div>

                    {/* Card Location & EMD */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-600 pt-2.5 border-t border-zinc-100">
                      <div className="flex items-center gap-1.5">
                        <MapPin size={14} className="text-emerald-700 shrink-0" />
                        <span className="truncate font-medium text-zinc-700">{auction.address}</span>
                      </div>
                      <div className="flex items-center gap-1.5 sm:justify-end">
                        <IndianRupee size={14} className="text-indigo-700 shrink-0" />
                        <span className="font-medium text-zinc-700">
                          EMD: <span className="font-mono font-semibold text-zinc-900">{auction.emdFormatted || "Check Notice"}</span>
                        </span>
                      </div>
                    </div>

                    {(auction.areaText || auction.possessionText || auction.lastDateOfBid || auction.listingReference) && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-zinc-600">
                        {auction.listingReference && <span>Ref: <b className="font-mono">{auction.listingReference}</b></span>}
                        {auction.areaText && <span>Area: {auction.areaText}</span>}
                        {auction.possessionText && <span>Possession: {auction.possessionText}</span>}
                        {auction.lastDateOfBid && <span>Bid deadline: <b className="font-mono">{auction.lastDateOfBid}</b></span>}
                        {auction.dateAccessed && <span className="text-zinc-400">Accessed {auction.dateAccessed}</span>}
                      </div>
                    )}

                    {/* Card Footer: Date Countdown & Link */}
                    <div className="flex items-center justify-between pt-2.5 border-t border-zinc-100 text-xs">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-zinc-400" />
                        <span className="text-zinc-800 font-mono font-semibold">{auction.auctionDate}</span>
                        <span
                          className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full border ${
                            auction.countdownText.includes("Expired")
                              ? "bg-rose-50 text-rose-700 border-rose-200"
                              : auction.countdownText === "Today" || auction.countdownText === "Tomorrow"
                              ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                              : "bg-zinc-100 text-zinc-700 border-zinc-200"
                          }`}
                        >
                          {auction.countdownText}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                      {onAnalyzeAsProspect && (
                        <button
                          type="button"
                          onClick={() => onAnalyzeAsProspect(auction)}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition cursor-pointer"
                          title="Add to prospect register and run SOP analysis"
                        >
                          <ClipboardList size={13} />
                          <span>Analyze as Prospect</span>
                        </button>
                      )}
                      {auction.noticeUrl && (
                        <a
                          href={auction.noticeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition shadow-xs"
                        >
                          <span>View Notice</span>
                          <ExternalLink size={13} />
                        </a>
                      )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Mandatory Legal Disclaimer Footer */}
            <div className="px-4 py-3 bg-zinc-100 border-t border-zinc-200 text-center shrink-0">
              <p className="text-[11px] text-zinc-600 font-medium flex items-center justify-center gap-1.5">
                <ShieldCheck size={15} className="text-emerald-700 shrink-0" />
                <span>
                  Verify on the bank or e-auction portal before bidding. This is not legal advice or proof of title.
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
