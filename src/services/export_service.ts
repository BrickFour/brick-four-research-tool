import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fileSaver from "file-saver";
const saveAs = (fileSaver as any).saveAs || fileSaver;
import { MarketResearchReport, CompetitorResearchReport } from "../types";
import { getTopCitations } from "./citations";
import { NOTO_SANS_BASE64 } from "../assets/fonts/noto_sans_base64";
import { SYNC_AI_LOGO_BASE64 } from "../assets/images/logo_base64";

let cachedLogoBase64 = "";

async function getLogoDataUri(): Promise<string> {
  let base64 = "";
  if (typeof window === "undefined") {
    try {
      const fs = await import("fs");
      const path = await import("path");
      const jpegPath = path.resolve(process.cwd(), "src/image/logo.jpeg");
      const pngPath = path.resolve(process.cwd(), "public/logo.png");
      if (fs.existsSync(jpegPath)) {
        base64 = "data:image/jpeg;base64," + fs.readFileSync(jpegPath).toString("base64");
      } else if (fs.existsSync(pngPath)) {
        base64 = "data:image/png;base64," + fs.readFileSync(pngPath).toString("base64");
      }
    } catch (e) {
      console.error("[getLogoDataUri Server error]:", e);
    }
  } else {
    try {
      const res = await fetch("/logo.png");
      if (res.ok) {
        const blob = await res.blob();
        base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }
    } catch (e) {
      console.error("[getLogoDataUri Client error]:", e);
    }
  }

  // Fallback to imported base64 if reading/fetching was not successful or returned empty
  if (!base64 || base64.length < 100) {
    if (SYNC_AI_LOGO_BASE64) {
      base64 = SYNC_AI_LOGO_BASE64;
      if (!base64.startsWith("data:image/")) {
        base64 = "data:image/jpeg;base64," + base64;
      }
    }
  }
  return base64;
}

export async function ensureLogoLoaded() {
  if (cachedLogoBase64) return;
  cachedLogoBase64 = await getLogoDataUri();
}

// --- Text Formatting Helpers ---
function formatVal(val: any): string {
  if (val === undefined || val === null) return "";
  return String(val);
}

// --- PDF Wrapper Utilities ---
function drawWrappedText(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight = 5
): number {
  const lines = doc.splitTextToSize(text, maxWidth);
  doc.text(lines, x, y);
  return y + lines.length * lineHeight;
}

function drawTextWithWrapping(
  doc: jsPDF,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  fontName = "Helvetica",
  fontStyle = "normal",
  fontSize = 10,
  color = "#374151"
): number {
  const hasNoto = !!doc.getFontList()["NotoSans"];
  const actualFont = (fontName === "Helvetica" || fontName === "NotoSans") && hasNoto ? "NotoSans" : fontName;
  
  doc.setFont(actualFont, fontStyle);
  doc.setFontSize(fontSize);
  doc.setTextColor(color);

  const lines = doc.splitTextToSize(text, maxWidth);
  let currentY = y;

  if (currentY + lines.length * lineHeight > 275) {
    doc.addPage();
    currentY = 20;
  }

  return drawWrappedText(doc, text, x, currentY, maxWidth, lineHeight);
}

function drawBulletList(
  doc: jsPDF,
  bullets: string[],
  x: number,
  startY: number,
  maxWidth: number,
  lineHeight = 5,
  accentColor = "#065F46"
): number {
  let currentY = startY;
  const hasNoto = !!doc.getFontList()["NotoSans"];
  const bulletFont = hasNoto ? "NotoSans" : "Helvetica";

  for (const bullet of bullets) {
    if (currentY > 265) {
      doc.addPage();
      currentY = 20;
    }
    doc.setFont(bulletFont, "bold");
    doc.setTextColor(accentColor);
    doc.text("•", x, currentY);

    doc.setFont(bulletFont, "normal");
    doc.setTextColor("#374151");
    const lines = doc.splitTextToSize(bullet, maxWidth - 5);
    for (const line of lines) {
      if (currentY > 275) {
        doc.addPage();
        currentY = 20;
      }
      doc.text(line, x + 4, currentY);
      currentY += lineHeight;
    }
    currentY += 2;
  }
  return currentY;
}

function drawSectionMethodologyFooter(doc: jsPDF, y: number): number {
  const text = 'Sources & Methodology: Figures are compiled using AI-based market estimation, cross-referenced against typical public listing portals (e.g., 99acres, MagicBricks, Housing.com), builder disclosures, and RERA filings where available. Values marked "Est." are modeled estimates, not verified listings, and should be independently confirmed before use in client-facing decisions.';
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const wrapWidth = pageWidth - (margin * 2);

  let targetY = y + 6;
  if (targetY > (pageHeight - 25)) {
    doc.addPage();
    targetY = 20;
  }
  
  doc.setFont("Helvetica", "italic");
  doc.setFontSize(9.5);
  doc.setTextColor(64, 64, 64); // Dark gray for high contrast and readability
  
  const lines = doc.splitTextToSize(text, wrapWidth);
  doc.text(lines, margin, targetY);
  return targetY + (lines.length * 5.5);
}

// Draw custom PDF vector logo for Brickfour
function drawSyncAiLogo(doc: jsPDF, x: number, y: number, scale: number = 1) {
  const sX = (val: number) => x + val * scale;
  const sY = (val: number) => y + val * scale;

  // Nodes forming the stylized 'S' shape
  const nodes = [
    { x: 17, y: 3,  color: "#0D9488", size: 1.5 }, // A (teal)
    { x: 11, y: 1.5,color: "#0A3A60", size: 1.3 }, // B (navy)
    { x: 3,  y: 5,  color: "#0A3A60", size: 1.5 }, // C (navy)
    { x: 8,  y: 9,  color: "#0D9488", size: 1.3 }, // D (teal)
    { x: 16, y: 12, color: "#0D9488", size: 1.8 }, // E (teal, larger node)
    { x: 13, y: 18, color: "#0D9488", size: 1.3 }, // F (teal)
    { x: 4,  y: 15, color: "#0A3A60", size: 1.8 }, // G (navy, larger node)
    { x: 1.5,y: 22, color: "#0D9488", size: 1.3 }, // H (teal)
    { x: 7,  y: 24, color: "#0D9488", size: 1.5 }, // I (teal)
    { x: 15, y: 21, color: "#0D9488", size: 1.8 }  // J (teal, larger node)
  ];

  // Connection lines
  doc.setLineWidth(0.4 * scale);
  doc.setDrawColor("#0A3A60");

  const connections = [
    [1, 0], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]
  ];

  connections.forEach(([fromIdx, toIdx]) => {
    const from = nodes[fromIdx];
    const to = nodes[toIdx];
    doc.line(sX(from.x), sY(from.y), sX(to.x), sY(to.y));
  });

  // Nodes
  nodes.forEach(node => {
    doc.setFillColor(node.color);
    doc.circle(sX(node.x), sY(node.y), node.size * scale, "F");
  });

  // "Brickfour" Text
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(24 * scale);
  doc.setTextColor("#0A3A60");
  doc.text("Brickfour", sX(22), sY(15));

  // Subtitle: "Research"
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(9.5 * scale);
  doc.setTextColor("#1F2937");
  doc.text("Research", sX(22.5), sY(21.5));
}

