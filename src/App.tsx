import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  MapPin, 
  Globe, 
  Calendar, 
  FileText, 
  Users, 
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Building2,
  Loader2,
  ShieldCheck,
  ClipboardList
} from "lucide-react";
import { ResearchFormData, MarketResearchReport, CompetitorResearchReport } from "./types";
import { generateMarketResearch, generateCompetitorResearch } from "./dataGenerator";
import MarketResearchModal from "./components/MarketResearchModal";
import CompetitorResearchModal from "./components/CompetitorResearchModal";
import { AuctionFinderModal } from "./components/AuctionFinderModal";
import { ProspectAnalysisModal } from "./components/ProspectAnalysisModal";
import { AuctionResult } from "./types";
import logoImg from "./image/logo.jpeg";

interface VerifiedLocationCandidate {
  areaName: string;
  cityOrDistrict: string;
  state: string;
  displayName: string;
  formattedLabel: string;
  lat: number;
  lng: number;
}

const getTodayLocalDate = (): string => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// Helper function to validate URL format
const isValidUrlFormat = (url: string): boolean => {
  if (!url.trim()) return true; // Optional, so empty is valid
  
  const urlPattern = new RegExp(
    "^(https?:\\/\\/)?" + // protocol
    "((([a-z\\d]([a-z\\d-]*[a-z\\d])*)\\.)+[a-z]{2,}|" + // domain name
    "((\\d{1,3}\\.){3}\\d{1,3}))" + // OR ip (v4) address
    "(\\:\\d+)?(\\/[-a-z\\d%_.~+]*)*" + // port and path
    "(\\?[;&a-z\\d%_.~+=-]*)?" + // query string
    "(\\#[-a-z\\d_]*)?$", // fragment locator
    "i"
  );
  return !!urlPattern.test(url);
};

// Loading phase messages for the simulation
const LOADING_MESSAGES = [
  "Analyzing local market parameters...",
  "Crawling regional competitive landscape...",
  "Synthesizing institutional assessment matrix...",
  "Formatting real-time strategic recommendations..."
];

