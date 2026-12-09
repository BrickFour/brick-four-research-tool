import React, { useState, useRef, useEffect } from "react";
import { MarketResearchReport } from "../types";
import { exportMarketResearchPdf } from "../services/export_service";
import { getTopCitations } from "../services/citations";
import { X, FileText, Download, Plus, Trash2, Check, Copy, MessageSquareCode, MessageCircle, Send, Bot, User, RefreshCw } from "lucide-react";
import ReportChatPanel from "./ReportChatPanel";
import { ProjectLocationsMap } from "./ProjectLocationsMap";
import logoImg from "../image/logo.jpeg";

// 1. Resizable Column Handle Component (Excel-Style)
interface ResizeHandleProps {
  onMouseDown: (e: React.MouseEvent) => void;
}

function ResizeHandle({ onMouseDown }: ResizeHandleProps) {
  return (
    <div
      onMouseDown={onMouseDown}
      onClick={(e) => e.stopPropagation()}
      className="absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize hover:bg-emerald-500/50 active:bg-emerald-700 transition-all z-20"
      style={{ touchAction: "none" }}
      title="Drag to adjust column width (Excel-Style)"
    >
      <div className="mx-auto w-[2px] h-full bg-zinc-300/80 hover:bg-emerald-500 active:bg-emerald-700" />
    </div>
  );
}

// 2. Auto-growing, Wrapping Textarea Component to replace tiny clipping inputs
interface AutoHeightTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  onValueChange: (val: string) => void;
  className?: string;
}

function AutoHeightTextarea({ value, onValueChange, className, ...props }: AutoHeightTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  };

  useEffect(() => {
    adjustHeight();
  }, [value]);

  // Re-measure when the column width changes (window resize, grid reflow), so wrapped text never leaves stale gaps.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea || typeof ResizeObserver === "undefined") return;
    let lastWidth = textarea.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (textarea.offsetWidth !== lastWidth) {
        lastWidth = textarea.offsetWidth;
        adjustHeight();
      }
    });
    observer.observe(textarea);
    return () => observer.disconnect();
  }, []);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      className={`w-full resize-none overflow-hidden bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded p-1.5 text-sm leading-relaxed text-zinc-800 ${className}`}
      rows={1}
      {...props}
    />
  );
}

interface MarketResearchModalProps {
  report: MarketResearchReport;
  onClose: () => void;
  onUpdate: (updated: MarketResearchReport) => void;
  /** Shown for saved (cached) reports: runs a fresh AI generation. */
  onRegenerate?: () => void;
}

