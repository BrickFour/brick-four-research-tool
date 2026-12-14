import React, { useState, useRef, useEffect } from "react";
import { CompetitorResearchReport } from "../types";
import { exportCompetitorResearchPdf } from "../services/export_service";
import { getTopCitations } from "../services/citations";
import {
  X, Users, Download, Plus, Trash2, Check, Copy, Shield, Compass, Info,
  TrendingUp, TrendingDown, Target, Award, MapPin, Building2, Briefcase, FileText,
  CheckCircle2, AlertCircle, RefreshCw, Eye, Edit3, MessageSquareCode, MessageCircle
} from "lucide-react";
import Markdown from "react-markdown";
import ReportChatPanel from "./ReportChatPanel";
import logoImg from "../image/logo.jpeg";
import { ProjectLocationsMap } from "./ProjectLocationsMap";

// 1. Markdown Table Parser Helper
interface TableBlock {
  type: "table";
  headers: string[];
  rows: string[][];
  raw: string;
}

interface TextBlock {
  type: "text";
  content: string;
}

type ContentBlock = TableBlock | TextBlock;

function isAsciiTable(text: string): boolean {
  const lines = text.split("\n").map(l => l.trim()).filter(l => l);
  if (lines.length < 3) return false;
  let asciiIndicators = 0;
  for (const line of lines) {
    if (line.startsWith("+") || line.startsWith("|") || line.split("|").length >= 3) {
      asciiIndicators++;
    }
  }
  return (asciiIndicators / lines.length) >= 0.6;
}

function parseAsciiTable(text: string): { headers: string[]; rows: string[][] } | null {
  const lines = text.split("\n");
  let colSpans: [number, number][] = [];
  let maxPlusCount = 0;
  let bestSeparatorLine = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("+") && trimmed.replace(/[+\-=\s|]/g, "").length === 0 && (trimmed.includes("-") || trimmed.includes("="))) {
      const plusIndices: number[] = [];
      for (let idx = 0; idx < line.length; idx++) {
        if (line[idx] === "+" || line[idx] === "|") {
          plusIndices.push(idx);
        }
      }
      if (plusIndices.length > maxPlusCount) {
        maxPlusCount = plusIndices.length;
        bestSeparatorLine = line;
      }
    }
  }

  if (maxPlusCount >= 2) {
    const plusIndices: number[] = [];
    for (let idx = 0; idx < bestSeparatorLine.length; idx++) {
      if (bestSeparatorLine[idx] === "+" || bestSeparatorLine[idx] === "|") {
        plusIndices.push(idx);
      }
    }
    const sortedIndices = Array.from(new Set(plusIndices)).sort((a, b) => a - b);
    colSpans = [];
    for (let j = 0; j < sortedIndices.length - 1; j++) {
      colSpans.push([sortedIndices[j] + 1, sortedIndices[j + 1]]);
    }
  }

  if (colSpans.length === 0) {
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("|") && trimmed.endsWith("|") && (trimmed.match(/\|/g) || []).length >= 2) {
        const pipeIndices: number[] = [];
        for (let idx = 0; idx < line.length; idx++) {
          if (line[idx] === "|") {
            pipeIndices.push(idx);
          }
        }
        if (pipeIndices.length >= 2) {
          colSpans = [];
          for (let j = 0; j < pipeIndices.length - 1; j++) {
            colSpans.push([pipeIndices[j] + 1, pipeIndices[j + 1]]);
          }
          break;
        }
      }
    }
  }

  if (colSpans.length === 0) return null;

  const cleanRows: string[][] = [];
  let current_row: string[] = Array(colSpans.length).fill("");

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    const isSep = (trimmed.startsWith("+") || (trimmed.startsWith("|") && trimmed.endsWith("|") && trimmed.includes("-"))) &&
      trimmed.replace(/[+\-=\s|]/g, "").length === 0;

    if (isSep) continue;

    const rowParts: string[] = [];
    for (const [start, end] of colSpans) {
      const part = line.substring(start, end) || "";
      rowParts.push(part.trim());
    }

    const hasContent = rowParts.some(p => p.length > 0);
    if (hasContent) {
      cleanRows.push(rowParts);
    }
  }

  if (cleanRows.length === 0) return null;

  const headers = cleanRows[0];
  const rows = cleanRows.slice(1);
  return { headers, rows };
}

function parseMarkdownWithTables(text: string): ContentBlock[] {
  const blocks: ContentBlock[] = [];
  const lines = text.split("\n");
  let currentTextBlock: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith("|") || trimmed.startsWith("+")) {
      const rawTableLines: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith("|") || lines[i].trim().startsWith("+") || lines[i].trim().startsWith("|-"))) {
        rawTableLines.push(lines[i]);
        i++;
      }

      const tableText = rawTableLines.join("\n");
      let parsed = parseAsciiTable(tableText);

      if (!parsed) {
        const pipeLines = rawTableLines.filter(l => l.trim().startsWith("|"));
        if (pipeLines.length >= 2) {
          const rowsParsed = pipeLines.map(l =>
            l.split("|")
              .slice(1, -1)
              .map(cell => cell.trim())
          );
          const headers = rowsParsed[0];
          const rows = rowsParsed.slice(1).filter(r => r.some(c => c !== "---" && c !== "" && !c.includes("---")));
          parsed = { headers, rows };
        }
      }

      if (parsed) {
        if (currentTextBlock.length > 0) {
          blocks.push({
            type: "text",
            content: currentTextBlock.join("\n"),
          });
          currentTextBlock = [];
        }
        blocks.push({
          type: "table",
          headers: parsed.headers,
          rows: parsed.rows,
          raw: rawTableLines.join("\n"),
        });
        continue;
      }
    }

    currentTextBlock.push(line);
    i++;
  }

  if (currentTextBlock.length > 0) {
    blocks.push({
      type: "text",
      content: currentTextBlock.join("\n"),
    });
  }

  return blocks;
}