// Draw custom PDF cover page
function drawCoverPage(doc: jsPDF, title: string, companyName: string, targetArea: string, industry: string, date: string, websiteUrl: string, accentColor: string) {
  // Use the pre-loaded high-quality PNG base64 logo directly
  let logoData = SYNC_AI_LOGO_BASE64;
  if (logoData && !logoData.startsWith("data:image/png;base64,")) {
    logoData = "data:image/png;base64," + logoData;
  }

  const LOGO_WIDTH_MM = 65;
  const LOGO_HEIGHT_MM = 28.15;

  // Render the logo pixel-faithfully starting at (20, 15)
  try {
    doc.addImage(logoData, "PNG", 20, 15, LOGO_WIDTH_MM, LOGO_HEIGHT_MM);
  } catch (err) {
    console.error("[Logo embed failed]:", err);
  }

  // Write name of "Brickfour" below the logo
  const nameY = 15 + LOGO_HEIGHT_MM + 5; // ≈ 48.15mm
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor("#0A3A60");
  doc.text("Brickfour", 20, nameY);

  // 3. Fix spacing so nothing overlaps or crowds the logo
  const dividerLineY = nameY + 6; // ≈ 57.2mm

  // Decorative divider line in accent color below logo
  doc.setDrawColor(accentColor);
  doc.setLineWidth(1.2);
  doc.line(20, dividerLineY, 190, dividerLineY);

  // Shift title text block and metadata down appropriately so they don't overlap and have balanced space
  // Divider is at 57.2mm. We start title at y = 75.2mm (providing 18mm clear space/padding, well over 10mm).
  const titleY = dividerLineY + 18; // 75.2mm
  const subtitleY = titleY + 10; // 85.2mm
  const metadataDividerY = subtitleY + 8; // 93.2mm

  // Title text block
  doc.setTextColor("#1F2937"); // Slate-800
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(26);
  doc.text(title, 20, titleY);
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("INTELLIGENCE & RESEARCH REPORT", 20, subtitleY);

  // Line Separator below title
  doc.setDrawColor("#E5E7EB"); // Light gray divider
  doc.setLineWidth(0.8);
  doc.line(20, metadataDividerY, 190, metadataDividerY);

  // Metadata block (shifted down to y=107.2 onwards)
  const metadataStartY = metadataDividerY + 14; // ≈ 107.2mm
  doc.setTextColor("#4B5563"); // Slate-600
  doc.setFontSize(12);

  doc.setFont("Helvetica", "bold");
  doc.text("Project / Entity:", 20, metadataStartY);
  doc.setFont("Helvetica", "normal");
  doc.text(companyName?.trim() ? companyName : "General Project", 60, metadataStartY);

  doc.setFont("Helvetica", "bold");
  doc.text("Target Area:", 20, metadataStartY + 10);
  doc.setFont("Helvetica", "normal");
  doc.text(targetArea || "N/A", 60, metadataStartY + 10);

  doc.setFont("Helvetica", "bold");
  doc.text("Industry:", 20, metadataStartY + 20);
  doc.setFont("Helvetica", "normal");
  doc.text(industry || "Real Estate", 60, metadataStartY + 20);

  doc.setFont("Helvetica", "bold");
  doc.text("Analysis Date:", 20, metadataStartY + 30);
  doc.setFont("Helvetica", "normal");
  doc.text(date || "N/A", 60, metadataStartY + 30);

  if (websiteUrl) {
    doc.setFont("Helvetica", "bold");
    doc.text("Source Link:", 20, metadataStartY + 40);
    doc.setFont("Helvetica", "normal");
    doc.text(websiteUrl, 60, metadataStartY + 40);
  }
}

// Add headers/footers to all pages except cover page
function addHeadersAndFooters(doc: jsPDF, accentColor: string) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    if (i === 1) continue; // Suppress on cover page
    doc.setPage(i);

    const pageSize = doc.internal.pageSize;
    const pageWidth = pageSize.width ? pageSize.width : pageSize.getWidth();
    const pageHeight = pageSize.height ? pageSize.height : pageSize.getHeight();

    // Draw single footer line
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("Powered by Brickfour", 15, pageHeight - 10);
  }
}

// Create custom tables using jsPDF-autotable
function runAutoTable(doc: jsPDF, headers: string[], rows: any[][], startY: number, accentColor: string, hasNotoSans: boolean) {
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: startY,
    theme: "striped",
    headStyles: {
      fillColor: accentColor,
      textColor: "#FFFFFF",
      fontStyle: "bold",
      lineWidth: 0.1,
      lineColor: "#E5E7EB",
      fontSize: 9,
    },
    bodyStyles: {
      lineWidth: 0.1,
      lineColor: "#E5E7EB",
      textColor: "#1F2937",
      fontSize: 8.5,
    },
    alternateRowStyles: {
      fillColor: "#F9FAFB",
    },
    styles: {
      font: hasNotoSans ? "NotoSans" : "Helvetica",
      overflow: "linebreak",
    },
    margin: { left: 15, right: 15 },
    didParseCell: function (data: any) {
      if (data.section === 'body' && data.column.index > 0) {
        const val = data.cell.text.join(' ').trim().toLowerCase();
        if (val === 'strong') {
          data.cell.styles.fillColor = '#059669'; // green
          data.cell.styles.textColor = '#FFFFFF';
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'moderate') {
          data.cell.styles.fillColor = '#D97706'; // amber
          data.cell.styles.textColor = '#FFFFFF';
          data.cell.styles.fontStyle = 'bold';
        } else if (val === 'weak') {
          data.cell.styles.fillColor = '#DC2626'; // red
          data.cell.styles.textColor = '#FFFFFF';
          data.cell.styles.fontStyle = 'bold';
        }
      }
    }
  });
}

// ==========================================
// --- MARKET RESEARCH REPORT GENERATORS ---
// ==========================================