export default function MarketResearchModal({
  report: initialReport,
  onClose,
  onUpdate,
  onRegenerate,
}: MarketResearchModalProps) {
  const [report, setReport] = useState<MarketResearchReport>(initialReport);
  const [copySuccess, setCopySuccess] = useState(false);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Column widths state for Excel-like resizing (default comfortable wide sizes for readability)
  const [widths1, setWidths1] = useState<{ [key: string]: number }>({
    metric: 340,
    estimate: 340,
  });

  const [widths2, setWidths2] = useState<{ [key: string]: number }>({
    project: 240,
    developer: 200,
    stage: 150,
    possession: 130,
    units: 120,
    activeInventory: 120,
    bhk2: 210,
    bhk3: 210,
    sqftPrice: 160,
  });

  const [widths3, setWidths3] = useState<{ [key: string]: number }>({
    segment: 220,
    priceBand: 220,
    typicalProduct: 450,
  });

  const [widths4, setWidths4] = useState<{ [key: string]: number }>({
    config: 200,
    avgPrice: 160,
    annualRent: 160,
    yield: 140,
  });

  const [widths5, setWidths5] = useState<{ [key: string]: number }>({
    builder: 280,
    unitsSoldQoQ: 200,
    marketShare: 180,
  });

  // Excel-like column resizing mouse down handler
  const handleColumnResize = (
    e: React.MouseEvent,
    colKey: string,
    widthsState: { [key: string]: number },
    setWidthsState: React.Dispatch<React.SetStateAction<{ [key: string]: number }>>
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = widthsState[colKey] || 150;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const newWidth = Math.max(90, startWidth + (moveEvent.clientX - startX));
      setWidthsState((prev) => ({
        ...prev,
        [colKey]: newWidth,
      }));
    };

    const handleMouseUp = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  // Helper to handle general text updates
  const handleTextChange = (key: keyof MarketResearchReport, value: string) => {
    const updated = { ...report, [key]: value };
    setReport(updated);
    onUpdate(updated);
  };

  // Helper to handle nested sub-field text changes
  const handleNestedFieldChange = (section: keyof MarketResearchReport, field: string, value: any) => {
    const updated = {
      ...report,
      [section]: {
        ...(report[section] as any),
        [field]: value,
      },
    };
    setReport(updated);
    onUpdate(updated);
  };

  // General helpers to update arrays of items or objects inside sections
  const updateSectionArrayItem = (
    section: "microMarketSnapshot" | "projectIntelligence" | "pricingBenchmarking" | "demandSupplyAnalysis" | "rentalYieldAnalysis" | "priceTrendAnalysis" | "newLaunchRisk" | "developerStrategy" | "finalInvestmentSummary",
    field: string,
    index: number,
    itemKey: string | null, // null for flat string array, otherwise object property key
    value: string
  ) => {
    const sectionData = { ...(report[section] as any) };
    const list = [...sectionData[field]];
    
    if (itemKey === null) {
      list[index] = value;
    } else {
      list[index] = {
        ...list[index],
        [itemKey]: value,
      };
    }
    
    sectionData[field] = list;
    const updated = { ...report, [section]: sectionData };
    setReport(updated);
    onUpdate(updated);
  };

  const addSectionArrayItem = (
    section: "microMarketSnapshot" | "projectIntelligence" | "pricingBenchmarking" | "demandSupplyAnalysis" | "rentalYieldAnalysis" | "priceTrendAnalysis" | "newLaunchRisk" | "developerStrategy" | "finalInvestmentSummary",
    field: string,
    defaultVal: any
  ) => {
    const sectionData = { ...(report[section] as any) };
    sectionData[field] = [...sectionData[field], defaultVal];
    const updated = { ...report, [section]: sectionData };
    setReport(updated);
    onUpdate(updated);
  };

  const removeSectionArrayItem = (
    section: "microMarketSnapshot" | "projectIntelligence" | "pricingBenchmarking" | "demandSupplyAnalysis" | "rentalYieldAnalysis" | "priceTrendAnalysis" | "newLaunchRisk" | "developerStrategy" | "finalInvestmentSummary",
    field: string,
    index: number
  ) => {
    const sectionData = { ...(report[section] as any) };
    sectionData[field] = sectionData[field].filter((_: any, idx: number) => idx !== index);
    const updated = { ...report, [section]: sectionData };
    setReport(updated);
    onUpdate(updated);
  };

  const handleDownloadPDF = async () => {
    try {
      setIsDownloadingPDF(true);
      await exportMarketResearchPdf(report);
    } catch (error: any) {
      console.error("Error downloading PDF:", error);
      alert("Error generating PDF: " + error.message);
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  const handleCopyJSON = () => {
    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/75 backdrop-blur-sm p-2 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div 
        className="relative w-[98vw] h-[97vh] max-w-none max-h-none bg-white rounded-2xl shadow-2xl border-2 border-zinc-300 flex flex-col my-1 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        id="market-research-modal-container"
      >
        {/* Header Bar */}
        <div className="flex items-center justify-between px-8 py-4 bg-zinc-100 border-b-2 border-zinc-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white rounded-lg border border-zinc-200 shadow-xs flex items-center justify-center">
              <img src={logoImg} alt="Brickfour Logo" className="h-8 w-auto object-contain" />
            </div>
            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-emerald-800 block">
                Institutional Micro-Market Research
              </span>
              <h2 className="text-xl font-extrabold text-zinc-950 tracking-tight">
                Market Research Report
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {(report as any).cached && onRegenerate && (
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl" title="This report was reused from an earlier run, so it used no AI credits.">
                <span>
                  Saved report
                  {(report as any).cachedAt ? ` from ${new Date((report as any).cachedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
                </span>
                <button
                  onClick={() => {
                    if (window.confirm("Generate a fresh report? This uses AI credits and replaces the saved one (unsaved edits here will be lost).")) onRegenerate();
                  }}
                  className="flex items-center gap-1 px-2 py-1 text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors cursor-pointer"
                  id="regenerate-report-btn"
                >
                  <RefreshCw size={13} />
                  Regenerate
                </button>
              </div>
            )}
            <button
              onClick={handleDownloadPDF}
              disabled={isDownloadingPDF}
              className={`px-4 py-2.5 text-sm font-extrabold text-white bg-emerald-800 hover:bg-emerald-900 active:bg-emerald-950 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center gap-2 cursor-pointer ${isDownloadingPDF ? 'opacity-70 cursor-not-allowed' : ''}`}
              id="pdf-download-btn"
            >
              {isDownloadingPDF ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Generating PDF...
                </>
              ) : (
                <>
                  <Download size={16} />
                  Download PDF
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-zinc-200 rounded-lg transition-colors text-zinc-600 hover:text-zinc-950 cursor-pointer"
              title="Close report"
            >
              <X size={22} />
            </button>
          </div>
        </div>



        {/* Content Area & Side Chat Panel */}
        <div className="flex-1 flex overflow-hidden min-h-0 relative">
          {/* Left: Main Report Content */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-zinc-50/50">
          
          {/* Top Boardroom Branding Sheet */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="border-b border-zinc-200 pb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 tracking-widest uppercase font-mono bg-emerald-50 px-3.5 py-1.5 rounded-full border border-emerald-200">
                OFFICIAL BRIEFING DOCUMENT
              </span>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Left Column: Company & Industry */}
              <div className="space-y-6">
                <div>
                  <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-2">
                    Company Name
                  </label>
                  <input
                    type="text"
                    value={report.companyName}
                    onChange={(e) => handleTextChange("companyName", e.target.value)}
                    className="w-full text-lg font-extrabold text-zinc-950 border-b border-zinc-200 hover:border-zinc-400 focus:border-emerald-600 focus:outline-none pb-2 font-sans transition-all bg-zinc-50/50 px-3 py-1.5 rounded-lg"
                    placeholder="Enter Company Name (Click to edit)"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-2">
                    Industry / Business Type
                  </label>
                  <input
                    type="text"
                    value={report.industry}
                    onChange={(e) => handleTextChange("industry", e.target.value)}
                    className="w-full text-sm font-bold text-zinc-800 border-b border-zinc-200 hover:border-zinc-400 focus:border-emerald-600 focus:outline-none pb-2 font-sans transition-all bg-zinc-50/50 px-3 py-1.5 rounded-lg"
                    placeholder="e.g. Residential Real Estate, Specialty Retail"
                  />
                </div>
              </div>

              {/* Right Column: Metadata Fields */}
              <div className="grid grid-cols-2 gap-3 bg-zinc-50 p-4 rounded-xl border border-zinc-200">
                <div>
                  <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-1.5">
                    Report Type
                  </label>
                  <span className="text-sm font-extrabold text-emerald-800 block py-1.5 px-3 bg-white rounded-lg border border-zinc-200">
                    {report.reportType}
                  </span>
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={report.date}
                    onChange={(e) => handleTextChange("date", e.target.value)}
                    className="w-full text-sm font-bold text-zinc-800 font-mono bg-white border border-zinc-300 rounded-lg px-3 py-1.5 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-1.5">
                    Target Area
                  </label>
                  <input
                    type="text"
                    value={report.targetArea}
                    onChange={(e) => handleTextChange("targetArea", e.target.value)}
                    className="w-full text-sm font-bold text-zinc-800 font-sans bg-white border border-zinc-300 rounded-lg px-3 py-1.5 focus:border-emerald-500 focus:outline-none"
                    placeholder="Enter target area"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-1.5">
                    Website URL
                  </label>
                  <input
                    type="text"
                    value={report.websiteUrl}
                    onChange={(e) => handleTextChange("websiteUrl", e.target.value)}
                    className="w-full text-sm font-bold text-zinc-800 font-sans bg-white border border-zinc-300 rounded-lg px-3 py-1.5 focus:border-emerald-500 focus:outline-none"
                    placeholder="e.g. website.com"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 1. MICRO-MARKET SNAPSHOT */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">1</span>
                MICRO-MARKET SNAPSHOT
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Snapshot Table with Excel-Like Resizing */}
              <div className="space-y-3">
                <div className="overflow-x-auto border-2 border-zinc-200 rounded-xl bg-white shadow-sm">
                  <table className="w-full text-left border-collapse" style={{ tableLayout: "fixed" }}>
                    <thead>
                      <tr className="bg-zinc-100/80 border-b-2 border-zinc-200 text-zinc-700 text-xs font-bold uppercase tracking-wider">
                        <th className="p-4 relative group" style={{ width: widths1.metric }}>
                          <span className="text-sm font-bold text-zinc-700">Metric</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "metric", widths1, setWidths1)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths1.estimate }}>
                          <span className="text-sm font-bold text-zinc-700">Estimate</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "estimate", widths1, setWidths1)} />
                        </th>
                        <th className="p-4 w-16"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {report.microMarketSnapshot.metrics.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="p-3 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.metric}
                              onValueChange={(val) => updateSectionArrayItem("microMarketSnapshot", "metrics", idx, "metric", val)}
                              className="text-zinc-800 font-bold"
                            />
                          </td>
                          <td className="p-3 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.estimate}
                              onValueChange={(val) => updateSectionArrayItem("microMarketSnapshot", "metrics", idx, "estimate", val)}
                              className="text-emerald-950 font-extrabold"
                            />
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => removeSectionArrayItem("microMarketSnapshot", "metrics", idx)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                              title="Delete Row"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={() => addSectionArrayItem("microMarketSnapshot", "metrics", { metric: "Metric Name", estimate: "Metric Estimate" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add Metric
                </button>
              </div>

              {/* Observations & Positioning */}
              <div className="space-y-6">
                <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-200">
                  <label className="block text-xs font-bold text-zinc-700 mb-2">Market Positioning</label>
                  <AutoHeightTextarea
                    value={report.microMarketSnapshot.marketPositioning}
                    onValueChange={(val) => handleNestedFieldChange("microMarketSnapshot", "marketPositioning", val)}
                    className="w-full text-sm font-extrabold text-zinc-950 border border-zinc-300 focus:border-emerald-500 focus:outline-none p-3.5 rounded-xl bg-white shadow-sm min-h-[100px] max-h-[220px] overflow-y-auto whitespace-pre-wrap"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-zinc-700">Key Observations</label>
                  </div>
                  <div className="space-y-3">
                    {report.microMarketSnapshot.keyObservations.map((obs, idx) => (
                      <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                        <span className="mt-3 w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                        <AutoHeightTextarea
                          value={obs}
                          onValueChange={(val) => updateSectionArrayItem("microMarketSnapshot", "keyObservations", idx, null, val)}
                          className="flex-1 text-sm text-zinc-700"
                        />
                        <button
                          onClick={() => removeSectionArrayItem("microMarketSnapshot", "keyObservations", idx)}
                          className="p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => addSectionArrayItem("microMarketSnapshot", "keyObservations", "New observation detail...")}
                    className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Plus size={12} /> Add Observation
                  </button>
                </div>
              </div>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 2. PROJECT-LEVEL INTELLIGENCE TABLE */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">2</span>
                PROJECT-LEVEL INTELLIGENCE TABLE
              </h3>
            </div>

            <div className="space-y-3">
              <div className="overflow-x-auto border-2 border-zinc-200 rounded-xl bg-white shadow-sm">
              <table className="w-full text-left border-collapse" style={{ tableLayout: "fixed" }}>
                <thead>
                  <tr className="bg-zinc-100/80 border-b-2 border-zinc-200 text-zinc-700 text-xs font-bold uppercase tracking-wider">
                    <th className="p-4 relative group" style={{ width: widths2.project }}>
                      <span className="text-sm font-bold text-zinc-700">Project</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "project", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.developer }}>
                      <span className="text-sm font-bold text-zinc-700">Developer</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "developer", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.stage }}>
                      <span className="text-sm font-bold text-zinc-700">Stage</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "stage", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.possession }}>
                      <span className="text-sm font-bold text-zinc-700">Possession</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "possession", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.units }}>
                      <span className="text-sm font-bold text-zinc-700">Units</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "units", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.activeInventory }}>
                      <span className="text-sm font-bold text-zinc-700">Active Inv.</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "activeInventory", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.bhk2 }}>
                      <span className="text-sm font-bold text-zinc-700">2 BHK (Carpet+₹)</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "bhk2", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.bhk3 }}>
                      <span className="text-sm font-bold text-zinc-700">3 BHK (Carpet+₹)</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "bhk3", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 relative group" style={{ width: widths2.sqftPrice }}>
                      <span className="text-sm font-bold text-zinc-700">₹/sqft (Carpet)</span>
                      <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "sqftPrice", widths2, setWidths2)} />
                    </th>
                    <th className="p-4 w-16"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200">
                  {report.projectIntelligence.projects.map((proj, idx) => (
                    <tr key={idx} className="hover:bg-zinc-50/50 transition-colors">
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.project}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "project", val)}
                          className="font-bold text-zinc-950"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.developer}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "developer", val)}
                          className="text-zinc-800 font-medium"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.stage}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "stage", val)}
                          className="text-zinc-700"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.possession}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "possession", val)}
                          className="text-zinc-700 font-mono font-medium"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.units}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "units", val)}
                          className="text-zinc-700 font-mono"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.activeInventory}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "activeInventory", val)}
                          className="text-zinc-700 font-mono"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.bhk2}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "bhk2", val)}
                          className="text-zinc-800 font-mono"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.bhk3}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "bhk3", val)}
                          className="text-zinc-800 font-mono"
                        />
                      </td>
                      <td className="p-3 border-r border-zinc-100">
                        <AutoHeightTextarea
                          value={proj.sqftPrice}
                          onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "projects", idx, "sqftPrice", val)}
                          className="text-emerald-800 font-extrabold font-mono"
                        />
                      </td>
                      <td className="p-3 text-center">
                        <button
                          onClick={() => removeSectionArrayItem("projectIntelligence", "projects", idx)}
                          className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Row"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              onClick={() => addSectionArrayItem("projectIntelligence", "projects", {
                project: "New Project Name",
                developer: "Developer Name",
                stage: "Under Construction",
                possession: "2026",
                units: "~200",
                activeInventory: "~50",
                bhk2: "800 sqft | ₹1.2 Cr",
                bhk3: "1100 sqft | ₹1.8 Cr",
                sqftPrice: "₹15,000"
              })}
              className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
            >
              <Plus size={12} /> Add Project Row
            </button>
            </div>

            {/* Aggregated Supply Subsection */}
            <div className="bg-zinc-100/60 border-2 border-zinc-200 rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h4 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                  <span>🔢</span> Aggregated Supply (Primary Market Approximation)
                </h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.projectIntelligence.aggregatedSupply.map((item, idx) => (
                  <div key={idx} className="bg-white border border-zinc-200 border-l-4 border-l-emerald-600 p-5 rounded-xl shadow-sm flex flex-col justify-start group relative hover:border-zinc-300 transition-colors">
                    <AutoHeightTextarea
                      value={item.metric}
                      onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "aggregatedSupply", idx, "metric", val)}
                      className="font-sans text-xs font-bold uppercase tracking-wide text-emerald-800 bg-transparent leading-snug pr-8"
                    />
                    <AutoHeightTextarea
                      value={item.value}
                      onValueChange={(val) => updateSectionArrayItem("projectIntelligence", "aggregatedSupply", idx, "value", val)}
                      className="font-sans text-sm font-medium text-zinc-800 bg-transparent mt-2 leading-relaxed"
                    />
                    <button
                      onClick={() => removeSectionArrayItem("projectIntelligence", "aggregatedSupply", idx)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-600 transition-opacity p-1.5 hover:bg-red-50 rounded-lg"
                      title="Delete supply metric"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("projectIntelligence", "aggregatedSupply", { metric: "Supply Segment", value: "~1,000 units" })}
                className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Segment
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 📍 Project Locations Map */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">3</span>
                📍 Project Locations Map
              </h3>
            </div>

            <ProjectLocationsMap 
              mapCenter={report.mapCenter} 
              items={report.projectIntelligence.projects} 
            />

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 4. PRICING BENCHMARKING */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">4</span>
                PRICING BENCHMARKING
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Price Spectrum */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Price Spectrum</h4>
                </div>
                <div className="space-y-3 divide-y divide-zinc-200">
                  {report.pricingBenchmarking.priceSpectrum.map((item, idx) => (
                    <div key={idx} className="pt-4 pb-4 grid grid-cols-1 md:grid-cols-12 gap-4 items-center group">
                      <div className="md:col-span-4">
                        <AutoHeightTextarea
                          value={item.category}
                          onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "priceSpectrum", idx, "category", val)}
                          className="text-sm text-zinc-700 font-bold"
                        />
                      </div>
                      <div className="md:col-span-8 flex items-center gap-2">
                        <div className="flex-1 flex items-center gap-1.5">
                          <AutoHeightTextarea
                            value={item.sqftPrice}
                            onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "priceSpectrum", idx, "sqftPrice", val)}
                            className="flex-1 min-w-0 text-left md:text-right font-mono font-black text-zinc-950 text-sm leading-relaxed"
                          />
                          <span className="text-xs font-semibold text-zinc-400 ml-1 whitespace-nowrap">₹/sqft (Carpet)</span>
                        </div>
                        <button
                          onClick={() => removeSectionArrayItem("pricingBenchmarking", "priceSpectrum", idx)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 transition-opacity hover:bg-red-50 rounded-lg shrink-0 mt-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("pricingBenchmarking", "priceSpectrum", { category: "Custom Category", sqftPrice: "₹10,000" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Segment Classification Table with Excel-Like Resizing */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Segment Classification</h4>
                </div>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white">
                  <table className="w-full text-left border-collapse" style={{ tableLayout: "fixed" }}>
                    <thead>
                      <tr className="bg-zinc-100/80 border-b-2 border-zinc-200 text-zinc-700 text-xs font-bold uppercase tracking-wider">
                        <th className="p-4 relative group" style={{ width: widths3.segment }}>
                          <span className="text-sm font-bold text-zinc-700">Segment</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "segment", widths3, setWidths3)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths3.priceBand }}>
                          <span className="text-sm font-bold text-zinc-700">Price Band</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "priceBand", widths3, setWidths3)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths3.typicalProduct }}>
                          <span className="text-sm font-bold text-zinc-700">Typical Product</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "typicalProduct", widths3, setWidths3)} />
                        </th>
                        <th className="p-4 w-16"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {report.pricingBenchmarking.segmentClassification.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="p-4 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.segment}
                              onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "segmentClassification", idx, "segment", val)}
                              className="font-bold text-zinc-950"
                            />
                          </td>
                          <td className="p-4 border-r border-zinc-100">
                            <div className="flex items-center gap-1.5">
                              <AutoHeightTextarea
                                value={item.priceBand}
                                onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "segmentClassification", idx, "priceBand", val)}
                                className="flex-1 min-w-0 font-mono text-zinc-800 font-bold"
                              />
                              <span className="text-xs font-semibold text-zinc-400 ml-1 whitespace-nowrap">₹/sqft (Carpet)</span>
                            </div>
                          </td>
                          <td className="p-4 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.typicalProduct}
                              onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "segmentClassification", idx, "typicalProduct", val)}
                              className="text-zinc-700 text-sm"
                            />
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => removeSectionArrayItem("pricingBenchmarking", "segmentClassification", idx)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={() => addSectionArrayItem("pricingBenchmarking", "segmentClassification", { segment: "Segment Name", priceBand: "₹10,000 – ₹12,000", typicalProduct: "Typical product description..." })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add Segment
                </button>
              </div>
            </div>

            {/* Price Gap Analysis */}
            <div className="bg-zinc-100/60 border-2 border-zinc-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <div className="space-y-1">
                  <h4 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wide flex items-center gap-2">
                    <span>📊</span> Price Gap Analysis
                  </h4>
                  <p className="text-xs text-zinc-500 font-normal normal-case">
                    Price Gap = the % difference in per-sqft rate between two adjacent price segments (e.g., Mid → Upper Mid), showing how much more a buyer pays to move up a segment.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {report.pricingBenchmarking.priceGapAnalysis.map((item, idx) => (
                  <div key={idx} className="bg-white border-2 border-zinc-200 p-4 rounded-xl shadow-sm group relative hover:border-zinc-300 transition-colors">
                    <button
                      onClick={() => removeSectionArrayItem("pricingBenchmarking", "priceGapAnalysis", idx)}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-zinc-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-opacity"
                    >
                      <Trash2 size={16} />
                    </button>
                    <AutoHeightTextarea
                      value={item.transition}
                      onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "priceGapAnalysis", idx, "transition", val)}
                      className="text-xs uppercase font-extrabold tracking-wide text-zinc-500 bg-transparent w-full whitespace-normal break-words"
                    />
                    <AutoHeightTextarea
                      value={item.gapPercent}
                      onValueChange={(val) => updateSectionArrayItem("pricingBenchmarking", "priceGapAnalysis", idx, "gapPercent", val)}
                      className="text-lg font-black text-indigo-800 bg-transparent font-mono mt-2"
                    />
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("pricingBenchmarking", "priceGapAnalysis", { transition: "Transition Group", gapPercent: "~10%" })}
                className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Gap Row
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 5. DEMAND vs SUPPLY ANALYSIS */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">5</span>
                DEMAND vs SUPPLY ANALYSIS
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Supply Distribution */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Supply Distribution</h4>
                </div>
                <div className="space-y-3">
                  {report.demandSupplyAnalysis.supplyDistribution.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "supplyDistribution", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("demandSupplyAnalysis", "supplyDistribution", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("demandSupplyAnalysis", "supplyDistribution", "New configuration supply detail...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Demand Indicators */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Demand Indicators</h4>
                </div>
                <div className="space-y-4">
                  {report.demandSupplyAnalysis.demandIndicators.map((item, idx) => (
                    <div key={idx} className="flex flex-col group relative bg-white border border-zinc-200 rounded-xl p-4 shadow-sm hover:border-zinc-300 transition-colors">
                      <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                        <AutoHeightTextarea
                          value={item.metric}
                          onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "demandIndicators", idx, "metric", val)}
                          className="font-extrabold text-xs uppercase text-zinc-500 bg-transparent w-2/3"
                        />
                        <button
                          onClick={() => removeSectionArrayItem("demandSupplyAnalysis", "demandIndicators", idx)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <AutoHeightTextarea
                        value={item.insight}
                        onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "demandIndicators", idx, "insight", val)}
                        className="mt-2 text-sm text-zinc-700 font-medium"
                      />
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("demandSupplyAnalysis", "demandIndicators", { metric: "Indicator Metric", insight: "Indicator Insight" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* QoQ Sales & Builder Market Share */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">QoQ Sales & Builder Market Share</h4>
                </div>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white">
                  <table className="w-full text-left border-collapse" style={{ tableLayout: "fixed" }}>
                    <thead>
                      <tr className="bg-zinc-100/80 border-b-2 border-zinc-200 text-zinc-700 text-xs font-bold uppercase tracking-wider">
                        <th className="p-4 relative group" style={{ width: widths5.builder }}>
                          <span className="text-sm font-bold text-zinc-700">Builder</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "builder", widths5, setWidths5)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths5.unitsSoldQoQ }}>
                          <span className="text-sm font-bold text-zinc-700">Units Sold (QoQ)</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "unitsSoldQoQ", widths5, setWidths5)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths5.marketShare }}>
                          <span className="text-sm font-bold text-zinc-700">Market Share (%)</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "marketShare", widths5, setWidths5)} />
                        </th>
                        <th className="p-4 w-16"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {(report.demandSupplyAnalysis.builderQoQSales || []).map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="p-4 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.builder}
                              onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "builderQoQSales", idx, "builder", val)}
                              className="font-bold text-zinc-950"
                            />
                          </td>
                          <td className="p-4 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.unitsSoldQoQ}
                              onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "builderQoQSales", idx, "unitsSoldQoQ", val)}
                              className="font-mono text-zinc-800"
                            />
                          </td>
                          <td className="p-4 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.marketShare}
                              onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "builderQoQSales", idx, "marketShare", val)}
                              className="font-mono text-zinc-800 font-bold"
                            />
                          </td>
                          <td className="p-4 text-center">
                            <button
                              onClick={() => removeSectionArrayItem("demandSupplyAnalysis", "builderQoQSales", idx)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={() => addSectionArrayItem("demandSupplyAnalysis", "builderQoQSales", { builder: "Builder Name", unitsSoldQoQ: "50 Units", marketShare: "15%" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add Builder
                </button>
              </div>
            </div>

            {/* Key Insights */}
            <div className="bg-amber-100/40 border-2 border-amber-200 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-amber-200 pb-3">
                <h4 className="text-sm font-extrabold text-amber-900 uppercase tracking-wide flex items-center gap-2">
                  <span>💡</span> Key Insights
                </h4>
              </div>
              <div className="space-y-3">
                {report.demandSupplyAnalysis.keyInsights.map((insight, idx) => (
                  <div key={idx} className="flex gap-3 items-start group bg-white border border-amber-100 rounded-xl p-4 shadow-sm hover:border-amber-200 transition-colors">
                    <span className="mt-3 w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    <AutoHeightTextarea
                      value={insight}
                      onValueChange={(val) => updateSectionArrayItem("demandSupplyAnalysis", "keyInsights", idx, null, val)}
                      className="flex-1 text-sm text-zinc-800 leading-relaxed font-bold"
                    />
                    <button
                      onClick={() => removeSectionArrayItem("demandSupplyAnalysis", "keyInsights", idx)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("demandSupplyAnalysis", "keyInsights", "New demand-supply insight bullet...")}
                className="text-xs text-amber-900 bg-white hover:bg-amber-50 border border-amber-300 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Insight
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 6. RENTAL & YIELD ANALYSIS */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">6</span>
                RENTAL &amp; YIELD ANALYSIS
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Average Monthly Rent */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Average Monthly Rent</h4>
                </div>
                <div className="space-y-3 divide-y divide-zinc-200">
                  {report.rentalYieldAnalysis.monthlyRent.map((item, idx) => (
                    <div key={idx} className="pt-3 grid grid-cols-1 md:grid-cols-12 gap-4 items-start group">
                      <div className="md:col-span-4">
                        <AutoHeightTextarea
                          value={item.configuration}
                          onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "monthlyRent", idx, "configuration", val)}
                          className="text-sm text-zinc-700 font-bold"
                        />
                      </div>
                      <div className="md:col-span-8 flex items-start gap-2">
                        <AutoHeightTextarea
                          value={item.rent}
                          onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "monthlyRent", idx, "rent", val)}
                          className="flex-1 min-w-0 text-left md:text-right font-mono font-black text-zinc-950 text-sm leading-relaxed"
                        />
                        <button
                          onClick={() => removeSectionArrayItem("rentalYieldAnalysis", "monthlyRent", idx)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 transition-opacity hover:bg-red-50 rounded-lg shrink-0 mt-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("rentalYieldAnalysis", "monthlyRent", { configuration: "New Config", rent: "₹15,000 – ₹20,000" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Gross Yield Calculation Table with Excel-Like Resizing */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-white shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Gross Yield Calculation</h4>
                </div>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white">
                  <table className="w-full text-left border-collapse" style={{ tableLayout: "fixed" }}>
                    <thead>
                      <tr className="bg-zinc-100/80 border-b-2 border-zinc-200 text-zinc-700 text-xs font-bold uppercase tracking-wider">
                        <th className="p-4 relative group" style={{ width: widths4.config }}>
                          <span className="text-sm font-bold text-zinc-700">Config</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "config", widths4, setWidths4)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths4.avgPrice }}>
                          <span className="text-sm font-bold text-zinc-700">Avg Price</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "avgPrice", widths4, setWidths4)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths4.annualRent }}>
                          <span className="text-sm font-bold text-zinc-700">Annual Rent</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "annualRent", widths4, setWidths4)} />
                        </th>
                        <th className="p-4 relative group" style={{ width: widths4.yield }}>
                          <span className="text-sm font-bold text-zinc-700">Yield</span>
                          <ResizeHandle onMouseDown={(e) => handleColumnResize(e, "yield", widths4, setWidths4)} />
                        </th>
                        <th className="p-4 w-16"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200">
                      {report.rentalYieldAnalysis.yieldCalculation.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/50 transition-colors">
                          <td className="p-3 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.config}
                              onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "yieldCalculation", idx, "config", val)}
                              className="font-bold text-zinc-950"
                            />
                          </td>
                          <td className="p-3 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.avgPrice}
                              onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "yieldCalculation", idx, "avgPrice", val)}
                              className="font-mono text-zinc-850 font-bold"
                            />
                          </td>
                          <td className="p-3 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.annualRent}
                              onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "yieldCalculation", idx, "annualRent", val)}
                              className="font-mono text-zinc-850 font-bold"
                            />
                          </td>
                          <td className="p-3 border-r border-zinc-100">
                            <AutoHeightTextarea
                              value={item.yield}
                              onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "yieldCalculation", idx, "yield", val)}
                              className="font-mono font-black text-emerald-800"
                            />
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => removeSectionArrayItem("rentalYieldAnalysis", "yieldCalculation", idx)}
                              className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  onClick={() => addSectionArrayItem("rentalYieldAnalysis", "yieldCalculation", { config: "New Config", avgPrice: "₹1 Cr", annualRent: "₹3L", yield: "3.0%" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
            </div>

            {/* Investor Insight */}
            <div className="bg-zinc-100/60 border-2 border-zinc-200 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h4 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wider flex items-center gap-2">
                  <span>📌</span> Developer Insight
                </h4>
              </div>
              <div className="space-y-3">
                {report.rentalYieldAnalysis.investorInsight.map((item, idx) => (
                  <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-4 shadow-sm hover:border-zinc-300 transition-colors">
                    <span className="mt-3 w-2.5 h-2.5 rounded-full bg-zinc-600 shrink-0" />
                    <AutoHeightTextarea
                      value={item}
                      onValueChange={(val) => updateSectionArrayItem("rentalYieldAnalysis", "investorInsight", idx, null, val)}
                      className="flex-1 text-sm text-zinc-700 leading-relaxed font-bold"
                    />
                    <button
                      onClick={() => removeSectionArrayItem("rentalYieldAnalysis", "investorInsight", idx)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("rentalYieldAnalysis", "investorInsight", "New investor insight bullet...")}
                className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Insight
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 7. PRICE TREND ANALYSIS */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">7</span>
                PRICE TREND ANALYSIS
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Last 12 Months Movement */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Last 12 Months Movement</h4>
                </div>
                <div className="space-y-3 divide-y divide-zinc-200">
                  {report.priceTrendAnalysis.movement.map((item, idx) => (
                    <div key={idx} className="pt-3 grid grid-cols-1 md:grid-cols-12 gap-4 items-start group">
                      <div className="md:col-span-4">
                        <AutoHeightTextarea
                          value={item.period}
                          onValueChange={(val) => updateSectionArrayItem("priceTrendAnalysis", "movement", idx, "period", val)}
                          className="text-sm text-zinc-700 font-bold"
                        />
                      </div>
                      <div className="md:col-span-8 flex items-start gap-2">
                        <AutoHeightTextarea
                          value={item.sqftPrice}
                          onValueChange={(val) => updateSectionArrayItem("priceTrendAnalysis", "movement", idx, "sqftPrice", val)}
                          className="flex-1 min-w-0 text-left md:text-right font-mono font-black text-zinc-950 text-sm leading-relaxed"
                        />
                        <button
                          onClick={() => removeSectionArrayItem("priceTrendAnalysis", "movement", idx)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0 mt-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("priceTrendAnalysis", "movement", { period: "New Period", sqftPrice: "₹16,000" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Growth Metrics & Conclusion */}
              <div className="space-y-6">
                <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                    <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Growth Metrics</h4>
                  </div>
                  <div className="space-y-3">
                    {report.priceTrendAnalysis.growthMetrics.map((item, idx) => (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start group bg-white border border-zinc-200 p-4 rounded-xl shadow-sm">
                        <div className="md:col-span-4">
                          <AutoHeightTextarea
                            value={item.metric}
                            onValueChange={(val) => updateSectionArrayItem("priceTrendAnalysis", "growthMetrics", idx, "metric", val)}
                            className="text-sm text-zinc-700 font-bold"
                          />
                        </div>
                        <div className="md:col-span-8 flex items-start gap-2">
                          <AutoHeightTextarea
                            value={item.value}
                            onValueChange={(val) => updateSectionArrayItem("priceTrendAnalysis", "growthMetrics", idx, "value", val)}
                            className="flex-1 min-w-0 text-left md:text-right font-mono font-black text-indigo-800 text-sm leading-relaxed"
                          />
                          <button
                            onClick={() => removeSectionArrayItem("priceTrendAnalysis", "growthMetrics", idx)}
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0 mt-1"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => addSectionArrayItem("priceTrendAnalysis", "growthMetrics", { metric: "Custom Metric", value: "10%" })}
                    className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                  >
                    <Plus size={12} /> Add
                  </button>
                </div>

                <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-200">
                  <label className="block text-xs font-bold text-zinc-700 mb-2">Conclusion</label>
                  <AutoHeightTextarea
                    value={report.priceTrendAnalysis.conclusion}
                    onValueChange={(val) => handleNestedFieldChange("priceTrendAnalysis", "conclusion", val)}
                    className="w-full text-sm font-bold text-zinc-800 bg-white border border-zinc-350 focus:border-emerald-500 p-4 rounded-xl shadow-sm"
                  />
                </div>
              </div>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 8. NEW LAUNCH & PIPELINE RISK */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">8</span>
                NEW LAUNCH &amp; PIPELINE RISK
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Upcoming Supply */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">Upcoming Supply</h4>
                </div>
                <div className="space-y-3 divide-y divide-zinc-200">
                  {report.newLaunchRisk.upcomingSupply.map((item, idx) => (
                    <div key={idx} className="pt-3 grid grid-cols-1 md:grid-cols-12 gap-4 items-start group">
                      <div className="md:col-span-4">
                        <AutoHeightTextarea
                          value={item.category}
                          onValueChange={(val) => updateSectionArrayItem("newLaunchRisk", "upcomingSupply", idx, "category", val)}
                          className="text-sm text-zinc-700 font-bold"
                        />
                      </div>
                      <div className="md:col-span-8 flex items-start gap-2">
                        <AutoHeightTextarea
                          value={item.estimate}
                          onValueChange={(val) => updateSectionArrayItem("newLaunchRisk", "upcomingSupply", idx, "estimate", val)}
                          className="flex-1 min-w-0 text-left md:text-right font-mono font-black text-zinc-950 text-sm leading-relaxed"
                        />
                        <button
                          onClick={() => removeSectionArrayItem("newLaunchRisk", "upcomingSupply", idx)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all shrink-0 mt-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("newLaunchRisk", "upcomingSupply", { category: "Upcoming Segment", estimate: "~500 units" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Expected Pricing & General Insight */}
              <div className="space-y-6">
                <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-200">
                  <label className="block text-xs font-bold text-zinc-700 mb-2">Expected Pricing</label>
                  <input
                    type="text"
                    value={report.newLaunchRisk.expectedPricing}
                    onChange={(e) => handleNestedFieldChange("newLaunchRisk", "expectedPricing", e.target.value)}
                    className="w-full text-sm font-extrabold text-zinc-950 border border-zinc-300 focus:border-emerald-500 focus:outline-none p-3.5 rounded-xl bg-white shadow-sm"
                  />
                </div>

                <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-200">
                  <label className="block text-xs font-bold text-zinc-700 mb-2">Insight Summary</label>
                  <AutoHeightTextarea
                    value={report.newLaunchRisk.insight}
                    onValueChange={(val) => handleNestedFieldChange("newLaunchRisk", "insight", val)}
                    className="w-full text-sm font-bold text-zinc-800 bg-white border border-zinc-350 focus:border-emerald-500 p-4 rounded-xl shadow-sm"
                  />
                </div>
              </div>
            </div>

            {/* Impact Assessment */}
            <div className="bg-zinc-100/60 border-2 border-zinc-200 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h4 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wide flex items-center gap-2">
                  <span>📉</span> Impact Assessment
                </h4>
              </div>
              <div className="space-y-4">
                {report.newLaunchRisk.impactAssessment.map((item, idx) => (
                  <div key={idx} className="flex flex-col group relative bg-white border border-zinc-200 rounded-xl p-4 shadow-sm hover:border-zinc-300 transition-colors">
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                      <AutoHeightTextarea
                        value={item.factor}
                        onValueChange={(val) => updateSectionArrayItem("newLaunchRisk", "impactAssessment", idx, "factor", val)}
                        className="font-extrabold text-xs uppercase text-zinc-500 bg-transparent w-2/3"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("newLaunchRisk", "impactAssessment", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <AutoHeightTextarea
                      value={item.impact}
                      onValueChange={(val) => updateSectionArrayItem("newLaunchRisk", "impactAssessment", idx, "impact", val)}
                      className="mt-2 text-sm text-zinc-700 font-medium"
                    />
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("newLaunchRisk", "impactAssessment", { factor: "New Risk Factor", impact: "Expected risk impact description..." })}
                className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Impact Row
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 9. DEVELOPER STRATEGY INSIGHTS */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">9</span>
                DEVELOPER STRATEGY INSIGHTS (CRITICAL)
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Ideal Configuration Mix */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">🎯 Ideal Configuration Mix</h4>
                </div>
                <div className="space-y-3">
                  {report.developerStrategy.idealConfigurationMix.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("developerStrategy", "idealConfigurationMix", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("developerStrategy", "idealConfigurationMix", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("developerStrategy", "idealConfigurationMix", "New recommended mix ratio...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Ideal Ticket Size */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">💰 Ideal Ticket Size</h4>
                </div>
                <div className="space-y-3 divide-y divide-zinc-200">
                  {report.developerStrategy.idealTicketSize.map((item, idx) => (
                    <div key={idx} className="pt-3 grid grid-cols-1 md:grid-cols-12 gap-4 items-start group">
                      <div className="md:col-span-4">
                        <AutoHeightTextarea
                          value={item.segment}
                          onValueChange={(val) => updateSectionArrayItem("developerStrategy", "idealTicketSize", idx, "segment", val)}
                          className="text-sm text-zinc-700 font-bold"
                        />
                      </div>
                      <div className="md:col-span-8 flex items-start gap-2">
                        <AutoHeightTextarea
                          value={item.ticketSize}
                          onValueChange={(val) => updateSectionArrayItem("developerStrategy", "idealTicketSize", idx, "ticketSize", val)}
                          className="flex-1 min-w-0 text-left md:text-right font-mono font-black text-zinc-950 text-sm leading-relaxed"
                        />
                        <button
                          onClick={() => removeSectionArrayItem("developerStrategy", "idealTicketSize", idx)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 transition-opacity hover:bg-red-50 rounded-lg shrink-0 mt-1"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("developerStrategy", "idealTicketSize", { segment: "Segment Name", ticketSize: "₹1 Cr" })}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
            </div>

            {/* Pricing Strategy Textarea */}
            <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-200">
              <label className="block text-xs font-bold text-zinc-700 mb-2">💸 Pricing Strategy</label>
              <AutoHeightTextarea
                value={report.developerStrategy.pricingStrategy}
                onValueChange={(val) => handleNestedFieldChange("developerStrategy", "pricingStrategy", val)}
                className="w-full text-sm font-bold text-zinc-800 bg-white border border-zinc-350 focus:border-emerald-500 p-4 rounded-xl shadow-sm"
              />
            </div>

            {/* Differentiation Strategy Table */}
            <div className="bg-zinc-100/60 border-2 border-zinc-200 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h4 className="text-sm font-extrabold text-zinc-900 uppercase tracking-wide flex items-center gap-2">
                  <span>🚀</span> Differentiation Strategy
                </h4>
              </div>
              <div className="space-y-4">
                {report.developerStrategy.differentiationStrategy.map((item, idx) => (
                  <div key={idx} className="flex flex-col group relative bg-white border border-zinc-200 rounded-xl p-4 shadow-sm hover:border-zinc-300 transition-colors">
                    <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                      <AutoHeightTextarea
                        value={item.lever}
                        onValueChange={(val) => updateSectionArrayItem("developerStrategy", "differentiationStrategy", idx, "lever", val)}
                        className="font-extrabold text-xs uppercase text-zinc-500 bg-transparent w-2/3"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("developerStrategy", "differentiationStrategy", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <AutoHeightTextarea
                      value={item.recommendation}
                      onValueChange={(val) => updateSectionArrayItem("developerStrategy", "differentiationStrategy", idx, "recommendation", val)}
                      className="mt-2 text-sm text-zinc-700 font-medium"
                    />
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("developerStrategy", "differentiationStrategy", { lever: "New Lever", recommendation: "Recommended action plan..." })}
                className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Lever Row
              </button>
            </div>

            {/* Avoid List */}
            <div className="bg-red-100/40 border-2 border-red-200 p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-red-200 pb-3">
                <h4 className="text-sm font-extrabold text-red-900 uppercase tracking-wide flex items-center gap-2">
                  <span>⚠️</span> Avoid (Pitfalls to Circumvent)
                </h4>
              </div>
              <div className="space-y-3">
                {report.developerStrategy.avoid.map((item, idx) => (
                  <div key={idx} className="flex gap-3 items-start group bg-white border border-red-100 rounded-xl p-4 shadow-sm hover:border-red-200 transition-colors">
                    <span className="mt-3 w-2.5 h-2.5 rounded-full bg-red-500 shrink-0" />
                    <AutoHeightTextarea
                      value={item}
                      onValueChange={(val) => updateSectionArrayItem("developerStrategy", "avoid", idx, null, val)}
                      className="flex-1 text-sm text-zinc-800 leading-relaxed font-bold"
                    />
                    <button
                      onClick={() => removeSectionArrayItem("developerStrategy", "avoid", idx)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() => addSectionArrayItem("developerStrategy", "avoid", "Avoid this design or marketing choice...")}
                className="text-xs text-red-900 bg-white hover:bg-red-50 border border-red-300 px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
              >
                <Plus size={12} /> Add Avoid
              </button>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 10. FINAL INVESTMENT SUMMARY */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
              <h3 className="text-sm font-extrabold text-zinc-950 flex items-center gap-2">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">10</span>
                FINAL INVESTMENT SUMMARY
              </h3>
            </div>

            <div className="flex flex-col gap-8">
              {/* Final Verdict text editor */}
              <div className="bg-zinc-50 p-5 rounded-2xl border border-zinc-200">
                <label className="block text-xs font-bold text-zinc-700 mb-2">📢 Final Verdict Recommendation</label>
                <AutoHeightTextarea
                  value={report.finalInvestmentSummary.finalVerdict || ""}
                  onValueChange={(val) => handleNestedFieldChange("finalInvestmentSummary", "finalVerdict", val)}
                  className="w-full text-sm font-bold text-zinc-800 bg-white border border-zinc-350 focus:border-emerald-500 p-4 rounded-xl shadow-sm"
                  placeholder="Enter a closing synthesis/verdict..."
                />
              </div>

              {/* Ideal Buyer Profile */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">👥 Ideal Buyer Profile</h4>
                </div>
                <div className="space-y-3">
                  {(report.finalInvestmentSummary.idealBuyerProfile || []).map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("finalInvestmentSummary", "idealBuyerProfile", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("finalInvestmentSummary", "idealBuyerProfile", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("finalInvestmentSummary", "idealBuyerProfile", "New buyer persona...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Market Position */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">✔ Market Position</h4>
                </div>
                <div className="space-y-3">
                  {report.finalInvestmentSummary.marketPosition.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("finalInvestmentSummary", "marketPosition", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("finalInvestmentSummary", "marketPosition", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("finalInvestmentSummary", "marketPosition", "New investment position bullet...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Key Catalysts */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">⚡ Key Catalysts</h4>
                </div>
                <div className="space-y-3">
                  {(report.finalInvestmentSummary.keyCatalysts || []).map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("finalInvestmentSummary", "keyCatalysts", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("finalInvestmentSummary", "keyCatalysts", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("finalInvestmentSummary", "keyCatalysts", "New catalyst driver...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Key Risks */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">⚠ Key Risks</h4>
                </div>
                <div className="space-y-3">
                  {(report.finalInvestmentSummary.keyRisks || []).map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("finalInvestmentSummary", "keyRisks", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("finalInvestmentSummary", "keyRisks", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("finalInvestmentSummary", "keyRisks", "New market risk...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>

              {/* Strategic Takeaways */}
              <div className="border-2 border-zinc-200 rounded-2xl p-6 bg-zinc-50/30 space-y-4">
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <h4 className="text-sm font-extrabold text-zinc-700 uppercase tracking-wider">🏆 Strategic Takeaways</h4>
                </div>
                <div className="space-y-3">
                  {report.finalInvestmentSummary.strategicTakeaways.map((item, idx) => (
                    <div key={idx} className="flex gap-3 items-start group bg-white border border-zinc-200 rounded-xl p-3 shadow-sm hover:border-zinc-300 transition-colors">
                      <span className="mt-3 w-2.5 h-2.5 rounded-full bg-emerald-600 shrink-0" />
                      <AutoHeightTextarea
                        value={item}
                        onValueChange={(val) => updateSectionArrayItem("finalInvestmentSummary", "strategicTakeaways", idx, null, val)}
                        className="flex-1 text-sm text-zinc-700 font-bold"
                      />
                      <button
                        onClick={() => removeSectionArrayItem("finalInvestmentSummary", "strategicTakeaways", idx)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => addSectionArrayItem("finalInvestmentSummary", "strategicTakeaways", "New strategic takeaway bullet...")}
                  className="text-xs text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-3 py-1.5 border border-emerald-200 rounded-lg font-bold inline-flex items-center gap-1 transition-all cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
            </div>

            <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
              Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
              against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
              disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
              not verified listings, and should be independently confirmed before use in client-facing decisions.
            </p>
          </div>

          {/* 📚 Citations & References */}
          {getTopCitations(report.sources).length > 0 && (
            <div className="bg-white rounded-2xl border border-zinc-200 p-6 mt-6">
              <h3 className="text-sm font-extrabold text-zinc-500 uppercase tracking-wider mb-4">📚 Citations & References</h3>
              <ol className="space-y-2 text-sm">
                {getTopCitations(report.sources).map((src) => (
                  <li key={src.id} className="flex gap-2">
                    <span className="text-zinc-400">[{src.id}]</span>
                    <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-emerald-600 hover:underline break-all">
                      {src.title}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          )}

          </div>

        </div>

        {/* Floating Chat Widget */}
        <button
          onClick={() => setIsChatOpen(!isChatOpen)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700
                     text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
          aria-label="Open report assistant"
          title="Toggle AI Chat Panel"
        >
          <MessageCircle size={24} />
        </button>

        {isChatOpen && (
          <ReportChatPanel report={report} onClose={() => setIsChatOpen(false)} />
        )}
      </div>
    </div>
  );
}