function renderFormattedTableCell(cell: string, headerName: string) {
  const trimmed = cell.trim();

  if (trimmed.includes("🟢") || trimmed.includes("🟡") || trimmed.includes("🔴") || trimmed.includes("Strong") || trimmed.includes("Moderate") || trimmed.includes("Weak")) {
    let color: "green" | "yellow" | "red" = "green";
    let text = trimmed.replace(/[🟢🟡🔴]/g, "").trim();

    if (trimmed.includes("🔴") || trimmed.includes("Weak")) {
      color = "red";
    } else if (trimmed.includes("🟡") || trimmed.includes("Moderate")) {
      color = "yellow";
    }

    if (!text) {
      text = color === "green" ? "Strong" : color === "yellow" ? "Moderate" : "Weak";
    }

    const colorClasses = {
      green: "bg-emerald-50 border-emerald-200 text-emerald-800",
      yellow: "bg-amber-50 border-amber-200 text-amber-800",
      red: "bg-rose-50 border-rose-200 text-rose-800"
    };

    const dotClasses = {
      green: "bg-emerald-500",
      yellow: "bg-amber-400",
      red: "bg-rose-500"
    };

    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-xs font-bold font-sans ${colorClasses[color]}`}>
        <span className={`w-2 h-2 rounded-full shrink-0 ${dotClasses[color]}`} />
        {text}
      </span>
    );
  }

  const headerUpper = (headerName || "").toUpperCase();
  const isNumber = /^[~₹\d%+\-.,\s]+(sqft|BHK|Floors|KM|Towers|Units|Acres|Year|Cr|Lakh|UC|Ready|Launch)?$/i.test(trimmed);

  if (headerUpper.includes("PROJECT") || headerUpper.includes("DEVELOPER") || headerUpper.includes("NAME")) {
    return <span className="font-extrabold text-zinc-950 font-sans tracking-tight">{trimmed}</span>;
  }

  if (trimmed.includes("₹") || trimmed.includes("Cr") || trimmed.includes("Lakh")) {
    return <span className="font-extrabold text-emerald-800 font-mono text-sm tracking-tight">{trimmed}</span>;
  }

  if (isNumber) {
    return <span className="font-mono text-zinc-800 font-semibold tracking-tight text-xs bg-zinc-50 px-2 py-0.5 rounded border border-zinc-200/50">{trimmed}</span>;
  }

  return <span className="text-zinc-700 font-sans leading-relaxed text-xs">{trimmed}</span>;
}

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
    >
      <div className="mx-auto w-[2px] h-full bg-zinc-300/80 hover:bg-emerald-500" />
    </div>
  );
}

interface AutoHeightTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  value: string;
  onValueChange: (val: string) => void;
  className?: string;
}

function AutoHeightTextarea({ value, onValueChange, className, ...props }: AutoHeightTextareaProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = "auto";
      textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      className={`w-full resize-none overflow-hidden bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded p-1 text-base leading-relaxed text-zinc-800 ${className}`}
      rows={1}
      {...props}
    />
  );
}

// SWOT Matrix Parser
function parseSWOTFromText(text: string): { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] } {
  const strengths: string[] = [];
  const weaknesses: string[] = [];
  const opportunities: string[] = [];
  const threats: string[] = [];

  let currentCategory: "s" | "w" | "o" | "t" | null = null;
  const lines = text.split("\n");

  for (const line of lines) {
    const upper = line.toUpperCase();
    if (upper.includes("STRENGTHS")) { currentCategory = "s"; continue; }
    if (upper.includes("WEAKNESSES")) { currentCategory = "w"; continue; }
    if (upper.includes("OPPORTUNITIES")) { currentCategory = "o"; continue; }
    if (upper.includes("THREATS")) { currentCategory = "t"; continue; }

    const cleaned = line.replace(/^[|:\s\-*+]+/, "").replace(/[|:\s\-*+]+$/, "").trim();
    if (cleaned && cleaned.length > 3 && !cleaned.startsWith("---") && !cleaned.includes("====")) {
      if (currentCategory === "s") strengths.push(cleaned);
      else if (currentCategory === "w") weaknesses.push(cleaned);
      else if (currentCategory === "o") opportunities.push(cleaned);
      else if (currentCategory === "t") threats.push(cleaned);
    }
  }

  if (strengths.length === 0 && weaknesses.length === 0) {
    let isInBottomHalf = false;
    for (const line of lines) {
      if (line.includes("OPPORTUNITIES") || line.includes("THREATS")) {
        isInBottomHalf = true;
        continue;
      }
      if (line.trim().startsWith("+") || line.trim().startsWith("|-") || line.trim().includes("====")) continue;
      const parts = line.split("|").map(p => p.trim()).filter(p => p !== "");
      if (parts.length >= 2) {
        const leftCol = parts[0].replace(/^[\-\*\s]+/, "").trim();
        const rightCol = parts[1].replace(/^[\-\*\s]+/, "").trim();
        if (!isInBottomHalf) {
          if (leftCol && !leftCol.toUpperCase().includes("STRENGTHS") && leftCol.length > 2) strengths.push(leftCol);
          if (rightCol && !rightCol.toUpperCase().includes("WEAKNESSES") && rightCol.length > 2) weaknesses.push(rightCol);
        } else {
          if (leftCol && !leftCol.toUpperCase().includes("OPPORTUNITIES") && leftCol.length > 2) opportunities.push(leftCol);
          if (rightCol && !rightCol.toUpperCase().includes("THREATS") && rightCol.length > 2) threats.push(rightCol);
        }
      }
    }
  }

  return { strengths, weaknesses, opportunities, threats };
}

function BentoSWOTGrid({ content }: { content: string }) {
  const { strengths, weaknesses, opportunities, threats } = parseSWOTFromText(content);
  return (
    <div className="my-6 space-y-4">
      <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
        <div className="flex items-center gap-2">
          <span className="p-1 bg-zinc-900 text-white rounded">
            <Shield size={14} />
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-zinc-900">Strategic SWOT Matrix</span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl border-l-4 border-l-emerald-600 p-4">
          <span className="font-bold text-emerald-800 text-xs uppercase block mb-2">🟢 Strengths</span>
          <ul className="space-y-1.5 text-xs text-zinc-700">
            {strengths.map((s, idx) => <li key={idx} className="flex gap-2"><span className="text-emerald-500">•</span>{s}</li>)}
          </ul>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl border-l-4 border-l-rose-500 p-4">
          <span className="font-bold text-rose-800 text-xs uppercase block mb-2">🔴 Weaknesses</span>
          <ul className="space-y-1.5 text-xs text-zinc-700">
            {weaknesses.map((w, idx) => <li key={idx} className="flex gap-2"><span className="text-rose-500">•</span>{w}</li>)}
          </ul>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl border-l-4 border-l-indigo-600 p-4">
          <span className="font-bold text-indigo-800 text-xs uppercase block mb-2">🔵 Opportunities</span>
          <ul className="space-y-1.5 text-xs text-zinc-700">
            {opportunities.map((o, idx) => <li key={idx} className="flex gap-2"><span className="text-indigo-500">•</span>{o}</li>)}
          </ul>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl border-l-4 border-l-amber-500 p-4">
          <span className="font-bold text-amber-800 text-xs uppercase block mb-2">🟠 Threats</span>
          <ul className="space-y-1.5 text-xs text-zinc-700">
            {threats.map((t, idx) => <li key={idx} className="flex gap-2"><span className="text-amber-500">•</span>{t}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}

// 2D Positioning Map Parser
interface Point {
  name: string;
  x: number;
  y: number;
  isSubject: boolean;
}

function parseAsciiCoordinates(ascii: string, companyName: string): { points: Point[]; xLabelLeft: string; xLabelRight: string; yLabelTop: string; yLabelBottom: string } {
  const lines = ascii.split("\n");
  const points: Point[] = [];
  let yLabelTop = "High-End Luxury";
  let yLabelBottom = "Mid-Market";
  let xLabelLeft = "Conservative Brand";
  let xLabelRight = "Modern Brand";

  let centerLineIdx = -1;
  let centerCharIdx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes("+") && lines[i].includes("---")) {
      centerLineIdx = i;
      centerCharIdx = lines[i].indexOf("+");
      break;
    }
  }

  if (centerLineIdx === -1) {
    centerLineIdx = Math.floor(lines.length / 2);
    centerCharIdx = 20;
  }

  for (const line of lines) {
    const topMatch = line.match(/\[([^\]]+)\]/);
    if (topMatch) {
      const val = topMatch[1];
      if (lines.indexOf(line) < centerLineIdx) {
        if (line.includes("---")) {
          const parts = line.split(/---+/);
          if (parts.length >= 2) {
            const leftMatch = parts[0].match(/\[([^\]]+)\]/);
            const rightMatch = parts[1].match(/\[([^\]]+)\]/);
            if (leftMatch) xLabelLeft = leftMatch[1];
            if (rightMatch) xLabelRight = rightMatch[1];
          }
        } else {
          yLabelTop = val;
        }
      } else if (lines.indexOf(line) > centerLineIdx) {
        yLabelBottom = val;
      }
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === centerLineIdx) continue;
    let starIdx = line.indexOf("*");
    if (starIdx !== -1) {
      let name = line.substring(starIdx + 1).trim();
      const rawY = centerLineIdx - i;
      const y = rawY / Math.max(1, centerLineIdx);
      const rawX = starIdx - centerCharIdx;
      const x = Math.min(1, Math.max(-1, rawX / 15));
      const isSubject = name.toLowerCase().includes("subject") || name.toLowerCase().includes("celeste") || name.toUpperCase().includes(companyName?.toUpperCase() || "___");
      points.push({ name, x, y, isSubject });
    }
  }

  return { points, xLabelLeft, xLabelRight, yLabelTop, yLabelBottom };
}

function InteractivePositioningMap({ content, companyName }: { content: string; companyName: string }) {
  const { points, xLabelLeft, xLabelRight, yLabelTop, yLabelBottom } = parseAsciiCoordinates(content, companyName);
  const [selectedPoint, setSelectedPoint] = useState<any>(null);

  useEffect(() => {
    const subject = points.find(p => p.isSubject);
    if (subject) setSelectedPoint(subject);
    else if (points.length > 0) setSelectedPoint(points[0]);
  }, [points]);

  return (
    <div className="my-6 bg-white border border-zinc-200 rounded-2xl p-6 shadow-sm">
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1">
          <div className="relative w-full aspect-[4/3] bg-zinc-50 border border-zinc-200 rounded-xl overflow-hidden p-6">
            <div className="absolute top-0 bottom-0 left-1/2 w-0.5 border-l border-dashed border-zinc-300 transform -translate-x-1/2" />
            <div className="absolute left-0 right-0 top-1/2 h-0.5 border-t border-dashed border-zinc-300 transform -translate-y-1/2" />
            <span className="absolute top-2 left-2 text-[8px] uppercase font-bold text-zinc-400">🏛️ {yLabelTop} - {xLabelLeft}</span>
            <span className="absolute top-2 right-2 text-[8px] uppercase font-bold text-zinc-400 text-right">🚀 {yLabelTop} - {xLabelRight}</span>
            <span className="absolute bottom-2 left-2 text-[8px] uppercase font-bold text-zinc-400">💵 {yLabelBottom} - {xLabelLeft}</span>
            <span className="absolute bottom-2 right-2 text-[8px] uppercase font-bold text-zinc-400 text-right">⚡ {yLabelBottom} - {xLabelRight}</span>
            {points.map((pt, idx) => {
              const leftPercent = 50 + pt.x * 42;
              const bottomPercent = 50 + pt.y * 42;
              const isSelected = selectedPoint?.name === pt.name;
              return (
                <button
                  key={idx}
                  onClick={() => setSelectedPoint(pt)}
                  className="absolute transform -translate-x-1/2 translate-y-1/2 z-20"
                  style={{ left: `${leftPercent}%`, bottom: `${bottomPercent}%` }}
                >
                  <div className={`w-5 h-5 rounded-full border-2 text-[9px] font-bold text-white flex items-center justify-center shadow transition-transform ${pt.isSubject ? "bg-emerald-600 scale-125" : "bg-indigo-600"} ${isSelected ? "ring-2 ring-zinc-950 scale-135 bg-emerald-400" : ""}`}>
                    {pt.isSubject ? "⭐" : idx + 1}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="w-full lg:w-64 border-t lg:border-t-0 lg:border-l border-zinc-200 pt-4 lg:pt-0 lg:pl-4 flex flex-col justify-between">
          <div className="space-y-3">
            <span className="text-[10px] font-mono font-bold text-zinc-400 block uppercase">Map Inspector</span>
            {selectedPoint ? (
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-2">
                <h5 className="font-bold text-zinc-950 text-sm leading-tight">{selectedPoint.name}</h5>
                <p className="text-xs text-zinc-600">
                  {selectedPoint.isSubject ? "⭐ Subject Project Profile" : "🏡 Active Competitor Project"}
                </p>
                <div className="text-[11px] text-zinc-500 leading-relaxed font-semibold">
                  Sits in the {selectedPoint.y > 0 ? "Premium / High Pricing" : "Affordable / Value"} segment, styled in a {selectedPoint.x > 0 ? "highly Modern & Contemporary" : "Classic / Conservative"} architecture.
                </div>
              </div>
            ) : (
              <p className="text-xs text-zinc-400 italic">Click a bubble to inspect.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Live Dynamic Markdown Exporter String Construction
function generateDetailedReportMarkdown(report: CompetitorResearchReport): string {
  let md = `# BOARDROOM COMPETITIVE STRATEGY BRIEFING\n\n`;
  md += `## Subject: ${report.companyName} (${report.industry})\n`;
  md += `Target Area: ${report.targetArea} | Date: ${report.date}\n\n`;
  md += `Full data-backed operational assessment automatically compiled for boardroom review.\n\n`;

  // 1. Micro-Market Competitive Overview
  md += `### 1. Micro-Market Competitive Overview\n\n`;
  md += `#### Market Composition\n`;
  md += `| Category | Count | Share % |\n`;
  md += `| --- | --- | --- |\n`;
  (report.competitiveOverview?.marketComposition || []).forEach(item => {
    md += `| ${item.category} | ${item.count} | ${item.sharePercent} |\n`;
  });
  md += `\n`;

  md += `#### Inventory Estimates\n`;
  md += `| Metric | Value |\n`;
  md += `| --- | --- |\n`;
  (report.competitiveOverview?.inventoryEstimates || []).forEach(item => {
    md += `| ${item.metric} | ${item.value} |\n`;
  });
  md += `\n`;

  md += `- **Competitive Intensity Score**: ${report.competitiveOverview?.competitiveIntensityScore || "N/A"}\n\n`;

  md += `#### Key Observations\n`;
  (report.competitiveOverview?.keyObservations || []).forEach(obs => {
    md += `- ${obs}\n`;
  });
  md += `\n`;

  // 2. Complete Competitor Database
  md += `### 2. Complete Competitor Database\n\n`;
  md += `| Project | Developer | Distance | Type | Launch Year | Possession | Status | RERA | Land Parcel | Towers/Floors | Total Units | Units Sold | Unsold | Construction % |\n`;
  md += `| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  (report.competitorDatabase || []).forEach(item => {
    md += `| ${item.project} | ${item.developer} | ${item.distance} | ${item.projectType} | ${item.launchYear} | ${item.possession} | ${item.status} | ${item.reraStatus} | ${item.landParcel} | ${item.towersFloors} | ${item.totalUnits} | ${item.unitsSold} | ${item.unsoldInventory} | ${item.constructionProgress} |\n`;
  });
  md += `\n`;

  // 3. Product Configuration Analysis
  md += `### 3. Competitor Locations Map\n\nCompetitor locations are pinned on the interactive map in the report.\n\n`;

  md += `### 4. Product Configuration Analysis\n\n`;
  md += `#### Competing Configurations\n`;
  md += `| Project | Configuration | Carpet Area | Built-Up Area | Ticket Size | Rate/sqft | Efficiency |\n`;
  md += `| --- | --- | --- | --- | --- | --- | --- |\n`;
  (report.productConfiguration?.configurations || []).forEach(item => {
    md += `| ${item.project} | ${item.configuration} | ${item.carpetArea} | ${item.builtUpArea} | ${item.ticketSize} | ${item.ratePerCarpetSqft} | ${item.floorPlanEfficiency} |\n`;
  });
  md += `\n`;

  md += `#### Market Averages\n`;
  md += `| Metric | Value |\n`;
  md += `| --- | --- |\n`;
  (report.productConfiguration?.marketAverages || []).forEach(item => {
    md += `| ${item.metric} | ${item.value} |\n`;
  });
  md += `\n`;

  // 4. Pricing Intelligence
  md += `### 5. Pricing Intelligence\n\n`;
  md += `#### Price Benchmark Matrix\n`;
  md += `| Metric | Value |\n`;
  md += `| --- | --- |\n`;
  report.pricingIntelligence.priceBenchmark.forEach(item => {
    md += `| ${item.metric} | ${item.value} |\n`;
  });
  md += `\n`;

  md += `#### Commercial Levers\n`;
  md += `| Lever | Prevalence | Typical Value |\n`;
  md += `| --- | --- | --- |\n`;
  report.pricingIntelligence.commercialLevers.forEach(item => {
    md += `| ${item.lever} | ${item.prevalence} | ${item.typicalValue} |\n`;
  });
  md += `\n`;

  md += `#### Developer Pricing Strategy\n`;
  report.pricingIntelligence.developerPricingStrategy.forEach(item => {
    md += `- **${item.project}**: ${item.strategy} (Rationale: ${item.rationale})\n`;
  });
  md += `\n`;

  // 5. Sales Strategy Analysis
  md += `### 6. Sales Strategy Analysis\n\n`;
  md += `#### Mystery Shopping Findings\n`;
  md += `| Project | Sales Pitch | Unique Selling Proposition (USP) | Urgency Tactics | Site Visit Experience | Closing Technique |\n`;
  md += `| --- | --- | --- | --- | --- | --- |\n`;
  report.salesStrategyAnalysis.mysteryShopFindings.forEach(item => {
    md += `| ${item.project} | ${item.salesPitch} | ${item.usp} | ${item.urgencyTactics} | ${item.siteVisitExperience} | ${item.closingTechnique} |\n`;
  });
  md += `\n`;

  md += `#### Broker and Channel Handling\n`;
  report.salesStrategyAnalysis.brokerAndChannelHandling.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  md += `#### Key Insights\n`;
  report.salesStrategyAnalysis.keyInsights.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  // 6. Customer Decision Analysis
  md += `### 7. Customer Decision Analysis\n\n`;
  md += `#### Top Buying Reasons\n`;
  md += `| Rank | Reason | Weight |\n`;
  md += `| --- | --- | --- |\n`;
  report.customerDecisionAnalysis.topBuyingReasons.forEach(item => {
    md += `| ${item.rank} | ${item.reason} | ${item.weight} |\n`;
  });
  md += `\n`;

  md += `#### Key Objections\n`;
  report.customerDecisionAnalysis.topObjections.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  md += `#### Cancellation Reasons\n`;
  report.customerDecisionAnalysis.cancellationReasons.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  md += `#### Common Complaints\n`;
  report.customerDecisionAnalysis.commonComplaints.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  // 7. Amenity Benchmarking
  md += `### 8. Amenity Benchmarking\n\n`;
  md += `#### Amenity Matrix\n`;
  md += `| Amenity | Market Availability | Quality Benchmark | Gap Opportunity |\n`;
  md += `| --- | --- | --- | --- |\n`;
  report.amenityBenchmarking.amenityMatrix.forEach(item => {
    md += `| ${item.amenity} | ${item.availabilityAcrossMarket} | ${item.qualityBenchmark} | ${item.gapOpportunity} |\n`;
  });
  md += `\n`;

  md += `#### Project Rankings\n`;
  md += `| Project | Amenity Score |\n`;
  md += `| --- | --- |\n`;
  report.amenityBenchmarking.projectRanking.forEach(item => {
    md += `| ${item.project} | ${item.amenityScore} |\n`;
  });
  md += `\n`;

  md += `#### Exploitable Gaps\n`;
  report.amenityBenchmarking.exploitableGaps.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  // 8. Location Connectivity
  md += `### 9. Location Connectivity\n\n`;
  md += `#### Infrastructure Nodes\n`;
  md += `| Node | Name | Distance | Impact |\n`;
  md += `| --- | --- | --- | --- |\n`;
  report.locationConnectivity.infrastructureNodes.forEach(item => {
    md += `| ${item.node} | ${item.name} | ${item.distance} | ${item.impact} |\n`;
  });
  md += `\n`;

  md += `#### Upcoming Infrastructure\n`;
  report.locationConnectivity.upcomingInfrastructure.forEach(item => {
    md += `- ${item}\n`;
  });
  md += `\n`;

  md += `#### Appreciation Potential\n`;
  md += `${report.locationConnectivity.appreciationPotential}\n\n`;

  // 9. Developer Benchmarking
  md += `### 10. Developer Benchmarking\n\n`;
  md += `#### Developer Metrics\n`;
  md += `| Developer | Delivery Record | Construction Quality | Customer Satisfaction | Financial Strength | Years in Business | Projects Delivered | Litigation History | Developer Score |\n`;
  md += `| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  report.developerBenchmarking.forEach(item => {
    md += `| ${item.developer} | ${item.deliveryRecord} | ${item.constructionQuality} | ${item.customerSatisfaction} | ${item.financialStrength} | ${item.yearsInBusiness} | ${item.projectsDelivered} | ${item.litigationHistory} | ${item.developerScore} |\n`;
  });
  md += `\n`;

  // 10. Digital Presence
  md += `### 11. Digital Presence\n\n`;
  md += `#### Digital Presence Comparison\n`;
  md += `| Project | Website Quality | SEO Visibility | Paid Ads Activity | Social Engagement | Virtual Tours / 3D Walkthroughs | Google Rating | Portal Ratings | Digital Presence Score |\n`;
  md += `| --- | --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  report.digitalPresence.forEach(item => {
    md += `| ${item.project} | ${item.websiteQuality} | ${item.seoVisibility} | ${item.paidAdsActivity} | ${item.socialEngagement} | ${item.virtualTours} | ${item.googleRating} | ${item.portalRatings} | ${item.digitalScore} |\n`;
  });
  md += `\n`;

  // 11. Inventory Health
  md += `### 12. Inventory Health\n\n`;
  md += `| Metric | Value |\n`;
  md += `| --- | --- |\n`;
  report.inventoryHealth.metrics.forEach(item => {
    md += `| ${item.metric} | ${item.value} |\n`;
  });
  md += `\nMarket Verdict: ${report.inventoryHealth.marketVerdict}\n\n`;

  // 12. Demand Analysis
  md += `### 13. Demand Analysis\n\n`;
  md += `#### Buyer Segment Composition\n`;
  md += `| Buyer Segment | Share of Demand | Behaviour & Buying Pattern |\n`;
  md += `| --- | --- | --- |\n`;
  report.demandAnalysis.buyerMix.forEach(item => {
    md += `| ${item.segment} | ${item.sharePercent} | ${item.behaviourNote} |\n`;
  });
  md += `\n`;
  md += `- **Fastest Selling Configuration**: ${report.demandAnalysis.fastestSellingConfiguration}\n`;
  md += `- **Slowest Selling Configuration**: ${report.demandAnalysis.slowestSellingConfiguration}\n`;
  md += `- **Budget Preference**: ${report.demandAnalysis.budgetPreference}\n\n`;

  // 14. Rental Investment
  md += `### 14. Rental Investment\n\n`;
  md += `#### Rental Yields Matrix\n`;
  md += `| Configuration | Average Rent | Average Price | Gross Yield | Vacancy Rate |\n`;
  md += `| --- | --- | --- | --- | --- |\n`;
  report.rentalInvestment.rentalYields.forEach(item => {
    md += `| ${item.configuration} | ${item.averageRent} | ${item.averagePrice} | ${item.grossYield} | ${item.vacancyRate} |\n`;
  });
  md += `\n`;
  md += `- **Capital Appreciation Projection**: ${report.rentalInvestment.capitalAppreciation}\n`;
  md += `- **Best Performing Option**: ${report.rentalInvestment.bestInvestmentOption}\n\n`;
  if (report.rentalInvestment.resaleRateEvidence?.length) {
    md += `#### Resale Rate Evidence — Source-Ranked\n`;
    md += `| # | Source | Data Type | Reliability | Rate Found | Notes |\n`;
    md += `| --- | --- | --- | --- | --- | --- |\n`;
    report.rentalInvestment.resaleRateEvidence.forEach(item => {
      md += `| ${item.rank} | ${item.source} | ${item.dataType} | ${item.reliability} | ${item.rateFound} | ${item.notes} |\n`;
    });
    md += `\n`;
  }

  // 15. Future Pipeline
  md += `### 15. Future Pipeline\n\n`;
  if (report.futurePipeline.upcomingCompanies?.length) {
    md += `#### Upcoming Companies in the Area\n`;
    md += `| Sr. No. | Company Name | Type of Industry |\n`;
    md += `| --- | --- | --- |\n`;
    report.futurePipeline.upcomingCompanies.forEach((item, idx) => {
      md += `| ${idx + 1} | ${item.companyName} | ${item.industryType} |\n`;
    });
    md += `\n`;
  }
  md += `#### Upcoming Projects\n`;
  md += `| Project | Developer | Expected Launch | Expected Pricing | Expected Inventory | Target Segment |\n`;
  md += `| --- | --- | --- | --- | --- | --- |\n`;
  report.futurePipeline.upcomingProjects.forEach(item => {
    md += `| ${item.project} | ${item.developer} | ${item.launchTimeline} | ${item.expectedPricing} | ${item.expectedInventory} | ${item.targetSegment} |\n`;
  });
  md += `\n`;

  md += `#### Impact Assessment\n`;
  md += `| Factor | Expected Impact |\n`;
  md += `| --- | --- |\n`;
  report.futurePipeline.impactAssessment.forEach(item => {
    md += `| ${item.factor} | ${item.impact} |\n`;
  });
  md += `\n`;

  // 15. SWOT Analysis
  md += `### 16. SWOT Analysis\n\n`;
  report.swotAnalysis.forEach(item => {
    md += `#### SWOT: ${item.entity}\n`;
    md += `\`\`\`\n`;
    md += `+-----------------------------------------+-----------------------------------------+\n`;
    md += `| STRENGTHS                               | WEAKNESSES                              |\n`;
    md += `+-----------------------------------------+-----------------------------------------+\n`;
    const strCount = Math.max(item.strengths.length, item.weaknesses.length);
    for (let i = 0; i < strCount; i++) {
      const s = item.strengths[i] || "";
      const w = item.weaknesses[i] || "";
      const sPad = s.padEnd(39).substring(0, 39);
      const wPad = w.padEnd(39).substring(0, 39);
      md += `| - ${sPad} | - ${wPad} |\n`;
    }
    md += `+-----------------------------------------+-----------------------------------------+\n`;
    md += `| OPPORTUNITIES                           | THREATS                                 |\n`;
    md += `+-----------------------------------------+-----------------------------------------+\n`;
    const oppCount = Math.max(item.opportunities.length, item.threats.length);
    for (let i = 0; i < oppCount; i++) {
      const o = item.opportunities[i] || "";
      const t = item.threats[i] || "";
      const oPad = o.padEnd(39).substring(0, 39);
      const tPad = t.padEnd(39).substring(0, 39);
      md += `| - ${oPad} | - ${tPad} |\n`;
    }
    md += `+-----------------------------------------+-----------------------------------------+\n`;
    md += `\`\`\`\n\n`;
  });

  // 16. Sales Battle Cards
  md += `### 17. Sales Battle Cards\n\n`;
  report.salesBattleCards.forEach(card => {
    md += `#### Battle Card: ${card.competitor}\n`;
    md += `* **Summary**: ${card.summary}\n`;
    md += `* **Win Probability**: ${card.winProbability}\n`;
    md += `* **Strengths**: ${card.strengths.join(", ")}\n`;
    md += `* **Weaknesses**: ${card.weaknesses.join(", ")}\n`;
    md += `* **Customer Perception**: ${card.customerPerception}\n`;
    md += `* **Ideal Customer**: ${card.idealCustomer}\n`;
    md += `* **Closing Statement**: ${card.closingStatement}\n`;
    md += `* **Likely Objections & Counters**:\n`;
    card.likelyObjections.forEach(obj => {
      md += `  - Objection: "${obj.objection}" -> Counter: "${obj.counter}"\n`;
    });
    md += `* **Talking Points**:\n`;
    card.talkingPoints.forEach(pt => {
      md += `  - ${pt}\n`;
    });
    md += `\n`;
  });

  // 17. Positioning Strategy
  md += `### 18. Positioning Strategy\n\n`;
  md += `#### Strategic Levers\n`;
  md += `| Lever | Recommendation | Justification |\n`;
  md += `| --- | --- | --- |\n`;
  report.positioningStrategy.forEach(item => {
    md += `| ${item.lever} | ${item.recommendation} | ${item.justification} |\n`;
  });
  md += `\n`;

  // 18. Executive Dashboard
  md += `### 19. Executive Dashboard\n\n`;
  md += `| Project | Price Rating | Sales Velocity | Inventory | Brand Rating | Value for Money | Investment Rating | Customer Satisfaction |\n`;
  md += `| --- | --- | --- | --- | --- | --- | --- | --- |\n`;
  report.executiveDashboard.forEach(item => {
    md += `| ${item.project} | ${item.priceRating} | ${item.salesVelocityRating} | ${item.inventoryRating} | ${item.brandRating} | ${item.valueForMoneyRating} | ${item.investmentRating} | ${item.customerSatisfactionRating} |\n`;
  });
  md += `\n`;

  // 19. Management Recommendations
  md += `### 20. Management Recommendations\n\n`;
  md += `| Priority | Focus Area | Strategic Recommendation | Analytical Reasoning |\n`;
  md += `| --- | --- | --- | --- |\n`;
  report.managementRecommendations.forEach(item => {
    md += `| ${item.priority} | ${item.area} | ${item.recommendation} | ${item.reasoning} |\n`;
  });
  md += `\n`;

  return md;
}

interface CompetitorResearchModalProps {
  report: CompetitorResearchReport;
  onClose: () => void;
  onUpdate: (updated: CompetitorResearchReport) => void;
  /** Shown for saved (cached) reports: runs a fresh AI generation. */
  onRegenerate?: () => void;
}

export default function CompetitorResearchModal({
  report: initialReport,
  onClose,
  onUpdate,
  onRegenerate,
}: CompetitorResearchModalProps) {
  const [report, setReport] = useState<CompetitorResearchReport>(initialReport);
  const [isDownloadingPDF, setIsDownloadingPDF] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Auto-synchronize backend detailedReportMarkdown field whenever structured fields change!
  useEffect(() => {
    const updatedMarkdown = generateDetailedReportMarkdown(report);
    if (report.detailedReportMarkdown !== updatedMarkdown) {
      const updated = { ...report, detailedReportMarkdown: updatedMarkdown };
      setReport(updated);
      onUpdate(updated);
    }
  }, [
    report.companyName, report.industry, report.competitiveOverview, report.competitorDatabase,
    report.productConfiguration, report.pricingIntelligence, report.salesStrategyAnalysis,
    report.customerDecisionAnalysis, report.amenityBenchmarking, report.locationConnectivity,
    report.developerBenchmarking, report.digitalPresence, report.inventoryHealth, report.demandAnalysis,
    report.rentalInvestment, report.futurePipeline, report.swotAnalysis, report.salesBattleCards,
    report.positioningStrategy, report.executiveDashboard, report.managementRecommendations
  ]);

  const handleTextChange = (key: keyof CompetitorResearchReport, value: string) => {
    const updated = { ...report, [key]: value };
    setReport(updated);
    onUpdate(updated);
  };

  const handleNestedFieldChange = (section: keyof CompetitorResearchReport, field: string, value: any) => {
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

  const updateSectionArrayItem = (
    section: keyof CompetitorResearchReport,
    field: string | null,
    index: number,
    itemKey: string | null,
    value: string
  ) => {
    if (field === null) {
      const list = [...(report[section] as any)];
      list[index] = { ...list[index], [itemKey!]: value };
      const updated = { ...report, [section]: list };
      setReport(updated);
      onUpdate(updated);
    } else {
      const sectionData = { ...(report[section] as any) };
      const list = [...sectionData[field]];
      if (itemKey === null) {
        list[index] = value;
      } else {
        list[index] = { ...list[index], [itemKey]: value };
      }
      sectionData[field] = list;
      const updated = { ...report, [section]: sectionData };
      setReport(updated);
      onUpdate(updated);
    }
  };

  const addSectionArrayItem = (
    section: keyof CompetitorResearchReport,
    field: string | null,
    defaultVal: any
  ) => {
    if (field === null) {
      const list = [...(report[section] as any), defaultVal];
      const updated = { ...report, [section]: list };
      setReport(updated);
      onUpdate(updated);
    } else {
      const sectionData = { ...(report[section] as any) };
      sectionData[field] = [...(sectionData[field] || []), defaultVal];
      const updated = { ...report, [section]: sectionData };
      setReport(updated);
      onUpdate(updated);
    }
  };

  const removeSectionArrayItem = (
    section: keyof CompetitorResearchReport,
    field: string | null,
    index: number
  ) => {
    if (field === null) {
      const list = (report[section] as any).filter((_: any, idx: number) => idx !== index);
      const updated = { ...report, [section]: list };
      setReport(updated);
      onUpdate(updated);
    } else {
      const sectionData = { ...(report[section] as any) };
      sectionData[field] = sectionData[field].filter((_: any, idx: number) => idx !== index);
      const updated = { ...report, [section]: sectionData };
      setReport(updated);
      onUpdate(updated);
    }
  };

  const handleDownloadPDF = async () => {
    try {
      setIsDownloadingPDF(true);
      await exportCompetitorResearchPdf(report);
    } catch (error: any) {
      alert("Error generating PDF: " + error.message);
    } finally {
      setIsDownloadingPDF(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/75 backdrop-blur-sm p-4 overflow-y-auto" onClick={onClose}>
      <div className="relative w-[98vw] h-[97vh] bg-white rounded-2xl shadow-2xl border-2 border-zinc-300 flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        
        {/* Main Header */}
        <div className="flex items-center justify-between px-8 py-4 bg-zinc-100 border-b-2 border-zinc-200 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white rounded-lg border border-zinc-200 shadow-xs flex items-center justify-center">
              <img src={logoImg} alt="Brickfour Logo" className="h-8 w-auto object-contain" />
            </div>
            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-emerald-800 block">Competitive Landscape &amp; Strategy</span>
              <h2 className="text-xl font-extrabold text-zinc-950 tracking-tight">Competitor Research Hub</h2>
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
                  <Download size={16} /> Download PDF
                </>
              )}
            </button>
            <button onClick={onClose} className="p-1.5 hover:bg-zinc-200 rounded-lg transition-colors text-zinc-600 cursor-pointer">
              <X size={22} />
            </button>
          </div>
        </div>



        {/* Content Area & Side Chat Panel */}
        <div className="flex-1 flex overflow-hidden min-h-0 relative">
          {/* Left: Main Report Content */}
          <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-zinc-50/50">
          
          {/* Top Branding Sheet */}
          <div className="bg-white border-2 border-zinc-200 rounded-xl p-6 shadow-sm space-y-4">
            <div className="border-b border-zinc-200 pb-3 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-800 tracking-widest uppercase font-mono bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                OFFICIAL COMPETITIVE BRIEFING
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-1">Subject Project Name</label>
                <input
                  type="text"
                  value={report.companyName}
                  onChange={(e) => handleTextChange("companyName", e.target.value)}
                  className="w-full text-lg font-extrabold text-zinc-950 border-b border-zinc-200 focus:border-emerald-600 focus:outline-none pb-1 bg-zinc-50 px-2 py-1 rounded"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-extrabold tracking-wider text-zinc-400 mb-1">Industry Segment</label>
                <input
                  type="text"
                  value={report.industry}
                  onChange={(e) => handleTextChange("industry", e.target.value)}
                  className="w-full text-sm font-bold text-zinc-800 border-b border-zinc-200 focus:border-emerald-600 focus:outline-none pb-1 bg-zinc-50 px-2 py-1 rounded"
                />
              </div>
            </div>
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="block font-bold text-zinc-400 uppercase text-[9px]">Target Area</span>
                <span className="font-bold text-zinc-800 block mt-0.5">{report.targetArea}</span>
              </div>
              <div>
                <span className="block font-bold text-zinc-400 uppercase text-[9px]">Analysis Date</span>
                <span className="font-mono font-bold text-zinc-800 block mt-0.5">{report.date}</span>
              </div>
              <div className="col-span-2 border-t border-zinc-200 pt-2 mt-1">
                <span className="block font-bold text-zinc-400 uppercase text-[9px]">Subject Website Context</span>
                <a href={report.websiteUrl} target="_blank" referrerPolicy="no-referrer" className="text-emerald-700 font-bold underline truncate block mt-0.5">{report.websiteUrl}</a>
              </div>
            </div>
          </div>
        </div>

          <div className="space-y-8">
            {/* 1. MICRO-MARKET COMPETITIVE OVERVIEW */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
              <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">1</span>
                MICRO-MARKET COMPETITIVE OVERVIEW
              </h3>
              <div className="space-y-6">
                  {/* Competitive Intensity Score */}
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1">Competitive Intensity Score</label>
                    <input
                      type="text"
                      value={report.competitiveOverview?.competitiveIntensityScore || ""}
                      onChange={(e) => handleNestedFieldChange("competitiveOverview", "competitiveIntensityScore", e.target.value)}
                      className="w-full text-sm p-2 border border-zinc-200 rounded-lg focus:ring-1 focus:ring-emerald-500 bg-zinc-50"
                    />
                  </div>

                  {/* Market Composition */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-zinc-700">Market Composition</label>
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Category</th>
                            <th className="p-3">Count</th>
                            <th className="p-3">Share %</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {(report.competitiveOverview?.marketComposition || []).map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.category}
                                  onChange={(e) => updateSectionArrayItem("competitiveOverview", "marketComposition", idx, "category", e.target.value)}
                                  className="w-full p-1 bg-zinc-50 rounded"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.count}
                                  onChange={(e) => updateSectionArrayItem("competitiveOverview", "marketComposition", idx, "count", e.target.value)}
                                  className="w-full p-1 bg-zinc-50 rounded"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.sharePercent}
                                  onChange={(e) => updateSectionArrayItem("competitiveOverview", "marketComposition", idx, "sharePercent", e.target.value)}
                                  className="w-full p-1 bg-zinc-50 rounded"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => removeSectionArrayItem("competitiveOverview", "marketComposition", idx)}
                                  className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button
                      onClick={() => addSectionArrayItem("competitiveOverview", "marketComposition", { category: "New Segment", count: "0", sharePercent: "0%" })}
                      className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Composition Row
                    </button>
                  </div>

                  {/* Inventory Estimates */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-zinc-700">Inventory Estimates</label>
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Metric</th>
                            <th className="p-3">Value</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {(report.competitiveOverview?.inventoryEstimates || []).map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.metric}
                                  onChange={(e) => updateSectionArrayItem("competitiveOverview", "inventoryEstimates", idx, "metric", e.target.value)}
                                  className="w-full p-1 bg-zinc-50 rounded"
                                />
                              </td>
                              <td className="p-2">
                                <input
                                  type="text"
                                  value={item.value}
                                  onChange={(e) => updateSectionArrayItem("competitiveOverview", "inventoryEstimates", idx, "value", e.target.value)}
                                  className="w-full p-1 bg-zinc-50 rounded"
                                />
                              </td>
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => removeSectionArrayItem("competitiveOverview", "inventoryEstimates", idx)}
                                  className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button
                      onClick={() => addSectionArrayItem("competitiveOverview", "inventoryEstimates", { metric: "New Metric", value: "0" })}
                      className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Inventory Row
                    </button>
                  </div>

                  {/* Key Observations */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-zinc-700">Key Observations</label>
                    <div className="space-y-2">
                      {(report.competitiveOverview?.keyObservations || []).map((obs, idx) => (
                        <div key={idx} className="flex gap-2 items-center">
                          <input
                            type="text"
                            value={obs}
                            onChange={(e) => updateSectionArrayItem("competitiveOverview", "keyObservations", idx, null, e.target.value)}
                            className="flex-1 p-2 text-sm border border-zinc-200 rounded-lg bg-zinc-50"
                          />
                          <button
                            onClick={() => removeSectionArrayItem("competitiveOverview", "keyObservations", idx)}
                            className="text-rose-600 hover:bg-rose-50 p-1.5 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => addSectionArrayItem("competitiveOverview", "keyObservations", "New observation detail")}
                      className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Observation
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

            {/* 2. COMPLETE COMPETITOR DATABASE */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
              <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">2</span>
                COMPLETE COMPETITOR DATABASE
              </h3>
              <div className="space-y-4">
                  <div className="border border-zinc-200 rounded-lg overflow-x-auto">
                    <table className="text-[11px] text-left border-collapse min-w-[1800px]">
                      <thead>
                        <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                          <th className="p-2.5 min-w-[150px]">Project</th>
                          <th className="p-2.5 min-w-[150px]">Developer</th>
                          <th className="p-2.5 min-w-[100px]">Distance</th>
                          <th className="p-2.5 min-w-[120px]">Type</th>
                          <th className="p-2.5 min-w-[100px]">Launch Year</th>
                          <th className="p-2.5 min-w-[100px]">Possession</th>
                          <th className="p-2.5 min-w-[100px]">Status</th>
                          <th className="p-2.5 min-w-[100px]">RERA</th>
                          <th className="p-2.5 min-w-[100px]">Land Parcel</th>
                          <th className="p-2.5 min-w-[100px]">Towers/Floors</th>
                          <th className="p-2.5 min-w-[100px]">Total Units</th>
                          <th className="p-2.5 min-w-[100px]">Units Sold</th>
                          <th className="p-2.5 min-w-[100px]">Unsold</th>
                          <th className="p-2.5 min-w-[100px]">Construction %</th>
                          <th className="p-2.5 w-12 text-center"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.competitorDatabase || []).map((item, idx) => (
                          <tr key={idx} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                            <td className="p-1.5"><input type="text" value={item.project} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "project", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                            <td className="p-1.5"><input type="text" value={item.developer} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "developer", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.distance} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "distance", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.projectType} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "projectType", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.launchYear} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "launchYear", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.possession} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "possession", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.status} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "status", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.reraStatus} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "reraStatus", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.landParcel} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "landParcel", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.towersFloors} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "towersFloors", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-1.5"><input type="text" value={item.totalUnits} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "totalUnits", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                            <td className="p-1.5"><input type="text" value={item.unitsSold} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "unitsSold", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                            <td className="p-1.5"><input type="text" value={item.unsoldInventory} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "unsoldInventory", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                            <td className="p-1.5"><input type="text" value={item.constructionProgress} onChange={(e) => updateSectionArrayItem("competitorDatabase", null, idx, "constructionProgress", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                            <td className="p-1.5 text-center">
                              <button onClick={() => removeSectionArrayItem("competitorDatabase", null, idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded">
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button
                    onClick={() => addSectionArrayItem("competitorDatabase", null, {
                      project: "New Project", developer: "Developer", distance: "0.5 km", projectType: "High-Rise", launchYear: "2024", possession: "2027", status: "Ongoing", reraStatus: "Registered", landParcel: "2 Acres", towersFloors: "2T / 20F", totalUnits: "200", unitsSold: "50", unsoldInventory: "150", constructionProgress: "25%"
                    })}
                    className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"
                  >
                    <Plus size={12} /> Add Database Entry
                  </button>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
            </div>

            {/* 📍 Competitor Locations Map */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
              <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">3</span>
                📍 Competitor Locations Map
              </h3>
              
              <ProjectLocationsMap 
                mapCenter={report.mapCenter} 
                items={report.competitorDatabase} 
              />

              <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                not verified listings, and should be independently confirmed before use in client-facing decisions.
              </p>
            </div>

            {/* 4. PRODUCT CONFIGURATION ANALYSIS */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
              <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">4</span>
                PRODUCT CONFIGURATION ANALYSIS
              </h3>
              <div className="space-y-6">
                  {/* Configurations List */}
                  <div className="space-y-2">
                    <label className="block text-xs font-bold text-zinc-700">Competing Configurations</label>
                    <div className="border border-zinc-200 rounded-lg overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse min-w-[900px]">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Project</th>
                            <th className="p-3">Config</th>
                            <th className="p-3">Carpet Area</th>
                            <th className="p-3">Built-Up Area</th>
                            <th className="p-3">Ticket Size</th>
                            <th className="p-3">Rate / sqft</th>
                            <th className="p-3">Efficiency</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {(report.productConfiguration?.configurations || []).map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100 hover:bg-zinc-50/50">
                              <td className="p-1.5"><input type="text" value={item.project} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "project", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                              <td className="p-1.5"><input type="text" value={item.configuration} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "configuration", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-1.5"><input type="text" value={item.carpetArea} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "carpetArea", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                              <td className="p-1.5"><input type="text" value={item.builtUpArea} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "builtUpArea", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                              <td className="p-1.5"><input type="text" value={item.ticketSize} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "ticketSize", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold text-emerald-800" /></td>
                              <td className="p-1.5"><input type="text" value={item.ratePerCarpetSqft} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "ratePerCarpetSqft", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                              <td className="p-1.5"><input type="text" value={item.floorPlanEfficiency} onChange={(e) => updateSectionArrayItem("productConfiguration", "configurations", idx, "floorPlanEfficiency", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                              <td className="p-1.5 text-center">
                                <button onClick={() => removeSectionArrayItem("productConfiguration", "configurations", idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded">
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button
                      onClick={() => addSectionArrayItem("productConfiguration", "configurations", { project: "Project", configuration: "2 BHK", carpetArea: "750 sqft", builtUpArea: "1000 sqft", ticketSize: "₹1.5 Cr", ratePerCarpetSqft: "₹20,000", floorPlanEfficiency: "75%" })}
                      className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Config Entry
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

              {/* 5. PRICING INTELLIGENCE */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">5</span>
                  PRICING INTELLIGENCE
                </h3>
                <div className="space-y-4">
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Pricing Metric</th>
                            <th className="p-3">Value / Estimation</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.pricingIntelligence.priceBenchmark.map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2"><input type="text" value={item.metric} onChange={(e) => updateSectionArrayItem("pricingIntelligence", "priceBenchmark", idx, "metric", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.value} onChange={(e) => updateSectionArrayItem("pricingIntelligence", "priceBenchmark", idx, "value", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold text-emerald-800" /></td>
                              <td className="p-2 text-center"><button onClick={() => removeSectionArrayItem("pricingIntelligence", "priceBenchmark", idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded"><Trash2 size={14} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button onClick={() => addSectionArrayItem("pricingIntelligence", "priceBenchmark", { metric: "New Metric", value: "₹0" })} className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"><Plus size={12} /> Add Metric Row</button>
                  </div>

                  <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                    Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                    against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                    disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                    not verified listings, and should be independently confirmed before use in client-facing decisions.
                  </p>
              </div>

              {/* 6. SALES STRATEGY ANALYSIS (Custom battle cards vs. spreadsheet) */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">6</span>
                  SALES STRATEGY ANALYSIS
                </h3>
                <div className="space-y-4">
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Project</th>
                            <th className="p-3">Sales Pitch</th>
                            <th className="p-3">USP</th>
                            <th className="p-3">Tactics</th>
                            <th className="p-3">Closing Technique</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.salesStrategyAnalysis.mysteryShopFindings.map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2"><input type="text" value={item.project} onChange={(e) => updateSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", idx, "project", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                              <td className="p-2"><input type="text" value={item.salesPitch} onChange={(e) => updateSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", idx, "salesPitch", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.usp} onChange={(e) => updateSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", idx, "usp", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.urgencyTactics} onChange={(e) => updateSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", idx, "urgencyTactics", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.closingTechnique} onChange={(e) => updateSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", idx, "closingTechnique", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2 text-center"><button onClick={() => removeSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded"><Trash2 size={14} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button onClick={() => addSectionArrayItem("salesStrategyAnalysis", "mysteryShopFindings", { project: "New Competitor", salesPitch: "Pitch", usp: "USP", urgencyTactics: "Tactics", siteVisitExperience: "Excellent", closingTechnique: "Direct Close" })} className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"><Plus size={12} /> Add Mystery Shop Row</button>
                  </div>

                  <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                    Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                    against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                    disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                    not verified listings, and should be independently confirmed before use in client-facing decisions.
                  </p>
              </div>

              {/* 7. CUSTOMER DECISION ANALYSIS */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">7</span>
                  CUSTOMER DECISION ANALYSIS
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50/20">
                    <span className="text-xs uppercase font-extrabold text-zinc-400 block mb-3">Top Buying Drivers</span>
                    <ul className="space-y-2 text-sm">
                      {report.customerDecisionAnalysis.topBuyingReasons.map((item, idx) => (
                        <li key={idx} className="flex justify-between items-center bg-white border border-zinc-150 p-2 rounded shadow-sm">
                          <span className="font-bold text-zinc-700">#{item.rank} {item.reason}</span>
                          <span className="font-mono bg-emerald-50 text-emerald-800 border border-emerald-150 px-2 py-0.5 rounded-full font-extrabold">{item.weight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50/20">
                    <span className="text-xs uppercase font-extrabold text-zinc-400 block mb-3">Key Obstacles &amp; Objections</span>
                    <ul className="space-y-2 text-sm">
                      {report.customerDecisionAnalysis.topObjections.map((objection, idx) => (
                        <li key={idx} className="bg-white border border-zinc-150 p-2.5 rounded shadow-sm">
                          <span className="font-semibold text-zinc-850">{objection}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 8. AMENITY BENCHMARKING */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">8</span>
                  AMENITY BENCHMARKING
                </h3>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                        <th className="p-3">Amenity Feature</th>
                        <th className="p-3">Market Availability</th>
                        <th className="p-3">Quality Benchmark</th>
                        <th className="p-3">Exploitable Gap Opportunity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/60 text-sm">
                      {report.amenityBenchmarking.amenityMatrix.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/30">
                          <td className="p-3 font-bold text-zinc-800">{item.amenity}</td>
                          <td className="p-3">{item.availabilityAcrossMarket}</td>
                          <td className="p-3 font-semibold">{item.qualityBenchmark}</td>
                          <td className="p-3 text-emerald-800 font-bold">{item.gapOpportunity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 9. LOCATION CONNECTIVITY */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">9</span>
                  LOCATION &amp; CONNECTIVITY ASSESSMENT
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-zinc-200 rounded-xl overflow-hidden shadow-sm bg-white">
                    <div className="bg-zinc-50 border-b border-zinc-200 p-3"><span className="text-xs uppercase font-extrabold text-zinc-600 block">Critical Transit &amp; Civic Infrastructure Nodes</span></div>
                    <div className="p-4 divide-y divide-zinc-150 space-y-3">
                      {report.locationConnectivity.infrastructureNodes.map((item, idx) => (
                        <div key={idx} className="flex justify-between items-start py-2 text-sm">
                          <div>
                            <span className="font-bold text-zinc-800 block">{item.name}</span>
                            <span className="text-[10px] text-zinc-400 font-mono uppercase">{item.node}</span>
                          </div>
                          <div className="text-right">
                            <span className="font-mono font-bold text-zinc-800 block">{item.distance}</span>
                            <span className="text-[10px] text-emerald-700 font-bold block">{item.impact}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5 flex flex-col justify-between">
                    <div>
                      <span className="text-xs uppercase font-extrabold text-zinc-400 block mb-3">Upcoming Major Infrastructure</span>
                      <ul className="space-y-3 text-sm leading-relaxed">
                        {report.locationConnectivity.upcomingInfrastructure.map((item, idx) => (
                          <li key={idx} className="bg-white border border-zinc-200 rounded-lg p-3 shadow-inner">
                            <p className="text-zinc-700 font-semibold">{item}</p>
                          </li>
                        ))}
                      </ul>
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

              {/* 10. DEVELOPER BENCHMARKING (Custom dashboard scorecards vs. spreadsheet) */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">10</span>
                  DEVELOPER BENCHMARKING
                </h3>
                <div className="space-y-4">
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Developer</th>
                            <th className="p-3">Delivery Record</th>
                            <th className="p-3">Quality</th>
                            <th className="p-3">Years</th>
                            <th className="p-3">Litigation</th>
                            <th className="p-3">Score</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.developerBenchmarking.map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2"><input type="text" value={item.developer} onChange={(e) => updateSectionArrayItem("developerBenchmarking", null, idx, "developer", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                              <td className="p-2"><input type="text" value={item.deliveryRecord} onChange={(e) => updateSectionArrayItem("developerBenchmarking", null, idx, "deliveryRecord", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.constructionQuality} onChange={(e) => updateSectionArrayItem("developerBenchmarking", null, idx, "constructionQuality", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.yearsInBusiness} onChange={(e) => updateSectionArrayItem("developerBenchmarking", null, idx, "yearsInBusiness", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                              <td className="p-2"><input type="text" value={item.litigationHistory} onChange={(e) => updateSectionArrayItem("developerBenchmarking", null, idx, "litigationHistory", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.developerScore} onChange={(e) => updateSectionArrayItem("developerBenchmarking", null, idx, "developerScore", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono font-bold" /></td>
                              <td className="p-2 text-center"><button onClick={() => removeSectionArrayItem("developerBenchmarking", null, idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded"><Trash2 size={14} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button onClick={() => addSectionArrayItem("developerBenchmarking", null, { developer: "New Developer", deliveryRecord: "Strong", constructionQuality: "Strong", customerSatisfaction: "Strong", financialStrength: "Strong", yearsInBusiness: "10", projectsDelivered: "5", litigationHistory: "None", developerScore: "8.0" })} className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"><Plus size={12} /> Add Developer Row</button>
                  </div>

                  <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                    Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                    against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                    disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                    not verified listings, and should be independently confirmed before use in client-facing decisions.
                  </p>
              </div>

              {/* 11. DIGITAL PRESENCE */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">11</span>
                  DIGITAL PRESENCE MATRIX
                </h3>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                        <th className="p-3">Project / Competitor</th>
                        <th className="p-3">Website Quality</th>
                        <th className="p-3">SEO Visibility</th>
                        <th className="p-3">Paid Ads Activity</th>
                        <th className="p-3">Google Rating</th>
                        <th className="p-3">Digital Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/60 text-sm">
                      {report.digitalPresence.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/30">
                          <td className="p-3 font-bold text-zinc-800">{item.project}</td>
                          <td className="p-3">{item.websiteQuality}</td>
                          <td className="p-3 font-semibold">{item.seoVisibility}</td>
                          <td className="p-3">{item.paidAdsActivity}</td>
                          <td className="p-3 font-mono font-bold text-amber-600">{item.googleRating}</td>
                          <td className="p-3 font-bold text-emerald-800 font-mono">{item.digitalScore}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 12. INVENTORY HEALTH */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">12</span>
                  INVENTORY HEALTH &amp; STAGE ANALYSIS
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="border border-zinc-200 rounded-xl p-4 bg-zinc-50/20 divide-y divide-zinc-200">
                    {report.inventoryHealth.metrics.map((item, idx) => (
                      <div key={idx} className="flex justify-between items-center py-2 text-sm">
                        <span className="font-semibold text-zinc-700">{item.metric}</span>
                        <span className="font-bold text-zinc-900 font-mono">{item.value}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-2 border-dashed border-emerald-200 rounded-xl p-5 bg-emerald-50/30 flex flex-col justify-center">
                    <span className="text-[10px] font-mono font-bold text-emerald-800 uppercase tracking-widest block mb-2">Institutional Market Verdict</span>
                    <p className="text-base font-bold text-emerald-950 leading-relaxed">{report.inventoryHealth.marketVerdict}</p>
                  </div>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 13. DEMAND ANALYSIS */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">13</span>
                  DEMAND METRIC ANALYSIS
                </h3>
                <div className="space-y-3">
                  <h4 className="text-sm font-extrabold text-zinc-900">Buyer Segment Composition</h4>
                  <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white shadow-sm">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                          <th className="p-3 w-48">Buyer Segment</th>
                          <th className="p-3 w-56">Share of Demand</th>
                          <th className="p-3">Behaviour &amp; Buying Pattern</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-200/60">
                        {(report.demandAnalysis.buyerMix || []).map((item, idx) => {
                          const pct = Math.min(100, Math.max(0, parseFloat(String(item.sharePercent).replace(/[^\d.]/g, "")) || 0));
                          return (
                            <tr key={idx} className="hover:bg-zinc-50/40 align-top">
                              <td className="p-3 font-bold text-zinc-800">{item.segment}</td>
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden min-w-[60px]" aria-hidden="true">
                                    <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                                  </div>
                                  <span className="font-bold text-emerald-800 whitespace-nowrap tabular-nums">{item.sharePercent}</span>
                                </div>
                              </td>
                              <td className="p-3 text-zinc-700 leading-relaxed">{item.behaviourNote}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border border-zinc-200 border-l-4 border-l-emerald-600 rounded-xl p-4 bg-white">
                    <span className="text-xs uppercase tracking-wide font-bold text-emerald-800 block">Fastest-Selling Configuration</span>
                    <p className="text-sm font-medium text-zinc-800 mt-2 leading-relaxed">{report.demandAnalysis.fastestSellingConfiguration}</p>
                  </div>
                  <div className="border border-zinc-200 border-l-4 border-l-rose-600 rounded-xl p-4 bg-white">
                    <span className="text-xs uppercase tracking-wide font-bold text-rose-800 block">Slowest-Selling Configuration</span>
                    <p className="text-sm font-medium text-zinc-800 mt-2 leading-relaxed">{report.demandAnalysis.slowestSellingConfiguration}</p>
                  </div>
                  <div className="border border-zinc-200 border-l-4 border-l-zinc-500 rounded-xl p-4 bg-white">
                    <span className="text-xs uppercase tracking-wide font-bold text-zinc-700 block">Budget Preference</span>
                    <p className="text-sm font-medium text-zinc-800 mt-2 leading-relaxed">{report.demandAnalysis.budgetPreference}</p>
                  </div>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 14. RENTAL INVESTMENT */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">14</span>
                  RENTAL &amp; INVESTMENT YIELDS
                </h3>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                        <th className="p-3">Home Configuration</th>
                        <th className="p-3">Average Monthly Rent</th>
                        <th className="p-3">Average Base Price</th>
                        <th className="p-3">Gross Rental Yield</th>
                        <th className="p-3">Vacancy Margin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/60 text-sm font-mono">
                      {report.rentalInvestment.rentalYields.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/30">
                          <td className="p-3 font-sans font-bold text-zinc-800">{item.configuration}</td>
                          <td className="p-3 font-semibold text-zinc-700">{item.averageRent}</td>
                          <td className="p-3 text-emerald-800 font-bold">{item.averagePrice}</td>
                          <td className="p-3 font-extrabold text-emerald-800">{item.grossYield}</td>
                          <td className="p-3 font-sans font-semibold text-zinc-500">{item.vacancyRate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {report.rentalInvestment.capitalAppreciation && (
                  <p className="text-sm text-zinc-700 leading-relaxed">
                    <span className="font-bold text-zinc-900">Capital appreciation: </span>
                    {report.rentalInvestment.capitalAppreciation}
                  </p>
                )}

                {report.rentalInvestment.resaleRateEvidence && report.rentalInvestment.resaleRateEvidence.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-extrabold text-zinc-900">Resale Rate Evidence — Source-Ranked</h4>
                    <p className="text-xs text-zinc-500">
                      Sources in priority order (1 = most reliable). Prices above use the highest-ranked source that has a figure.
                    </p>
                    <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white shadow-sm">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3 w-10">#</th>
                            <th className="p-3">Source</th>
                            <th className="p-3">Data Type</th>
                            <th className="p-3">Reliability</th>
                            <th className="p-3">Rate Found</th>
                            <th className="p-3">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-200/60">
                          {report.rentalInvestment.resaleRateEvidence.map((item, idx) => {
                            const notFound = /not available/i.test(item.rateFound);
                            return (
                              <tr key={idx} className="hover:bg-zinc-50/30 align-top">
                                <td className="p-3 text-zinc-500 font-semibold">{item.rank}</td>
                                <td className="p-3 font-bold text-zinc-800">{item.source}</td>
                                <td className="p-3 text-zinc-700">{item.dataType}</td>
                                <td className="p-3 text-zinc-700 whitespace-nowrap">{item.reliability}</td>
                                <td className="p-2">
                                  <input
                                    type="text"
                                    value={item.rateFound}
                                    onChange={(e) => updateSectionArrayItem("rentalInvestment", "resaleRateEvidence", idx, "rateFound", e.target.value)}
                                    className={`w-full p-1 bg-zinc-50 rounded ${notFound ? "text-zinc-400 italic" : "text-emerald-800 font-bold"}`}
                                  />
                                </td>
                                <td className="p-2">
                                  <input
                                    type="text"
                                    value={item.notes}
                                    onChange={(e) => updateSectionArrayItem("rentalInvestment", "resaleRateEvidence", idx, "notes", e.target.value)}
                                    className="w-full p-1 bg-zinc-50 rounded text-zinc-600"
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 15. FUTURE PIPELINE (Custom launch timeline vs. spreadsheet) */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">15</span>
                  FUTURE PIPELINE ANALYSIS
                </h3>
                {/* Companies setting up in the area: Sr. No. | Company Name | Type of Industry */}
                <div className="space-y-3">
                  <h4 className="text-sm font-extrabold text-zinc-900">Upcoming Companies in the Area</h4>
                  <div className="border border-zinc-200 rounded-lg overflow-x-auto">
                    <table className="w-full text-sm text-left border-collapse">
                      <thead>
                        <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                          <th className="p-3 w-20">Sr. No.</th>
                          <th className="p-3">Company Name</th>
                          <th className="p-3">Type of Industry</th>
                          <th className="p-3 w-12"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {(report.futurePipeline.upcomingCompanies || []).length === 0 && (
                          <tr>
                            <td colSpan={4} className="p-3 text-zinc-500 italic">No companies listed for this report yet. Use "Add Company" to add one.</td>
                          </tr>
                        )}
                        {(report.futurePipeline.upcomingCompanies || []).map((item, idx) => (
                          <tr key={idx} className="border-b border-zinc-100">
                            <td className="p-3 text-zinc-600 font-semibold">{idx + 1}</td>
                            <td className="p-2"><input type="text" value={item.companyName} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingCompanies", idx, "companyName", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                            <td className="p-2"><input type="text" value={item.industryType} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingCompanies", idx, "industryType", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                            <td className="p-2 text-center"><button onClick={() => removeSectionArrayItem("futurePipeline", "upcomingCompanies", idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded" title="Delete row"><Trash2 size={14} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <button onClick={() => addSectionArrayItem("futurePipeline", "upcomingCompanies", { companyName: "Company Name", industryType: "Manufacturing of ..." })} className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"><Plus size={12} /> Add Company</button>
                </div>

                <div className="space-y-3">
                    <h4 className="text-sm font-extrabold text-zinc-900">Upcoming Projects</h4>
                    <div className="border border-zinc-200 rounded-lg overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Project</th>
                            <th className="p-3">Developer</th>
                            <th className="p-3">Launch Timeline</th>
                            <th className="p-3">Pricing Range</th>
                            <th className="p-3">Inventory Size</th>
                            <th className="p-3">Target Segment</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.futurePipeline.upcomingProjects.map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2"><input type="text" value={item.project} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingProjects", idx, "project", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                              <td className="p-2"><input type="text" value={item.developer} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingProjects", idx, "developer", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.launchTimeline} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingProjects", idx, "launchTimeline", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-mono" /></td>
                              <td className="p-2"><input type="text" value={item.expectedPricing} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingProjects", idx, "expectedPricing", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.expectedInventory} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingProjects", idx, "expectedInventory", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.targetSegment} onChange={(e) => updateSectionArrayItem("futurePipeline", "upcomingProjects", idx, "targetSegment", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2 text-center"><button onClick={() => removeSectionArrayItem("futurePipeline", "upcomingProjects", idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded"><Trash2 size={14} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button onClick={() => addSectionArrayItem("futurePipeline", "upcomingProjects", { project: "New Pipeline Project", developer: "Developer", launchTimeline: "Q4 2026", expectedPricing: "₹14,000/sqft", expectedInventory: "200", targetSegment: "Premium" })} className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"><Plus size={12} /> Add Pipeline Row</button>
                  </div>

                {(report.futurePipeline.impactAssessment || []).length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-sm font-extrabold text-zinc-900">Pipeline Impact Assessment</h4>
                    <div className="border border-zinc-200 rounded-lg overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3 w-56">Factor</th>
                            <th className="p-3">Expected Impact</th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.futurePipeline.impactAssessment.map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100 align-top">
                              <td className="p-3 font-bold text-zinc-800">{item.factor}</td>
                              <td className="p-2"><input type="text" value={item.impact} onChange={(e) => updateSectionArrayItem("futurePipeline", "impactAssessment", idx, "impact", e.target.value)} className="w-full p-1 bg-zinc-50 rounded text-zinc-700" /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                  <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                    Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                    against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                    disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                    not verified listings, and should be independently confirmed before use in client-facing decisions.
                  </p>
              </div>

              {/* 16. SWOT ANALYSIS */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">16</span>
                  COMPETITIVE SWOT ANALYSIS
                </h3>
                {report.swotAnalysis.map((item, idx) => (
                  <div key={idx} className="border border-zinc-200 rounded-xl p-4 bg-zinc-50/20 space-y-3">
                    <span className="text-xs font-extrabold text-zinc-950 uppercase tracking-tight block">SWOT Quadrant: {item.entity}</span>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-white p-3 border border-zinc-200 rounded-lg"><span className="text-[10px] font-bold text-emerald-700 block uppercase mb-1">🟢 Key Strengths</span><ul className="space-y-1 text-sm text-zinc-600">{item.strengths.map((s, sIdx) => <li key={sIdx}>• {s}</li>)}</ul></div>
                      <div className="bg-white p-3 border border-zinc-200 rounded-lg"><span className="text-[10px] font-bold text-rose-700 block uppercase mb-1">🔴 Key Weaknesses</span><ul className="space-y-1 text-sm text-zinc-600">{item.weaknesses.map((w, wIdx) => <li key={wIdx}>• {w}</li>)}</ul></div>
                    </div>
                  </div>
                ))}

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 17. SALES BATTLE CARDS */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">17</span>
                  SALES BATTLE CARDS
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {report.salesBattleCards.map((card, idx) => (
                    <div key={idx} className="bg-white border border-zinc-200 rounded-xl p-5 shadow-sm space-y-4">
                      <div className="flex justify-between items-center border-b border-zinc-100 pb-2">
                        <h4 className="font-extrabold text-zinc-950 text-sm">{card.competitor}</h4>
                        <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded font-extrabold">Win Odds: {card.winProbability}</span>
                      </div>
                      <div className="space-y-2 text-sm leading-relaxed">
                        <p className="text-zinc-500 font-semibold italic">"{card.summary}"</p>
                        <div className="border-t border-zinc-100 pt-2"><span className="text-[10px] font-bold text-emerald-800 block uppercase">Win Objections counter-punches</span>
                          {card.likelyObjections.map((o, oIdx) => (
                            <div key={oIdx} className="mt-1.5 p-1.5 bg-zinc-50 rounded border border-zinc-150"><p className="font-bold text-zinc-800">Q: "{o.objection}"</p><p className="text-emerald-800 font-semibold mt-0.5">A: {o.counter}</p></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 18. POSITIONING STRATEGY (Custom recommendation grid vs. spreadsheet) */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">18</span>
                  RECOMMENDED POSITIONING STRATEGY
                </h3>
                <div className="space-y-4">
                    <div className="border border-zinc-200 rounded-lg overflow-hidden">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                            <th className="p-3">Lever</th>
                            <th className="p-3">Strategic Recommendation</th>
                            <th className="p-3">Data Justification</th>
                            <th className="p-3 w-12"></th>
                          </tr>
                        </thead>
                        <tbody>
                          {report.positioningStrategy.map((item, idx) => (
                            <tr key={idx} className="border-b border-zinc-100">
                              <td className="p-2"><input type="text" value={item.lever} onChange={(e) => updateSectionArrayItem("positioningStrategy", null, idx, "lever", e.target.value)} className="w-full p-1 bg-zinc-50 rounded font-bold" /></td>
                              <td className="p-2"><input type="text" value={item.recommendation} onChange={(e) => updateSectionArrayItem("positioningStrategy", null, idx, "recommendation", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2"><input type="text" value={item.justification} onChange={(e) => updateSectionArrayItem("positioningStrategy", null, idx, "justification", e.target.value)} className="w-full p-1 bg-zinc-50 rounded" /></td>
                              <td className="p-2 text-center"><button onClick={() => removeSectionArrayItem("positioningStrategy", null, idx)} className="text-rose-600 hover:bg-rose-50 p-1 rounded"><Trash2 size={14} /></button></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <button onClick={() => addSectionArrayItem("positioningStrategy", null, { lever: "Pricing Strategy", recommendation: "Optimize", justification: "Tied to competitor." })} className="text-xs text-emerald-800 font-bold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200 flex items-center gap-1"><Plus size={12} /> Add Lever Row</button>
                  </div>

                  <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                    Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                    against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                    disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                    not verified listings, and should be independently confirmed before use in client-facing decisions.
                  </p>
              </div>

              {/* 19. EXECUTIVE DASHBOARD */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">19</span>
                  EXECUTIVE MATRICES &amp; RATINGS
                </h3>
                <div className="overflow-x-auto border border-zinc-200 rounded-xl bg-white shadow-sm">
                  <table className="w-full text-sm text-left border-collapse">
                    <thead>
                      <tr className="bg-zinc-100 font-bold border-b border-zinc-200">
                        <th className="p-3">Project</th>
                        <th className="p-3">Pricing</th>
                        <th className="p-3">Velocity</th>
                        <th className="p-3">Inventory</th>
                        <th className="p-3">Brand Rating</th>
                        <th className="p-3">Value Rating</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200/60 text-sm">
                      {report.executiveDashboard.map((item, idx) => (
                        <tr key={idx} className="hover:bg-zinc-50/30">
                          <td className="p-3 font-bold text-zinc-800">{item.project}</td>
                          <td className="p-3">{renderFormattedTableCell(item.priceRating, "rating")}</td>
                          <td className="p-3">{renderFormattedTableCell(item.salesVelocityRating, "rating")}</td>
                          <td className="p-3">{renderFormattedTableCell(item.inventoryRating, "rating")}</td>
                          <td className="p-3">{renderFormattedTableCell(item.brandRating, "rating")}</td>
                          <td className="p-3">{renderFormattedTableCell(item.valueForMoneyRating, "rating")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <p className="text-xs md:text-sm text-zinc-700 font-medium italic border-l-4 border-zinc-400 bg-zinc-50 p-4 rounded-r-xl mt-6 leading-relaxed block shadow-xs">
                  Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced
                  against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder
                  disclosures, and RERA filings where available. Values marked "Est." are modeled estimates,
                  not verified listings, and should be independently confirmed before use in client-facing decisions.
                </p>
              </div>

              {/* 20. MANAGEMENT RECOMMENDATIONS */}
              <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-sm space-y-6">
                <h3 className="text-md font-extrabold text-zinc-950 flex items-center gap-2 border-b border-zinc-100 pb-3">
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">20</span>
                  MANAGEMENT ACTION PLAN
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {report.managementRecommendations.map((item, idx) => (
                    <div key={idx} className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 flex flex-col justify-between">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center border-b border-zinc-200 pb-1.5">
                          <span className="text-sm font-extrabold text-zinc-800">{item.area}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded font-bold uppercase tracking-wider ${item.priority === "High" ? "bg-rose-100 text-rose-800 border border-rose-200" : item.priority === "Medium" ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-blue-100 text-blue-800 border border-blue-200"}`}>{item.priority} Priority</span>
                        </div>
                        <p className="text-base font-extrabold text-zinc-950 leading-relaxed">{item.recommendation}</p>
                      </div>
                      <p className="text-[11px] text-zinc-500 leading-normal font-semibold border-t border-zinc-200 pt-2 mt-2"><b>Reasoning:</b> {item.reasoning}</p>
                    </div>
                  ))}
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