export function buildMarketResearchPdfDoc(report: MarketResearchReport): jsPDF {
  const doc = new jsPDF("p", "mm", "a4");
  doc.addFileToVFS("NotoSans-Regular.ttf", NOTO_SANS_BASE64);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "bold");
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "italic");
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "bolditalic");
  const hasNotoSans = true;
  const accentColor = "#065F46"; // Emerald

  // Title Page
  drawCoverPage(
    doc,
    "MARKET RESEARCH",
    report.companyName,
    report.targetArea,
    report.industry,
    report.date,
    report.websiteUrl,
    accentColor
  );

  let currentY = 25;

  // 1. Micro-Market Snapshot
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("1. Micro-Market Snapshot", 15, currentY);
  currentY += 10;

  if (report.microMarketSnapshot.marketPositioning) {
    currentY = drawTextWithWrapping(
      doc,
      "Positioning: " + report.microMarketSnapshot.marketPositioning,
      15,
      currentY,
      180,
      5,
      "Helvetica",
      "italic",
      10,
      "#1F2937"
    );
    currentY += 6;
  }

  const snapshotRows = (report.microMarketSnapshot.metrics || []).map(m => [formatVal(m.metric), formatVal(m.estimate)]);
  runAutoTable(doc, ["Metric / Indicator", "Estimate / Value"], snapshotRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.microMarketSnapshot.keyObservations && report.microMarketSnapshot.keyObservations.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Key Observations:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.microMarketSnapshot.keyObservations, 15, currentY, 180, 5, accentColor);
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 2. Project-Level Intelligence
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("2. Project-Level Intelligence", 15, currentY);
  currentY += 10;

  const intelHeaders = ["Project", "Developer", "Stage", "Possession", "Units", "Active Inv", "2 BHK", "3 BHK", "Avg Price/Sqft"];
  const intelRows = (report.projectIntelligence.projects || []).map(p => [
    formatVal(p.project),
    formatVal(p.developer),
    formatVal(p.stage),
    formatVal(p.possession),
    formatVal(p.units),
    formatVal(p.activeInventory),
    formatVal(p.bhk2),
    formatVal(p.bhk3),
    formatVal(p.sqftPrice),
  ]);
  runAutoTable(doc, intelHeaders, intelRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Aggregated Micro-Market Supply:", 15, currentY);
  currentY += 6;

  const aggRows = (report.projectIntelligence.aggregatedSupply || []).map(a => [formatVal(a.metric), formatVal(a.value)]);
  runAutoTable(doc, ["Metric / Segment", "Value / Aggregate"], aggRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 3. Project Locations Map (NEW)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("3. Project Locations Map", 15, currentY);
  currentY += 10;

  if (report.mapSnapshotBase64) {
    try {
      doc.addImage(report.mapSnapshotBase64, "PNG", 15, currentY, 180, 112.5);
      currentY += 112.5 + 8;
    } catch (e) {
      console.error("Failed to add map snapshot image to PDF:", e);
      currentY = drawTextWithWrapping(doc, "[Map Snapshot Image Unavailable]", 15, currentY, 180, 5, "Helvetica", "italic", 10, "#9CA3AF");
      currentY += 10;
    }
  } else {
    currentY = drawTextWithWrapping(doc, "Geocoded coordinates map of analysed project locations within the micro-market. Active developments and key benchmark properties are pinned.", 15, currentY, 180, 5, "Helvetica", "italic", 10, "#4B5563");
    currentY += 10;
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 4. Pricing Benchmarking (was 3)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("4. Pricing Benchmarking", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Price Spectrum by Category:", 15, currentY);
  currentY += 6;

  const spectrumRows = (report.pricingBenchmarking.priceSpectrum || []).map(p => [formatVal(p.category), formatVal(p.sqftPrice)]);
  runAutoTable(doc, ["Category", "Price / Sqft"], spectrumRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Segment Classification:", 15, currentY);
  currentY += 6;

  const classificationRows = (report.pricingBenchmarking.segmentClassification || []).map(s => [formatVal(s.segment), formatVal(s.priceBand), formatVal(s.typicalProduct)]);
  runAutoTable(doc, ["Segment", "Price Band", "Typical Product"], classificationRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Price Gap Analysis Between Segments:", 15, currentY);
  currentY += 6;

  const gapRows = (report.pricingBenchmarking.priceGapAnalysis || []).map(g => [formatVal(g.transition), formatVal(g.gapPercent)]);
  runAutoTable(doc, ["Transition / Segment Gap", "Premium / Gap %"], gapRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 5. Demand vs Supply (was 4)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("5. Demand vs Supply", 15, currentY);
  currentY += 10;

  if (report.demandSupplyAnalysis.supplyDistribution && report.demandSupplyAnalysis.supplyDistribution.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Supply Distribution:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.demandSupplyAnalysis.supplyDistribution, 15, currentY, 180, 5, accentColor);
    currentY += 5;
  }

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Demand Indicators & Interest Levels:", 15, currentY);
  currentY += 6;

  const demandRows = (report.demandSupplyAnalysis.demandIndicators || []).map(d => [formatVal(d.metric), formatVal(d.insight)]);
  runAutoTable(doc, ["Demand Indicator", "Insight / Observation"], demandRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.demandSupplyAnalysis.keyInsights && report.demandSupplyAnalysis.keyInsights.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Key Demand-Supply Insights:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.demandSupplyAnalysis.keyInsights, 15, currentY, 180, 5, accentColor);
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 6. Rental & Yield (was 5)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("6. Rental & Yield", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Monthly Market Rent Estimates:", 15, currentY);
  currentY += 6;

  const rentRows = (report.rentalYieldAnalysis.monthlyRent || []).map(r => [formatVal(r.configuration), formatVal(r.rent)]);
  runAutoTable(doc, ["Configuration", "Average Rent"], rentRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Yield Calculations:", 15, currentY);
  currentY += 6;

  const yieldRows = (report.rentalYieldAnalysis.yieldCalculation || []).map(y => [formatVal(y.config), formatVal(y.avgPrice), formatVal(y.annualRent), formatVal(y.yield)]);
  runAutoTable(doc, ["Configuration", "Average Price", "Annual Rent", "Rental Yield %"], yieldRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.rentalYieldAnalysis.investorInsight && report.rentalYieldAnalysis.investorInsight.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Investor Rental Insights:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.rentalYieldAnalysis.investorInsight, 15, currentY, 180, 5, accentColor);
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 7. Price Trend (was 6)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("7. Price Trend", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Price Movement History:", 15, currentY);
  currentY += 6;

  const trendRows = (report.priceTrendAnalysis.movement || []).map(m => [formatVal(m.period), formatVal(m.sqftPrice)]);
  runAutoTable(doc, ["Period", "Avg Price / Sqft"], trendRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Growth Metrics:", 15, currentY);
  currentY += 6;

  const growthRows = (report.priceTrendAnalysis.growthMetrics || []).map(g => [formatVal(g.metric), formatVal(g.value)]);
  runAutoTable(doc, ["Growth Indicator", "Rate / Metric"], growthRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.priceTrendAnalysis.conclusion) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Price Trend Conclusion:", 15, currentY);
    currentY += 6;
    currentY = drawTextWithWrapping(doc, report.priceTrendAnalysis.conclusion, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 8. New Launch & Pipeline Risk (was 7)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("8. New Launch & Pipeline Risk", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Upcoming Supply Estimate:", 15, currentY);
  currentY += 6;

  const upcomingRows = (report.newLaunchRisk.upcomingSupply || []).map(u => [formatVal(u.category), formatVal(u.estimate)]);
  runAutoTable(doc, ["Category / Typology", "Upcoming Supply Estimate"], upcomingRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.newLaunchRisk.expectedPricing) {
    currentY = drawTextWithWrapping(doc, "Expected Launch Pricing: " + report.newLaunchRisk.expectedPricing, 15, currentY, 180, 5, "Helvetica", "bold", 10, "#1F2937");
    currentY += 6;
  }

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Pipeline Impact Assessment:", 15, currentY);
  currentY += 6;

  const impactRows = (report.newLaunchRisk.impactAssessment || []).map(i => [formatVal(i.factor), formatVal(i.impact)]);
  runAutoTable(doc, ["Risk / Impact Factor", "Impact Level / Evaluation"], impactRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.newLaunchRisk.insight) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Risk Synthesis & Guidance:", 15, currentY);
    currentY += 6;
    currentY = drawTextWithWrapping(doc, report.newLaunchRisk.insight, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 9. Developer Strategy (was 8)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("9. Developer Strategy", 15, currentY);
  currentY += 10;

  if (report.developerStrategy.idealConfigurationMix && report.developerStrategy.idealConfigurationMix.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Ideal Product Configuration Mix:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.developerStrategy.idealConfigurationMix, 15, currentY, 180, 5, accentColor);
    currentY += 5;
  }

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Ideal Ticket Size Strategy:", 15, currentY);
  currentY += 6;

  const ticketRows = (report.developerStrategy.idealTicketSize || []).map(t => [formatVal(t.segment), formatVal(t.ticketSize)]);
  runAutoTable(doc, ["Segment / Configuration", "Target Ticket Size Range"], ticketRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.developerStrategy.pricingStrategy) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Recommended Pricing Strategy:", 15, currentY);
    currentY += 6;
    currentY = drawTextWithWrapping(doc, report.developerStrategy.pricingStrategy, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
    currentY += 6;
  }

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Commercial / Differentiation Strategy:", 15, currentY);
  currentY += 6;

  const diffRows = (report.developerStrategy.differentiationStrategy || []).map(d => [formatVal(d.lever), formatVal(d.recommendation)]);
  runAutoTable(doc, ["Lever / Dimension", "Strategic Recommendation"], diffRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.developerStrategy.avoid && report.developerStrategy.avoid.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Key Typologies to Avoid:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.developerStrategy.avoid, 15, currentY, 180, 5, accentColor);
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // 10. Final Investment Summary (was 9)
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("10. Final Investment Summary", 15, currentY);
  currentY += 12;

  // Ideal Buyer Profile
  if (report.finalInvestmentSummary.idealBuyerProfile && report.finalInvestmentSummary.idealBuyerProfile.length > 0) {
    if (currentY > 240) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Ideal Buyer Profile:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.finalInvestmentSummary.idealBuyerProfile, 15, currentY, 180, 5, accentColor);
    currentY += 4;
  }

  // Market Position
  if (report.finalInvestmentSummary.marketPosition && report.finalInvestmentSummary.marketPosition.length > 0) {
    if (currentY > 240) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Market Position Conclusions:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.finalInvestmentSummary.marketPosition, 15, currentY, 180, 5, accentColor);
    currentY += 4;
  }

  // Key Catalysts
  if (report.finalInvestmentSummary.keyCatalysts && report.finalInvestmentSummary.keyCatalysts.length > 0) {
    if (currentY > 240) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Key Catalysts:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.finalInvestmentSummary.keyCatalysts, 15, currentY, 180, 5, accentColor);
    currentY += 4;
  }

  // Key Risks
  if (report.finalInvestmentSummary.keyRisks && report.finalInvestmentSummary.keyRisks.length > 0) {
    if (currentY > 240) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Key Risks & Mitigants:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.finalInvestmentSummary.keyRisks, 15, currentY, 180, 5, accentColor);
    currentY += 4;
  }

  // Strategic Takeaways
  if (report.finalInvestmentSummary.strategicTakeaways && report.finalInvestmentSummary.strategicTakeaways.length > 0) {
    if (currentY > 240) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Strategic Actionable Takeaways:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.finalInvestmentSummary.strategicTakeaways, 15, currentY, 180, 5, accentColor);
    currentY += 4;
  }

  // Final Verdict Paragraph
  if (report.finalInvestmentSummary.finalVerdict) {
    if (currentY > 230) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Final Recommendation / Verdict:", 15, currentY);
    currentY += 6;
    currentY = drawTextWithWrapping(doc, report.finalInvestmentSummary.finalVerdict, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
  }

  // Add Citations & References
  const topCitations = getTopCitations(report.sources);
  if (topCitations.length > 0) {
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.addPage();
    let y = 20;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text("Citations & References", 15, y);
    y += 12;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    topCitations.forEach((src) => {
      const titleLines: string[] = doc.splitTextToSize(src.title, 170);
      if (y + titleLines.length * 5 > pageHeight - 20) { doc.addPage(); y = 20; }
      doc.setTextColor(100, 116, 139);
      doc.text(`[${src.id}]`, 15, y);
      doc.setTextColor(5, 150, 105);
      titleLines.forEach((line, i) => doc.textWithLink(line, 25, y + i * 5, { url: src.url }));
      y += titleLines.length * 5 + 3;
    });
    currentY = y;
  }

  currentY = drawSectionMethodologyFooter(doc, currentY);

  // Add Headers & Footers dynamically to all pages except cover page
  addHeadersAndFooters(doc, accentColor);

  return doc;
}

export async function exportMarketResearchPdf(report: MarketResearchReport) {
  await ensureLogoLoaded();
  const doc = buildMarketResearchPdfDoc(report);
  const pdfBlob = doc.output("blob");
  saveAs(pdfBlob, `${report.companyName || "Market_Research_Report"}_${report.date || "Report"}.pdf`);
}

export async function buildMarketResearchPdfBuffer(report: MarketResearchReport): Promise<Buffer> {
  await ensureLogoLoaded();
  const doc = buildMarketResearchPdfDoc(report);
  return Buffer.from(doc.output("arraybuffer"));
}

export function buildCompetitorResearchPdfDoc(report: CompetitorResearchReport): jsPDF {
  const doc = new jsPDF("p", "mm", "a4");
  doc.addFileToVFS("NotoSans-Regular.ttf", NOTO_SANS_BASE64);
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "normal");
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "bold");
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "italic");
  doc.addFont("NotoSans-Regular.ttf", "NotoSans", "bolditalic");
  const hasNotoSans = true;
  const accentColor = "#3730A3"; // Indigo

  // Title Page
  drawCoverPage(
    doc,
    "COMPETITOR RESEARCH",
    report.companyName,
    report.targetArea,
    report.industry,
    report.date,
    report.websiteUrl,
    accentColor
  );

  let currentY = 25;

  // 1. Micro-Market Competitive Overview
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("1. Micro-Market Competitive Overview", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Market Composition:", 15, currentY);
  currentY += 6;

  const compositionRows = (report.competitiveOverview.marketComposition || []).map(m => [formatVal(m.category), formatVal(m.count), formatVal(m.sharePercent)]);
  runAutoTable(doc, ["Category", "Units Count", "Share %"], compositionRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Inventory Estimates:", 15, currentY);
  currentY += 6;

  const inventoryRows = (report.competitiveOverview.inventoryEstimates || []).map(i => [formatVal(i.metric), formatVal(i.value)]);
  runAutoTable(doc, ["Metric / Indicator", "Value / Estimate"], inventoryRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.competitiveOverview.competitiveIntensityScore) {
    currentY = drawTextWithWrapping(doc, "Competitive Intensity Score: " + report.competitiveOverview.competitiveIntensityScore, 15, currentY, 180, 5, "Helvetica", "bold", 10, "#1F2937");
    currentY += 6;
  }

  if (report.competitiveOverview.keyObservations && report.competitiveOverview.keyObservations.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Key Observations:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.competitiveOverview.keyObservations, 15, currentY, 180, 5, accentColor);
  }

  // 2. Complete Competitor Database
  doc.addPage("a4", "landscape");
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("2. Complete Competitor Database", 15, currentY);
  currentY += 10;

  const dbHeaders = [
    "Project",
    "Developer",
    "Dist.",
    "Type",
    "Launch",
    "Poss.",
    "Status",
    "RERA",
    "Land",
    "Towers",
    "Units",
    "Sold",
    "Unsold",
    "Progress"
  ];

  const dbRows = (report.competitorDatabase || []).map(item => [
    formatVal(item.project),
    formatVal(item.developer),
    formatVal(item.distance),
    formatVal(item.projectType),
    formatVal(item.launchYear),
    formatVal(item.possession),
    formatVal(item.status),
    formatVal(item.reraStatus),
    formatVal(item.landParcel),
    formatVal(item.towersFloors),
    formatVal(item.totalUnits),
    formatVal(item.unitsSold),
    formatVal(item.unsoldInventory),
    formatVal(item.constructionProgress),
  ]);

  autoTable(doc, {
    head: [dbHeaders],
    body: dbRows,
    startY: currentY,
    theme: "striped",
    headStyles: {
      fillColor: accentColor,
      textColor: "#FFFFFF",
      fontStyle: "bold",
      fontSize: 7.5,
    },
    bodyStyles: {
      fontSize: 7,
      lineWidth: 0.1,
      lineColor: "#E5E7EB",
      textColor: "#1F2937",
    },
    alternateRowStyles: {
      fillColor: "#F9FAFB",
    },
    styles: {
      font: hasNotoSans ? "NotoSans" : "Helvetica",
      overflow: "linebreak",
    },
    margin: { left: 10, right: 10 },
    columnStyles: {
      0: { cellWidth: 25 }, // Project name
      1: { cellWidth: 25 }, // Developer
      2: { cellWidth: 12 }, // Distance
      3: { cellWidth: 16 }, // Type
      4: { cellWidth: 14 }, // Launch
      5: { cellWidth: 16 }, // Possession
      6: { cellWidth: 16 }, // Status
      7: { cellWidth: 14 }, // RERA
      8: { cellWidth: 14 }, // Land
      9: { cellWidth: 18 }, // Towers
      10: { cellWidth: 16 }, // Total Units
      11: { cellWidth: 14 }, // Sold
      12: { cellWidth: 16 }, // Unsold
      13: { cellWidth: 30 }, // Progress
    },
  });

  // 3. Competitor Locations Map
  doc.addPage("a4", "portrait");
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("3. Competitor Locations Map", 15, currentY);
  currentY += 10;
  if (report.mapSnapshotBase64) {
    try {
      doc.addImage(report.mapSnapshotBase64, "PNG", 15, currentY, 180, 112.5);
      currentY += 112.5 + 8;
    } catch (e) {
      console.error("Failed to add map snapshot image to PDF:", e);
      currentY = drawTextWithWrapping(doc, "[Map Snapshot Image Unavailable]", 15, currentY, 180, 5, "Helvetica", "italic", 10, "#9CA3AF");
      currentY += 10;
    }
  } else {
    currentY = drawTextWithWrapping(doc, "Geocoded map of competitor project locations within the micro-market.", 15, currentY, 180, 5, "Helvetica", "italic", 10, "#4B5563");
    currentY += 10;
  }

  // 4. Product Configuration Analysis
  doc.addPage("a4", "portrait");
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("4. Product Configuration Analysis", 15, currentY);
  currentY += 10;

  const configHeaders = ["Project", "Config", "Carpet Area", "Built-up Area", "Ticket Size", "Rate / Carpet Sqft", "Efficiency %"];
  const configRows = (report.productConfiguration.configurations || []).map(c => [
    formatVal(c.project),
    formatVal(c.configuration),
    formatVal(c.carpetArea),
    formatVal(c.builtUpArea),
    formatVal(c.ticketSize),
    formatVal(c.ratePerCarpetSqft),
    formatVal(c.floorPlanEfficiency),
  ]);
  runAutoTable(doc, configHeaders, configRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Market Benchmarking Averages:", 15, currentY);
  currentY += 6;

  const avgRows = (report.productConfiguration.marketAverages || []).map(a => [formatVal(a.metric), formatVal(a.value)]);
  runAutoTable(doc, ["Average Metric / Feature", "Market Benchmark Value"], avgRows, currentY, accentColor, hasNotoSans);

  // 5. Detailed Pricing Intelligence
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("5. Detailed Pricing Intelligence", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Price Benchmarks:", 15, currentY);
  currentY += 6;

  const priceBenchRows = (report.pricingIntelligence.priceBenchmark || []).map(p => [formatVal(p.metric), formatVal(p.value)]);
  runAutoTable(doc, ["Pricing Metric / Segment", "Benchmark Value"], priceBenchRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Developer Pricing Strategy Overview:", 15, currentY);
  currentY += 6;

  const strategyRows = (report.pricingIntelligence.developerPricingStrategy || []).map(d => [formatVal(d.project), formatVal(d.strategy), formatVal(d.rationale)]);
  runAutoTable(doc, ["Competitor Project", "Pricing Strategy", "Strategic Rationale"], strategyRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Commercial / Negotiation Levers:", 15, currentY);
  currentY += 6;

  const leverRows = (report.pricingIntelligence.commercialLevers || []).map(c => [formatVal(c.lever), formatVal(c.prevalence), formatVal(c.typicalValue)]);
  runAutoTable(doc, ["Lever Name", "Market Prevalence", "Typical Offered Value"], leverRows, currentY, accentColor, hasNotoSans);

  // 6. Sales Strategy Analysis
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("6. Sales Strategy Analysis", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor("#1F2937");
  doc.text("Mystery Shopping Key Findings:", 15, currentY);
  currentY += 6;

  const mysteryRows = (report.salesStrategyAnalysis.mysteryShopFindings || []).map(m => [
    formatVal(m.project),
    formatVal(m.salesPitch),
    formatVal(m.usp),
    formatVal(m.positioning),
    formatVal(m.urgencyTactics),
  ]);
  runAutoTable(doc, ["Project", "Sales Pitch", "USP", "Positioning", "Urgency Tactics"], mysteryRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.salesStrategyAnalysis.brokerAndChannelHandling && report.salesStrategyAnalysis.brokerAndChannelHandling.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Broker & Channel Partner Handling:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.salesStrategyAnalysis.brokerAndChannelHandling, 15, currentY, 180, 5, accentColor);
    currentY += 5;
  }

  if (report.salesStrategyAnalysis.keyInsights && report.salesStrategyAnalysis.keyInsights.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Key Sales Strategy Insights:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.salesStrategyAnalysis.keyInsights, 15, currentY, 180, 5, accentColor);
  }

  // 7. Customer Decision Analysis
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("7. Customer Decision Analysis", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Top Buying Reasons:", 15, currentY);
  currentY += 6;

  const reasonRows = (report.customerDecisionAnalysis.topBuyingReasons || []).map(r => [formatVal(r.rank), formatVal(r.reason), formatVal(r.weight)]);
  runAutoTable(doc, ["Rank", "Reason", "Weight / Influence"], reasonRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.customerDecisionAnalysis.topObjections && report.customerDecisionAnalysis.topObjections.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Top Objections Raised:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.customerDecisionAnalysis.topObjections, 15, currentY, 180, 5, accentColor);
    currentY += 5;
  }

  if (report.customerDecisionAnalysis.cancellationReasons && report.customerDecisionAnalysis.cancellationReasons.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Common Cancellation Reasons:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.customerDecisionAnalysis.cancellationReasons, 15, currentY, 180, 5, accentColor);
    currentY += 5;
  }

  if (report.customerDecisionAnalysis.commonComplaints && report.customerDecisionAnalysis.commonComplaints.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Common Resident Complaints:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.customerDecisionAnalysis.commonComplaints, 15, currentY, 180, 5, accentColor);
  }

  // 8. Amenity Benchmarking
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("8. Amenity Benchmarking", 15, currentY);
  currentY += 10;

  const amenityRows = (report.amenityBenchmarking.amenityMatrix || []).map(a => [
    formatVal(a.amenity),
    formatVal(a.availabilityAcrossMarket),
    formatVal(a.qualityBenchmark),
    formatVal(a.gapOpportunity),
  ]);
  runAutoTable(doc, ["Amenity Category", "Market Availability", "Quality Benchmark", "Gap Opportunity"], amenityRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Project Amenity Rankings:", 15, currentY);
  currentY += 6;

  const rankRows = (report.amenityBenchmarking.projectRanking || []).map(r => [formatVal(r.project), formatVal(r.amenityScore)]);
  runAutoTable(doc, ["Project Name", "Amenity Benchmarking Score / 100"], rankRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.amenityBenchmarking.exploitableGaps && report.amenityBenchmarking.exploitableGaps.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Exploitable Amenity Gaps for Subject Project:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.amenityBenchmarking.exploitableGaps, 15, currentY, 180, 5, accentColor);
  }

  // 9. Location & Connectivity
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("9. Location & Connectivity", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Infrastructure Nodes:", 15, currentY);
  currentY += 6;

  const infraRows = (report.locationConnectivity.infrastructureNodes || []).map(i => [formatVal(i.node), formatVal(i.name), formatVal(i.distance), formatVal(i.impact)]);
  runAutoTable(doc, ["Infrastructure Node", "Name", "Distance", "Strategic Impact"], infraRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.locationConnectivity.upcomingInfrastructure && report.locationConnectivity.upcomingInfrastructure.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Upcoming Transit / Infrastructure Projects:", 15, currentY);
    currentY += 6;
    currentY = drawBulletList(doc, report.locationConnectivity.upcomingInfrastructure, 15, currentY, 180, 5, accentColor);
    currentY += 5;
  }

  if (report.locationConnectivity.appreciationPotential) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor("#1F2937");
    doc.text("Capital Appreciation Potential Verdict:", 15, currentY);
    currentY += 6;
    currentY = drawTextWithWrapping(doc, report.locationConnectivity.appreciationPotential, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
  }

  // 10. Developer Benchmarking
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("10. Developer Benchmarking", 15, currentY);
  currentY += 10;

  const devHeaders = ["Developer", "Years in Biz", "Delivered", "Delivery Record", "Quality Score", "CSAT", "Financials", "Developer Score"];
  const devRows = (report.developerBenchmarking || []).map(item => [
    formatVal(item.developer),
    formatVal(item.yearsInBusiness),
    formatVal(item.projectsDelivered),
    formatVal(item.deliveryRecord),
    formatVal(item.constructionQuality),
    formatVal(item.customerSatisfaction),
    formatVal(item.financialStrength),
    formatVal(item.developerScore),
  ]);
  runAutoTable(doc, devHeaders, devRows, currentY, accentColor, hasNotoSans);

  // 11. Digital Presence
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("11. Digital Presence", 15, currentY);
  currentY += 10;

  const digitalHeaders = ["Project", "Website Quality", "SEO", "Paid Ads", "Social Eng.", "Google Rating", "Portal Rating", "Digital Score"];
  const digitalRows = (report.digitalPresence || []).map(item => [
    formatVal(item.project),
    formatVal(item.websiteQuality),
    formatVal(item.seoVisibility),
    formatVal(item.paidAdsActivity),
    formatVal(item.socialEngagement),
    formatVal(item.googleRating),
    formatVal(item.portalRatings),
    formatVal(item.digitalScore),
  ]);
  runAutoTable(doc, digitalHeaders, digitalRows, currentY, accentColor, hasNotoSans);

  // 12. Inventory Health
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("12. Inventory Health", 15, currentY);
  currentY += 10;

  const healthRows = (report.inventoryHealth.metrics || []).map(m => [formatVal(m.metric), formatVal(m.value)]);
  runAutoTable(doc, ["Inventory Health Metric", "Value / Estimate"], healthRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.inventoryHealth.marketVerdict) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Market Inventory Verdict:", 15, currentY);
    currentY += 6;
    currentY = drawTextWithWrapping(doc, report.inventoryHealth.marketVerdict, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
  }

  // 13. Demand Analysis
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("13. Demand Analysis", 15, currentY);
  currentY += 10;

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Target Buyer Mix Segments:", 15, currentY);
  currentY += 6;

  const buyerRows = (report.demandAnalysis.buyerMix || []).map(b => [formatVal(b.segment), formatVal(b.sharePercent), formatVal(b.behaviourNote)]);
  runAutoTable(doc, ["Buyer Segment", "Share of Demand", "Behaviour & Buying Pattern"], buyerRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  const demandSummaryRows = [
    ["Fastest-Selling Configuration", report.demandAnalysis.fastestSellingConfiguration],
    ["Slowest-Selling Configuration", report.demandAnalysis.slowestSellingConfiguration],
    ["Budget Preference", report.demandAnalysis.budgetPreference],
  ]
    .filter(([, v]) => v)
    .map(([k, v]) => [k, formatVal(v)]);
  if (demandSummaryRows.length > 0) {
    if (currentY > 230) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Demand Summary:", 15, currentY);
    currentY += 6;
    runAutoTable(doc, ["Indicator", "Insight"], demandSummaryRows, currentY, accentColor, hasNotoSans);
    currentY = (doc as any).lastAutoTable.finalY + 10;
  }

  // 14. Rental & Investment
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("14. Rental & Investment", 15, currentY);
  currentY += 10;

  const rRows = (report.rentalInvestment.rentalYields || []).map(r => [
    formatVal(r.configuration),
    formatVal(r.averageRent),
    formatVal(r.averagePrice),
    formatVal(r.grossYield),
    formatVal(r.vacancyRate),
  ]);
  runAutoTable(doc, ["Configuration", "Avg Rent", "Avg Price", "Gross Yield %", "Vacancy Rate %"], rRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;

  if (report.rentalInvestment.capitalAppreciation) {
    currentY = drawTextWithWrapping(doc, "Capital Appreciation Projection: " + report.rentalInvestment.capitalAppreciation, 15, currentY, 180, 5, "Helvetica", "normal", 10, "#374151");
    currentY += 6;
  }
  if (report.rentalInvestment.bestInvestmentOption) {
    currentY = drawTextWithWrapping(doc, "Best Investment Configuration Choice: " + report.rentalInvestment.bestInvestmentOption, 15, currentY, 180, 5, "Helvetica", "bold", 10, "#1F2937");
    currentY += 8;
  }

  const evidence = report.rentalInvestment.resaleRateEvidence || [];
  if (evidence.length > 0) {
    if (currentY > 220) { doc.addPage(); currentY = 25; }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Resale Rate Evidence - Source-Ranked:", 15, currentY);
    currentY += 6;
    const evRows = evidence.map(e => [formatVal(e.rank), formatVal(e.source), formatVal(e.dataType), formatVal(e.reliability), formatVal(e.rateFound), formatVal(e.notes)]);
    runAutoTable(doc, ["#", "Source", "Data Type", "Reliability", "Rate Found", "Notes"], evRows, currentY, accentColor, hasNotoSans);
  }

  // 15. Future Pipeline
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("15. Future Pipeline", 15, currentY);
  currentY += 10;

  const companyRows = (report.futurePipeline.upcomingCompanies || []).map((c, idx) => [String(idx + 1), formatVal(c.companyName), formatVal(c.industryType)]);
  if (companyRows.length > 0) {
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text("Upcoming Companies in the Area:", 15, currentY);
    currentY += 6;
    runAutoTable(doc, ["Sr. No.", "Company Name", "Type of Industry"], companyRows, currentY, accentColor, hasNotoSans);
    currentY = (doc as any).lastAutoTable.finalY + 10;
    if (currentY > 230) { doc.addPage(); currentY = 25; }
  }

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Upcoming Pipeline Projects:", 15, currentY);
  currentY += 6;

  const pipelineRows = (report.futurePipeline.upcomingProjects || []).map(u => [
    formatVal(u.project),
    formatVal(u.developer),
    formatVal(u.launchTimeline),
    formatVal(u.expectedPricing),
    formatVal(u.expectedInventory),
    formatVal(u.targetSegment),
  ]);
  runAutoTable(doc, ["Project Name", "Developer", "Expected Launch", "Expected Pricing", "Est. Inventory", "Target Segment"], pipelineRows, currentY, accentColor, hasNotoSans);
  currentY = (doc as any).lastAutoTable.finalY + 10;
  if (currentY > 240) { doc.addPage(); currentY = 25; }

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor("#1F2937");
  doc.text("Strategic Pipeline Impact Assessment:", 15, currentY);
  currentY += 6;

  const pipeImpactRows = (report.futurePipeline.impactAssessment || []).map(i => [formatVal(i.factor), formatVal(i.impact)]);
  runAutoTable(doc, ["Factor / Catalyst", "Projected Industry Impact"], pipeImpactRows, currentY, accentColor, hasNotoSans);

  // 16. SWOT Analysis
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("16. SWOT Analysis", 15, currentY);
  currentY += 10;

  for (const swot of report.swotAnalysis || []) {
    if (currentY > 230) {
      doc.addPage();
      currentY = 25;
    }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1F2937");
    doc.text(`${swot.entity} (${swot.isSubjectProject ? "Subject Project" : "Competitor"})`, 15, currentY);
    currentY += 7;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(accentColor);
    doc.text("Strengths:", 15, currentY);
    currentY += 5;
    currentY = drawBulletList(doc, swot.strengths, 15, currentY, 180, 5, accentColor);
    currentY += 2;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor("#B91C1C");
    doc.text("Weaknesses:", 15, currentY);
    currentY += 5;
    currentY = drawBulletList(doc, swot.weaknesses, 15, currentY, 180, 5, "#B91C1C");
    currentY += 2;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor("#059669");
    doc.text("Opportunities:", 15, currentY);
    currentY += 5;
    currentY = drawBulletList(doc, swot.opportunities, 15, currentY, 180, 5, "#059669");
    currentY += 2;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor("#D97706");
    doc.text("Threats:", 15, currentY);
    currentY += 5;
    currentY = drawBulletList(doc, swot.threats, 15, currentY, 180, 5, "#D97706");
    currentY += 8;
  }

  // 17. Sales Battle Cards
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("17. Sales Battle Cards", 15, currentY);
  currentY += 10;

  for (const card of report.salesBattleCards || []) {
    if (currentY > 210) {
      doc.addPage();
      currentY = 25;
    }
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(accentColor);
    doc.text(`Competitor Battle Card: ${card.competitor}`, 15, currentY);
    currentY += 7;

    if (card.summary) {
      currentY = drawTextWithWrapping(doc, "Summary: " + card.summary, 15, currentY, 180, 5, "Helvetica", "normal", 9.5, "#374151");
      currentY += 4;
    }

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(accentColor);
    doc.text("Strengths:", 15, currentY);
    currentY += 5;
    currentY = drawBulletList(doc, card.strengths, 15, currentY, 180, 5, accentColor);
    currentY += 2;

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor("#B91C1C");
    doc.text("Weaknesses:", 15, currentY);
    currentY += 5;
    currentY = drawBulletList(doc, card.weaknesses, 15, currentY, 180, 5, "#B91C1C");
    currentY += 2;

    if (card.customerPerception) {
      currentY = drawTextWithWrapping(doc, "Customer Perception: " + card.customerPerception, 15, currentY, 180, 5, "Helvetica", "normal", 9.5, "#374151");
      currentY += 4;
    }
    if (card.idealCustomer) {
      currentY = drawTextWithWrapping(doc, "Ideal Customer Persona: " + card.idealCustomer, 15, currentY, 180, 5, "Helvetica", "normal", 9.5, "#374151");
      currentY += 4;
    }

    doc.setFont("Helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor("#1F2937");
    doc.text("Likely Objections & Recommended Counters:", 15, currentY);
    currentY += 5;

    const objRows = (card.likelyObjections || []).map(o => [formatVal(o.objection), formatVal(o.counter)]);
    runAutoTable(doc, ["Objection / Hurdle", "Recommended Sales Pitch Counter"], objRows, currentY, accentColor, hasNotoSans);
    currentY = (doc as any).lastAutoTable.finalY + 8;

    if (card.talkingPoints && card.talkingPoints.length > 0) {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor("#1F2937");
      doc.text("Key Sales Talking Points:", 15, currentY);
      currentY += 5;
      currentY = drawBulletList(doc, card.talkingPoints, 15, currentY, 180, 5, accentColor);
      currentY += 2;
    }

    if (card.closingStatement) {
      currentY = drawTextWithWrapping(doc, "Closing Statement: " + card.closingStatement, 15, currentY, 180, 5, "Helvetica", "italic", 9.5, "#374151");
      currentY += 4;
    }

    if (card.winProbability) {
      currentY = drawTextWithWrapping(doc, "Win Probability: " + card.winProbability, 15, currentY, 180, 5, "Helvetica", "bold", 9.5, "#1F2937");
    }
    currentY += 10;
  }

  // 18. Positioning Strategy
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("18. Positioning Strategy", 15, currentY);
  currentY += 10;

  const positioningRows = (report.positioningStrategy || []).map(p => [formatVal(p.lever), formatVal(p.recommendation), formatVal(p.justification)]);
  runAutoTable(doc, ["Strategic Dimension / Lever", "Actionable Recommendation", "Strategic Justification"], positioningRows, currentY, accentColor, hasNotoSans);

  // 19. Executive Dashboard
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("19. Executive Dashboard", 15, currentY);
  currentY += 10;

  const dashboardHeaders = ["Project Name", "Price Rating", "Sales Velocity", "Inv Health", "Brand Value", "Value for Money", "Investment Verdict", "CSAT"];
  const dashboardRows = (report.executiveDashboard || []).map(item => [
    formatVal(item.project),
    formatVal(item.priceRating),
    formatVal(item.salesVelocityRating),
    formatVal(item.inventoryRating),
    formatVal(item.brandRating),
    formatVal(item.valueForMoneyRating),
    formatVal(item.investmentRating),
    formatVal(item.customerSatisfactionRating),
  ]);
  runAutoTable(doc, dashboardHeaders, dashboardRows, currentY, accentColor, hasNotoSans);

  // 20. Management Recommendations
  doc.addPage();
  currentY = 25;
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(accentColor);
  doc.text("20. Management Recommendations", 15, currentY);
  currentY += 10;

  const recommendationRows = (report.managementRecommendations || []).map(m => [formatVal(m.area), formatVal(m.recommendation), formatVal(m.reasoning), formatVal(m.priority)]);
  runAutoTable(doc, ["Operational Area", "Management Recommendation", "Reasoning / Logic", "Priority Level"], recommendationRows, currentY, accentColor, hasNotoSans);

  // Add Citations & References
  const topCitations = getTopCitations(report.sources);
  if (topCitations.length > 0) {
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.addPage();
    let y = 20;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text("Citations & References", 15, y);
    y += 12;

    doc.setFont("Helvetica", "normal");
    doc.setFontSize(9);
    topCitations.forEach((src) => {
      const titleLines: string[] = doc.splitTextToSize(src.title, 170);
      if (y + titleLines.length * 5 > pageHeight - 20) { doc.addPage(); y = 20; }
      doc.setTextColor(100, 116, 139);
      doc.text(`[${src.id}]`, 15, y);
      doc.setTextColor(5, 150, 105);
      titleLines.forEach((line, i) => doc.textWithLink(line, 25, y + i * 5, { url: src.url }));
      y += titleLines.length * 5 + 3;
    });
  }

  // Add Headers & Footers dynamically to all pages except cover page
  addHeadersAndFooters(doc, accentColor);

  return doc;
}

export async function exportCompetitorResearchPdf(report: CompetitorResearchReport) {
  await ensureLogoLoaded();
  const doc = buildCompetitorResearchPdfDoc(report);
  const pdfBlob = doc.output("blob");
  saveAs(pdfBlob, `${report.companyName || "Competitor_Research_Report"}_${report.date || "Report"}.pdf`);
}

export async function buildCompetitorResearchPdfBuffer(report: CompetitorResearchReport): Promise<Buffer> {
  await ensureLogoLoaded();
  const doc = buildCompetitorResearchPdfDoc(report);
  return Buffer.from(doc.output("arraybuffer"));
}