export default function App() {
  const todayStr = getTodayLocalDate();

  // Form State
  const [formData, setFormData] = useState<ResearchFormData>({
    date: todayStr, // default to today
    targetArea: "",
    propertyType: "residential",
    websiteUrl: "",
    businessName: "",
    industry: ""
  });

  // Errors / Validation State
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});
  const [apiError, setApiError] = useState<string | null>(null);

  // Location Verification, Live Autocomplete & Double Confirmation State
  const [isVerifyingLocation, setIsVerifyingLocation] = useState(false);
  const [verifiedLocation, setVerifiedLocation] = useState<VerifiedLocationCandidate | null>(null);
  const [locationCandidates, setLocationCandidates] = useState<VerifiedLocationCandidate[]>([]);
  const [isLocationConfirmed, setIsLocationConfirmed] = useState(false);
  const [pendingReportType, setPendingReportType] = useState<"market" | "competitor" | null>(null);
  const [showDropdown, setShowDropdown] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const locationBoxRef = useRef<HTMLDivElement>(null);
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchAbortRef = useRef<AbortController | null>(null);
  const lastVerifiedQueryRef = useRef<string>("");

  // Simulation & Generation States
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationType, setGenerationType] = useState<"market" | "competitor" | null>(null);
  const [loadingStep, setLoadingStep] = useState(0);

  // Active Report States (locally cached so edits are preserved)
  const [marketReport, setMarketReport] = useState<MarketResearchReport | null>(null);
  const [competitorReport, setCompetitorReport] = useState<CompetitorResearchReport | null>(null);

  // Modal open states
  const [activeModal, setActiveModal] = useState<"market" | "competitor" | null>(null);
  const [isAuctionFinderOpen, setIsAuctionFinderOpen] = useState(false);
  const [isProspectOpen, setIsProspectOpen] = useState(false);
  const [prospectToOpen, setProspectToOpen] = useState<string | null>(null);

  // SOP §2: capture an auction listing into the central prospect register
  const handleAnalyzeAuction = async (a: AuctionResult) => {
    const typeMap: Record<string, string> = { Residential: "Residential", Commercial: "Commercial", Industrial: "Industrial", Land: "Land", Other: "Mixed" };
    const today = new Date().toISOString().split("T")[0];
    const poss = (a.possessionText || "").toLowerCase();
    try {
      const res = await fetch("/api/prospects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromAuction: a.noticeUrl || a.id,
          register: {
            name: a.title,
            propertyType: typeMap[a.category] || "Mixed",
            sourceCategory: "Bank / Financial Institution Auction",
            sourceDetail: a.sourceSite || (a.source === "Official Registry" ? "India Property Register" : "ForeclosureIndia"),
            sourceUrl: a.noticeUrl || "",
            listingReference: a.listingReference || a.id,
            dateAccessed: a.dateAccessed || today,
            village: a.locality && a.locality !== a.district ? a.locality : "",
            district: a.district || "",
            state: a.state || "",
            reserveOrAskingPrice: a.reservePriceInr || 0,
            priceIsReserve: true,
            emd: a.emdInr || 0,
            auctionDate: a.auctionDate || "",
            lender: a.bankOrIssuer || "",
            possessionStatus: poss.includes("physical") ? "Physical" : poss.includes("symbolic") ? "Symbolic" : "Unknown",
            auctionTerms: a.lastDateOfBid ? `Bid submission deadline: ${a.lastDateOfBid}` : "",
          },
        }),
      });
      const p = await res.json();
      if (!res.ok) throw new Error(p.error || "Could not create prospect");
      setProspectToOpen(p.id);
      setIsAuctionFinderOpen(false);
      setIsProspectOpen(true);
    } catch (err: any) {
      alert(err?.message || "Could not create prospect");
    }
  };

  // Cycle loading messages during the simulation
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev + 1) % LOADING_MESSAGES.length);
      }, 500);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // Close autocomplete dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (locationBoxRef.current && !locationBoxRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();
    };
  }, []);

  // Form Field Validation
  const validateField = (name: string, value: string): string => {
    if (name === "date") {
      if (!value) {
        return "Report Date is required";
      }
      if (value > getTodayLocalDate()) {
        return "Future dates are not allowed. Please select today or an earlier date.";
      }
    }
    if (name === "targetArea") {
      const trimmed = value.trim();
      if (!trimmed) {
        return "Target Area / Region is required";
      }
      if (/\d/.test(trimmed)) {
        return "Invalid target area: numeric values are not allowed.";
      }
      if (!/^[a-zA-Z\s,.'-]+$/.test(trimmed)) {
        return "Invalid target area: please use letters, spaces, and commas only.";
      }
      if (trimmed.replace(/[^a-zA-Z]/g, "").length < 2) {
        return "Please enter a valid area or city name.";
      }
    }
    if (name === "websiteUrl" && value.trim() && !isValidUrlFormat(value)) {
      return "Please enter a valid website URL (e.g., website.com)";
    }
    return "";
  };

  const selectCandidate = (cand: VerifiedLocationCandidate, runPending = false) => {
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    if (searchAbortRef.current) searchAbortRef.current.abort();

    lastVerifiedQueryRef.current = cand.formattedLabel;
    setFormData((prev) => ({ ...prev, targetArea: cand.formattedLabel }));
    setVerifiedLocation(cand);
    setIsLocationConfirmed(true);
    setShowDropdown(false);
    setHighlightedIndex(-1);
    setErrors((prev) => ({ ...prev, targetArea: "" }));
    setTouched((prev) => ({ ...prev, targetArea: true }));

    if (runPending && pendingReportType) {
      const nextType = pendingReportType;
      executeGenerate(nextType, cand.formattedLabel);
    }
  };

  const verifyTargetArea = async (
    areaText: string,
    options?: {
      queuedReportType?: "market" | "competitor";
      openDropdown?: boolean;
      autoConfirmBest?: boolean;
    }
  ) => {
    const trimmed = areaText.trim();
    const formatError = validateField("targetArea", trimmed);
    if (formatError) {
      setErrors((prev) => ({ ...prev, targetArea: formatError }));
      setVerifiedLocation(null);
      setLocationCandidates([]);
      setIsLocationConfirmed(false);
      setPendingReportType(null);
      setShowDropdown(false);
      return false;
    }

    if (searchAbortRef.current) {
      searchAbortRef.current.abort();
    }
    const controller = new AbortController();
    searchAbortRef.current = controller;

    setIsVerifyingLocation(true);
    setApiError(null);
    setErrors((prev) => ({ ...prev, targetArea: "" }));

    try {
      const res = await fetch("/api/location/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_area: trimmed }),
        signal: controller.signal,
      });
      const data = await res.json();

      if (controller.signal.aborted) return false;

      if (!res.ok || !data.valid || !data.bestMatch) {
        setVerifiedLocation(null);
        setLocationCandidates([]);
        setIsLocationConfirmed(false);
        setPendingReportType(null);
        setShowDropdown(false);
        setErrors((prev) => ({
          ...prev,
          targetArea:
            data.error ||
            `Area "${trimmed}" was not found. Please enter a real Indian locality or city name.`,
        }));
        return false;
      }

      const candidates: VerifiedLocationCandidate[] =
        Array.isArray(data.candidates) && data.candidates.length > 0
          ? data.candidates
          : [data.bestMatch];

      lastVerifiedQueryRef.current = trimmed;
      setLocationCandidates(candidates);
      setVerifiedLocation(data.bestMatch);
      setHighlightedIndex(0);
      setErrors((prev) => ({ ...prev, targetArea: "" }));

      if (options?.autoConfirmBest) {
        selectCandidate(data.bestMatch, false);
        return true;
      }

      setIsLocationConfirmed(false);
      if (options?.openDropdown) {
        setShowDropdown(true);
      }
      if (options?.queuedReportType) {
        setPendingReportType(options.queuedReportType);
      }
      return true;
    } catch (err: any) {
      if (err?.name === "AbortError") {
        return false;
      }
      setVerifiedLocation(null);
      setLocationCandidates([]);
      setIsLocationConfirmed(false);
      setPendingReportType(null);
      setShowDropdown(false);
      setErrors((prev) => ({
        ...prev,
        targetArea: "Unable to verify area right now. Please try again.",
      }));
      return false;
    } finally {
      if (searchAbortRef.current === controller) {
        setIsVerifyingLocation(false);
      }
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (name === "targetArea") {
      setVerifiedLocation(null);
      setLocationCandidates([]);
      setIsLocationConfirmed(false);
      setPendingReportType(null);
      setHighlightedIndex(-1);
      lastVerifiedQueryRef.current = "";

      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      if (searchAbortRef.current) searchAbortRef.current.abort();

      const trimmed = value.trim();
      // Immediately validate numeric or invalid symbols while typing
      if (/\d/.test(value) || (trimmed && !/^[a-zA-Z\s,.'-]+$/.test(trimmed))) {
        const error = validateField(name, value);
        setErrors((prev) => ({ ...prev, [name]: error }));
        setShowDropdown(false);
        return;
      }

      setErrors((prev) => ({ ...prev, [name]: "" }));

      // Live search & automatic verification as the user types (>= 2 letters)
      if (trimmed.replace(/[^a-zA-Z]/g, "").length >= 2) {
        searchDebounceRef.current = setTimeout(() => {
          verifyTargetArea(value, { openDropdown: true });
        }, 450);
      } else {
        setShowDropdown(false);
        setIsVerifyingLocation(false);
      }
      return;
    }

    if (name === "date") {
      setTouched((prev) => ({ ...prev, date: true }));
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, date: error }));
      return;
    }

    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleTargetAreaKeyDown = async (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (showDropdown && locationCandidates.length > 0) {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev + 1) % locationCandidates.length);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      if (showDropdown && locationCandidates.length > 0) {
        e.preventDefault();
        setHighlightedIndex((prev) => (prev <= 0 ? locationCandidates.length - 1 : prev - 1));
      }
      return;
    }

    if (e.key === "Escape") {
      setShowDropdown(false);
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

      if (showDropdown && locationCandidates.length > 0) {
        const chosen = locationCandidates[highlightedIndex >= 0 ? highlightedIndex : 0];
        if (chosen) {
          selectCandidate(chosen, false);
          return;
        }
      }

      if (verifiedLocation && !isLocationConfirmed) {
        selectCandidate(verifiedLocation, false);
        return;
      }

      if (formData.targetArea.trim()) {
        setTouched((prev) => ({ ...prev, targetArea: true }));
        await verifyTargetArea(formData.targetArea, { autoConfirmBest: true });
      }
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));

    if (name === "targetArea") {
      // Automatically verify full typed area when leaving field if not yet verified
      const trimmed = value.trim();
      if (!error && trimmed && !verifiedLocation && lastVerifiedQueryRef.current !== trimmed) {
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
        verifyTargetArea(trimmed, { openDropdown: false });
      }
    }
  };

  const executeGenerate = (type: "market" | "competitor", confirmedTargetArea: string, regenerate = false) => {
    if (isGenerating) return; // never start a second paid run while one is in progress
    setGenerationType(type);
    setIsGenerating(true);
    setApiError(null);
    setPendingReportType(null);

    fetch("/api/research/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        report_type: type === "market" ? "market_research" : "competitor_research",
        target_area: confirmedTargetArea,
        property_type: formData.propertyType || "residential",
        propertyType: formData.propertyType || "residential",
        website_url: formData.websiteUrl,
        report_date: formData.date,
        regenerate,
      }),
    })
      .then(async (res) => {
        const contentType = res.headers.get("content-type");
        const isJson = contentType && contentType.includes("application/json");

        if (!res.ok) {
          let errMsg = "An unexpected issue occurred on the server.";
          if (isJson) {
            const errData = await res.json().catch(() => ({}));
            errMsg = errData.error || errMsg;
          } else {
            const text = await res.text().catch(() => "");
            try {
              const parsed = JSON.parse(text);
              if (parsed?.error) {
                errMsg = parsed.error;
              }
            } catch {
              if (text.includes("504") || text.includes("Gateway Timeout")) {
                errMsg = "The report is taking longer to compile than expected due to heavy AI model load. Please try again or refine your target area.";
              } else if (text.includes("502") || text.includes("Bad Gateway") || text.includes("503")) {
                errMsg = "The AI service is currently experiencing extremely high demand. Please wait a few seconds and try again.";
              }
            }
          }
          throw new Error(errMsg);
        }

        if (!isJson) {
          try {
            const rawText = await res.text();
            return JSON.parse(rawText);
          } catch {
            throw new Error("Received an unexpected non-JSON response from the server. This may be due to high demand or a temporary network timeout. Please retry in a few moments.");
          }
        }

        return res.json();
      })
      .then((data) => {
        const completeReport = {
          ...data,
          companyName: "",
          industry: data.industry || "",
          date: formData.date,
          targetArea: confirmedTargetArea,
          propertyType: data.propertyType || formData.propertyType || "residential",
          websiteUrl: formData.websiteUrl,
          isOfflineFallback: data.isOfflineFallback,
        };

        if (type === "market") {
          setMarketReport(completeReport);
          setActiveModal("market");
        } else {
          setCompetitorReport(completeReport);
          setActiveModal("competitor");
        }
      })
      .catch((err) => {
        console.warn("Report generation stopped:", err?.message || err);
        setApiError(err.message || "Failed to generate report. Please try again.");
      })
      .finally(() => {
        setIsGenerating(false);
      });
  };

  // Trigger report generation with real-area verification & state double confirmation
  const handleGenerate = async (type: "market" | "competitor") => {
    const newErrors: { [key: string]: string } = {
      date: validateField("date", formData.date),
      targetArea: validateField("targetArea", formData.targetArea),
      websiteUrl: validateField("websiteUrl", formData.websiteUrl),
    };

    setTouched({
      targetArea: true,
      websiteUrl: true,
      date: true,
    });

    setErrors(newErrors);

    const hasErrors = Object.values(newErrors).some((error) => error !== "");
    if (hasErrors) {
      return;
    }

    // Step 1: Ensure target area is verified against real Indian geography
    if (!verifiedLocation) {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      await verifyTargetArea(formData.targetArea, { queuedReportType: type, openDropdown: false });
      return;
    }

    // Step 2: Require double confirmation showing State Name before generating
    if (!isLocationConfirmed) {
      setShowDropdown(false);
      setPendingReportType(type);
      return;
    }

    // Step 3: Confirmed — generate report
    executeGenerate(type, verifiedLocation.formattedLabel || formData.targetArea.trim());
  };

  const handleConfirmLocation = () => {
    if (!verifiedLocation) return;
    selectCandidate(verifiedLocation, true);
  };

  return (
    <div className="min-h-screen bg-zinc-50 flex flex-col font-sans selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* Decorative Corporate Accent Banner */}
      <div className="h-1 w-full" style={{ background: "linear-gradient(to right, #023b77, #039583)" }} />

      {/* Corporate Header */}
      <header className="border-b border-teal-900/30 shadow-sm py-3.5 px-6 md:px-12 flex items-center justify-between" style={{ background: "linear-gradient(to right, #023b77, #039583)" }}>
        <div className="flex items-center gap-4">
          <div className="p-1.5 bg-white rounded-lg border border-zinc-200 shadow-xs flex items-center justify-center">
            <img src={logoImg} alt="Brickfour Logo" className="h-10 w-auto object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white font-sans">
              BrickFour Research
            </h1>
            <p className="text-xs text-teal-100 font-mono">
              BRICKFOUR BOARDROOM STRATEGIC ADVISORY SUITE
            </p>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-12 md:py-16 space-y-8">
        
        {/* Intro Branding Section */}
        <div className="text-center space-y-2 max-w-xl mx-auto mb-4">
          <span className="text-xs font-bold text-emerald-800 tracking-wider uppercase font-mono bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 inline-block">
            Intelligence Generator
          </span>
          <h2 className="text-3xl font-extrabold text-zinc-900 tracking-tight leading-none">
            Corporate Strategy &amp; Intelligence
          </h2>
          <p className="text-sm text-zinc-600 font-sans leading-relaxed">
            Generate high-fidelity, structured competitor landscape summaries and market opportunity analyses. Define parameters below to compile the intelligence report.
          </p>
        </div>

        {/* Input Form Card */}
        <div className="bg-white rounded-2xl border border-zinc-200 shadow-xl overflow-visible">
          {/* Form Header */}
          <div className="px-6 py-5 bg-zinc-50 border-b border-zinc-200 flex items-center gap-3 rounded-t-2xl">
            <Sparkles size={18} className="text-emerald-700" />
            <h3 className="font-bold text-zinc-900 text-sm uppercase tracking-wider">
              Project Specification Parameters
            </h3>
          </div>

          <form onSubmit={(e) => e.preventDefault()} className="p-6 md:p-8 space-y-6">
            <div className="space-y-5">
              
              {/* Field 1: Date Picker (at the top — future dates restricted) */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
                  <span>Report Date</span>
                  <span className="text-[10px] font-normal lowercase text-zinc-400">today or earlier only</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Calendar size={16} />
                  </div>
                  <input
                    type="date"
                    name="date"
                    value={formData.date}
                    max={todayStr}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border transition-all duration-200 focus:outline-none text-zinc-700 ${
                      errors.date
                        ? "border-rose-400 bg-rose-50/10 focus:ring-1 focus:ring-rose-400"
                        : "border-zinc-300 hover:border-zinc-400 focus:ring-1 focus:ring-zinc-800 focus:border-zinc-800"
                    }`}
                    id="input-date"
                  />
                </div>
                <AnimatePresence>
                  {errors.date && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium"
                    >
                      <AlertCircle size={12} /> {errors.date}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Field 2: Target Area with Live Autocomplete Dropdown, Enter-key & Automatic Verification */}
              <div className="space-y-2" ref={locationBoxRef}>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    Target Area / Region <span className="text-rose-500">*</span>
                  </span>
                  {isVerifyingLocation ? (
                    <span className="text-xs text-zinc-500 flex items-center gap-1 font-medium">
                      <Loader2 size={12} className="animate-spin text-emerald-700" /> Searching...
                    </span>
                  ) : isLocationConfirmed && verifiedLocation ? (
                    <span className="text-xs text-emerald-700 flex items-center gap-1 font-semibold">
                      <CheckCircle2 size={13} /> Verified ({verifiedLocation.state})
                    </span>
                  ) : (
                    <span className="text-[10px] font-normal lowercase text-zinc-400">
                      type to search &amp; press Enter
                    </span>
                  )}
                </label>

                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <MapPin size={16} />
                  </div>
                  <input
                    type="text"
                    name="targetArea"
                    value={formData.targetArea}
                    onChange={handleInputChange}
                    onKeyDown={handleTargetAreaKeyDown}
                    onFocus={() => {
                      if (locationCandidates.length > 0 && !isLocationConfirmed) {
                        setShowDropdown(true);
                      }
                    }}
                    onBlur={handleBlur}
                    autoComplete="off"
                    placeholder="Start typing an area, e.g. Kothrud, Pune..."
                    className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border transition-all duration-200 focus:outline-none ${
                      errors.targetArea
                        ? "border-rose-400 bg-rose-50/10 focus:ring-1 focus:ring-rose-400"
                        : isLocationConfirmed && verifiedLocation
                        ? "border-emerald-400 bg-emerald-50/15 focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600"
                        : "border-zinc-300 hover:border-zinc-400 focus:ring-1 focus:ring-zinc-800 focus:border-zinc-800"
                    }`}
                    id="input-target-area"
                  />
                  {/* Right-side status icon inside input */}
                  <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none">
                    {isVerifyingLocation ? (
                      <Loader2 size={15} className="animate-spin text-emerald-700" />
                    ) : isLocationConfirmed && verifiedLocation ? (
                      <CheckCircle2 size={16} className="text-emerald-600" />
                    ) : null}
                  </div>

                  {/* Live Search Autocomplete Dropdown */}
                  <AnimatePresence>
                    {showDropdown && locationCandidates.length > 0 && !errors.targetArea && (
                      <motion.div
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-white border border-zinc-200 rounded-xl shadow-xl overflow-hidden"
                        id="target-area-dropdown"
                      >
                        <div className="px-3 py-1.5 bg-zinc-50 border-b border-zinc-100 text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
                          <span>Matching Verified Locations</span>
                          <span className="font-normal lowercase text-zinc-400">click or press Enter</span>
                        </div>
                        <ul className="max-h-56 overflow-y-auto divide-y divide-zinc-100">
                          {locationCandidates.map((cand, idx) => {
                            const isHighlighted = idx === highlightedIndex;
                            return (
                              <li key={idx}>
                                <button
                                  type="button"
                                  onMouseDown={(e) => {
                                    e.preventDefault();
                                    selectCandidate(cand, false);
                                  }}
                                  onMouseEnter={() => setHighlightedIndex(idx)}
                                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition cursor-pointer ${
                                    isHighlighted
                                      ? "bg-emerald-50 text-emerald-950"
                                      : "bg-white hover:bg-zinc-50 text-zinc-800"
                                  }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-sm font-semibold text-zinc-900 truncate flex items-center gap-1.5">
                                      <MapPin size={13} className="text-emerald-700 shrink-0" />
                                      <span>
                                        {cand.areaName}
                                        {cand.cityOrDistrict &&
                                        cand.cityOrDistrict.toLowerCase() !== cand.areaName.toLowerCase()
                                          ? `, ${cand.cityOrDistrict}`
                                          : ""}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-zinc-500 truncate pl-4.5">
                                      {cand.displayName}
                                    </p>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                                    {cand.state}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <AnimatePresence>
                  {errors.targetArea && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium"
                    >
                      <AlertCircle size={12} /> {errors.targetArea}
                    </motion.p>
                  )}
                </AnimatePresence>

                {/* Double Confirmation Box showing Verified Area + State Name */}
                <AnimatePresence>
                  {verifiedLocation && !errors.targetArea && !showDropdown && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      className={`p-3.5 rounded-xl border text-xs space-y-2.5 ${
                        isLocationConfirmed
                          ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                          : "bg-indigo-50/60 border-indigo-200 text-zinc-800"
                      }`}
                      id="location-confirmation-card"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px]">
                            {isLocationConfirmed ? (
                              <>
                                <CheckCircle2 size={14} className="text-emerald-700" />
                                <span className="text-emerald-800">Location Double-Confirmed</span>
                              </>
                            ) : (
                              <>
                                <ShieldCheck size={14} className="text-indigo-700" />
                                <span className="text-indigo-800">Confirm Area &amp; State Before Generating</span>
                              </>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <span className="font-bold text-sm text-zinc-900">
                              {verifiedLocation.areaName}
                              {verifiedLocation.cityOrDistrict &&
                              verifiedLocation.cityOrDistrict.toLowerCase() !== verifiedLocation.areaName.toLowerCase()
                                ? `, ${verifiedLocation.cityOrDistrict}`
                                : ""}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white border border-emerald-300 text-emerald-800">
                              State: {verifiedLocation.state}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500 line-clamp-1">
                            {verifiedLocation.displayName}
                          </p>
                        </div>
                      </div>

                      {/* If multiple locations/states match, let the user select the right one */}
                      {locationCandidates.length > 1 && !isLocationConfirmed && (
                        <div className="space-y-1 pt-1 border-t border-indigo-100">
                          <p className="text-[11px] font-semibold text-zinc-600">
                            Multiple matches found — select the correct area &amp; state:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {locationCandidates.map((cand, idx) => {
                              const isSelected = cand.formattedLabel === verifiedLocation.formattedLabel;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setVerifiedLocation(cand);
                                    setIsLocationConfirmed(false);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                                    isSelected
                                      ? "bg-indigo-700 text-white border-indigo-700"
                                      : "bg-white text-zinc-700 border-zinc-200 hover:border-indigo-400"
                                  }`}
                                >
                                  {cand.areaName} — {cand.state}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {!isLocationConfirmed && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={handleConfirmLocation}
                            className="px-3.5 py-1.5 bg-[#039583] hover:brightness-110 active:brightness-95 text-white text-xs font-semibold rounded-lg transition shadow-xs cursor-pointer flex items-center gap-1.5"
                            id="btn-confirm-location"
                          >
                            <CheckCircle2 size={14} />
                            {pendingReportType === "market"
                              ? `Confirm (${verifiedLocation.state}) & Generate Market Report`
                              : pendingReportType === "competitor"
                              ? `Confirm (${verifiedLocation.state}) & Generate Competitor Report`
                              : `Confirm Location (${verifiedLocation.state})`}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setVerifiedLocation(null);
                              setLocationCandidates([]);
                              setIsLocationConfirmed(false);
                              setPendingReportType(null);
                            }}
                            className="px-3 py-1.5 bg-white hover:bg-zinc-100 text-zinc-600 border border-zinc-300 text-xs font-medium rounded-lg transition cursor-pointer"
                          >
                            Change Area
                          </button>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Field: Property Type (directly below Target Area) */}
              <div className="space-y-1.5">
                <label htmlFor="select-property-type" className="block text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                  Property Type <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Building2 size={16} />
                  </div>
                  <select
                    name="propertyType"
                    id="select-property-type"
                    value={formData.propertyType || "residential"}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-zinc-300 hover:border-zinc-400 focus:ring-1 focus:ring-zinc-800 focus:border-zinc-800 focus:outline-none transition-all duration-200 text-zinc-800 bg-white cursor-pointer font-medium"
                  >
                    <option value="residential">Residential</option>
                    <option value="industrial">Industrial</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>
              </div>

              {/* Field 3: Website URL */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center justify-between">
                  <span>Website URL <span className="text-zinc-400 text-[10px] font-normal lowercase">(optional)</span></span>
                  {touched.websiteUrl && !errors.websiteUrl && formData.websiteUrl && (
                    <span className="text-xs text-emerald-600 flex items-center gap-0.5 font-semibold">
                      <CheckCircle2 size={12} /> Format Valid
                    </span>
                  )}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
                    <Globe size={16} />
                  </div>
                  <input
                    type="text"
                    name="websiteUrl"
                    value={formData.websiteUrl}
                    onChange={handleInputChange}
                    onBlur={handleBlur}
                    placeholder="e.g. https://hearthsidebakery.com"
                    className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border transition-all duration-200 focus:outline-none ${
                      errors.websiteUrl
                        ? "border-rose-400 bg-rose-50/10 focus:ring-1 focus:ring-rose-400"
                        : touched.websiteUrl && !errors.websiteUrl && formData.websiteUrl
                        ? "border-emerald-300 bg-emerald-50/5 focus:ring-1 focus:ring-emerald-500 focus:border-emerald-500"
                        : "border-zinc-300 hover:border-zinc-400 focus:ring-1 focus:ring-zinc-800 focus:border-zinc-800"
                    }`}
                    id="input-website-url"
                  />
                </div>
                <AnimatePresence>
                  {errors.websiteUrl && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="text-xs text-rose-600 flex items-center gap-1 mt-1 font-medium"
                    >
                      <AlertCircle size={12} /> {errors.websiteUrl}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

            </div>

            {/* API Error Alert Banner */}
            <AnimatePresence>
              {apiError && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mx-6 md:mx-8 p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex gap-3 items-start"
                >
                  <AlertCircle size={18} className="shrink-0 mt-0.5 text-rose-600" />
                  <div className="flex-1">
                    <p className="font-bold">Generation Attempt Failed</p>
                    <p className="text-xs text-rose-700 leading-relaxed mt-1">{apiError}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setApiError(null)}
                    className="text-rose-400 hover:text-rose-600 cursor-pointer text-xs uppercase font-bold tracking-wider"
                  >
                    Dismiss
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Action Buttons Frame */}
            <div className="pt-6 border-t border-zinc-100 flex flex-col sm:flex-row gap-4">
              <button
                type="button"
                onClick={() => handleGenerate("market")}
                className="flex-1 px-5 py-3.5 bg-[#023b77] hover:brightness-110 active:brightness-95 text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
                id="btn-generate-market"
                disabled={isGenerating}
              >
                <FileText size={18} />
                Generate Market Research
              </button>
              <button
                type="button"
                onClick={() => handleGenerate("competitor")}
                className="flex-1 px-5 py-3.5 bg-[#03687d] hover:brightness-110 active:brightness-95 text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
                id="btn-generate-competitor"
                disabled={isGenerating}
              >
                <Users size={18} />
                Generate Competitor Research
              </button>
              <button
                type="button"
                onClick={() => setIsAuctionFinderOpen(true)}
                className="flex-1 px-5 py-3.5 bg-[#039583] hover:brightness-110 active:brightness-95 text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer"
                id="btn-open-auction-finder"
                disabled={isGenerating}
              >
                <Building2 size={18} />
                Find Bank Auctions
              </button>
            </div>
          </form>
        </div>

      </main>

      {/* Simulated Generation Overlay */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-zinc-900/80 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-center"
            id="loading-simulation-overlay"
          >
            <div className="max-w-md space-y-6">
              {/* Spinner Container with precise dynamic styling */}
              <div className="relative w-16 h-16 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-zinc-800" />
                <div className="absolute inset-0 rounded-full border-4 border-t-emerald-500 border-r-indigo-500 animate-spin" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white tracking-wide">
                  Generating report...
                </h3>
                {/* Rolling analytical descriptions */}
                <p className="text-sm text-zinc-400 font-mono h-5">
                  {LOADING_MESSAGES[loadingStep]}
                </p>
              </div>

              {/* Progress Bar Indicator */}
              <div className="w-48 h-1 bg-zinc-800 rounded-full mx-auto overflow-hidden">
                <motion.div 
                  className="h-full bg-gradient-to-r from-emerald-500 to-indigo-500" 
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 2, ease: "easeInOut" }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Full Screen Report Modal: Market Research */}
      <AnimatePresence>
        {activeModal === "market" && marketReport && (
          <MarketResearchModal
            report={marketReport}
            onClose={() => setActiveModal(null)}
            onUpdate={(updated) => setMarketReport(updated)}
            onRegenerate={() => {
              const area = (marketReport as any).targetArea || formData.targetArea.trim();
              setActiveModal(null);
              executeGenerate("market", area, true);
            }}
          />
        )}
      </AnimatePresence>

      {/* Full Screen Report Modal: Competitor Research */}
      <AnimatePresence>
        {activeModal === "competitor" && competitorReport && (
          <CompetitorResearchModal
            report={competitorReport}
            onClose={() => setActiveModal(null)}
            onUpdate={(updated) => setCompetitorReport(updated)}
            onRegenerate={() => {
              const area = (competitorReport as any).targetArea || formData.targetArea.trim();
              setActiveModal(null);
              executeGenerate("competitor", area, true);
            }}
          />
        )}
      </AnimatePresence>

      {/* Bank Property Auction Finder Modal */}
      <AuctionFinderModal
        isOpen={isAuctionFinderOpen}
        onClose={() => setIsAuctionFinderOpen(false)}
        defaultPropertyType={formData.propertyType}
        defaultTargetArea={formData.targetArea}
        onAnalyzeAsProspect={handleAnalyzeAuction}
      />

      {/* SOP Prospect Analysis Workspace */}
      <ProspectAnalysisModal
        isOpen={isProspectOpen}
        onClose={() => setIsProspectOpen(false)}
        initialProspectId={prospectToOpen}
      />

    </div>
  );
}
