// SOP §12 — Standard Prospect Report (12 fixed sections, same format for every prospect).
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fileSaver from "file-saver";
import { NOTO_SANS_BASE64 } from "../assets/fonts/noto_sans_base64";
import { SYNC_AI_LOGO_BASE64 } from "../assets/images/logo_base64";
import { Prospect } from "./types";
import { analyseProspect, inr, SCENARIOS } from "./financial_engine";

const saveAs = (fileSaver as any).saveAs || fileSaver;
const ACCENT = "#023b77";
const pct = (n: number | null | undefined) => (n === null || n === undefined || !isFinite(n) ? "—" : `${n.toFixed(1)}%`);
const mo = (m: number | null) => (m === null ? "Not within period" : m >= 12 ? `${(m / 12).toFixed(1)} yrs` : `${m} months`);

export function buildProspectReportPdf(p: Prospect): jsPDF {
  const a = analyseProspect(p);
  const r = p.register;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS("NotoSans-Regular.ttf", NOTO_SANS_BASE64);
  ["normal", "bold", "italic"].forEach((s) => doc.addFont("NotoSans-Regular.ttf", "NotoSans", s));
  doc.setFont("NotoSans", "normal");
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  let y = 20;

  const ensure = (h: number) => {
    if (y + h > H - 18) {
      doc.addPage();
      y = 18;
    }
  };
  const heading = (t: string) => {
    ensure(16);
    doc.setFillColor(ACCENT);
    doc.rect(15, y, W - 30, 8, "F");
    doc.setTextColor("#FFFFFF");
    doc.setFontSize(11);
    doc.text(t, 18, y + 5.6);
    doc.setTextColor("#1F2937");
    y += 12;
  };
  const para = (t: string, size = 9) => {
    if (!t) return;
    doc.setFontSize(size);
    const lines = doc.splitTextToSize(t, W - 30);
    ensure(lines.length * 4.4 + 2);
    doc.text(lines, 15, y);
    y += lines.length * 4.4 + 2;
  };
  const bullets = (items: string[]) => items.filter(Boolean).forEach((i) => para(`• ${i}`));
  const table = (head: string[], body: (string | number)[][]) => {
    if (!body.length) return para("No data recorded.");
    autoTable(doc, {
      head: [head],
      body: body.map((row) => row.map((c) => String(c ?? ""))),
      startY: y,
      theme: "striped",
      styles: { font: "NotoSans", fontSize: 8, overflow: "linebreak", cellPadding: 1.6 },
      headStyles: { fillColor: ACCENT, textColor: "#FFFFFF", fontSize: 8.5 },
      margin: { left: 15, right: 15 },
    });
    y = (doc as any).lastAutoTable.finalY + 5;
  };

  // ---------- cover ----------
  try {
    const logo = SYNC_AI_LOGO_BASE64.startsWith("data:") ? SYNC_AI_LOGO_BASE64 : `data:image/png;base64,${SYNC_AI_LOGO_BASE64}`;
    doc.addImage(logo, "PNG", 15, 14, 50, 21.6);
  } catch {
    /* logo optional */
  }
  y = 50;
  doc.setFontSize(20);
  doc.setTextColor(ACCENT);
  doc.text("Prospect Analysis Report", 15, y);
  y += 9;
  doc.setFontSize(13);
  doc.setTextColor("#1F2937");
  doc.text(doc.splitTextToSize(r.name || r.prospectId, W - 30), 15, y);
  y += 12;
  table(
    ["Field", "Value"],
    [
      ["Prospect ID", r.prospectId],
      ["Property Type", r.propertyType],
      ["Location", [r.village, r.taluka, r.district, r.state].filter(Boolean).join(", ") || "—"],
      ["Source", `${r.sourceCategory}${r.sourceDetail ? ` — ${r.sourceDetail}` : ""}`],
      ["Status", p.status],
      ["Report Date", new Date().toISOString().split("T")[0]],
    ]
  );
  para("Facts, sourced market information, assumptions and analyst conclusions are labelled separately. Asking prices are not completed transaction prices. Verify all information against original documents before acting.", 8);

  // ---------- 1 Executive summary ----------
  doc.addPage();
  y = 18;
  heading("1. Executive Summary");
  const rec = a.recommended;
  table(
    ["Item", "Value"],
    [
      [r.priceIsReserve ? "Reserve Price" : "Asking Price", inr(r.reserveOrAskingPrice)],
      ["Estimated Market Value", inr(a.valuation.currentMarketValue)],
      ["Investment Requirement", rec?.applicable ? inr(rec.totalInvestment) : "—"],
      ["Recommended Strategy", rec?.name || "—"],
      ["Expected Net Profit", rec?.applicable ? inr(rec.netProfit) : "—"],
      ["ROI / IRR", rec?.applicable ? `${pct(rec.roiPct)} / ${pct(rec.irrPct)}` : "—"],
      ["Maximum Acquisition Price", inr(a.price.maximumAcquisitionPrice)],
      ["Recommendation", p.decision.decision || `${a.decision.decision} (system suggestion)`],
    ]
  );
  bullets(a.decision.rationale);
  if (a.decision.escalations.length) {
    para("Mandatory escalations:", 9);
    bullets(a.decision.escalations);
  }

  // ---------- 2 Property details ----------
  heading("2. Property Details");
  table(
    ["Field", "Value"],
    [
      ["Survey / Gat / Plot No.", r.surveyGatPlotNo || "Not provided"],
      ["Land Area", r.landAreaSqft ? `${r.landAreaSqft.toLocaleString("en-IN")} sq.ft. (${(r.landAreaSqft / 43560).toFixed(2)} acres)` : "Not provided"],
      ["Built-up / Carpet / Saleable", `${r.builtUpAreaSqft || "—"} / ${r.carpetAreaSqft || "—"} / ${r.saleableAreaSqft || "—"} sq.ft.`],
      ["Construction Type / Age / Condition", `${p.building.constructionType || "—"} / ${p.building.age || "—"} / ${p.building.condition || "—"}`],
      ["Tenure / Ownership", p.legalDD.find((d) => d.check === "Tenure")?.note || "Pending verification"],
      ["Possession", r.possessionStatus],
      ["Coordinates", r.latitude && r.longitude ? `${r.latitude}, ${r.longitude} (${r.coordinatesVerified ? "verified" : "unverified"})` : "Not provided"],
    ]
  );
  if (p.aiResearch?.factSheet.length) {
    para("Fact sheet (from listing / research):", 9);
    bullets(p.aiResearch.factSheet);
  }

  // ---------- 3 Location ----------
  heading("3. Location Analysis");
  const ai = p.aiResearch;
  if (ai?.locationSummary) para(ai.locationSummary);
  if (ai?.connectivity.length) table(["Node", "Name", "Distance"], ai.connectivity.map((c) => [c.node, c.name, c.distance]));
  table(["Check", "Finding", "Evidence", "Verified"], p.locationChecks.filter((c) => c.finding || c.verified).map((c) => [c.check, c.finding, c.evidence, c.verified ? "Yes" : "No"]));
  if (ai) {
    [["Nearby infrastructure", ai.nearbyInfrastructure], ["Nearby companies", ai.nearbyBusinesses], ["Strengths", ai.strengths], ["Weaknesses", ai.weaknesses], ["Demand drivers", ai.demandDrivers], ["Constraints", ai.constraints]].forEach(([t, items]) => {
      if ((items as string[]).length) {
        para(`${t}:`, 9);
        bullets(items as string[]);
      }
    });
  }

  // ---------- 4 Auction / acquisition ----------
  heading("4. Auction / Acquisition Details");
  table(
    ["Field", "Value"],
    [
      ["Source", `${r.sourceCategory}${r.sourceDetail ? ` — ${r.sourceDetail}` : ""}`],
      ["Listing URL / Reference", `${r.sourceUrl || "—"}${r.listingReference ? ` (ref ${r.listingReference})` : ""} — accessed ${r.dateAccessed || "—"}`],
      ["Lender / Auction Ref", `${r.lender || "—"} / ${r.auctionReference || "—"}`],
      [r.priceIsReserve ? "Reserve Price" : "Asking Price", inr(r.reserveOrAskingPrice)],
      ["EMD", inr(r.emd)],
      ["Auction Date", r.auctionDate || "—"],
      ["Possession", r.possessionStatus],
      ["Terms", r.auctionTerms || "—"],
    ]
  );

  // ---------- 5 Market research ----------
  heading("5. Market Research");
  table(["Benchmark", "Label", "Rate", "Source", "Date"], p.benchmarks.map((b) => [b.description, b.classification, `${b.rate.toLocaleString("en-IN")} ${b.unit}`, b.sourceUrl ? `${b.source} (${b.sourceUrl})` : b.source, b.dateAccessed]));
  if (p.comparables.length) table(["Comparable", "Location", "Area", "Price", "₹/sq.ft.", "Label", "Source"], p.comparables.map((c) => [c.name, c.location, c.area, c.price, c.ratePerSqft || "—", c.classification, c.source]));
  table(
    ["Rental parameter", "Value"],
    [
      ["Market rent", `₹${p.rental.marketRentPerSqftMonth}/sq.ft./month`],
      ["Vacancy / Escalation", `${p.rental.vacancyPct}% / ${p.rental.escalationPct}% p.a.`],
      ["Deposit / Lease period", `${p.rental.securityDepositMonths} months / ${p.rental.leasePeriodYears} years`],
      ["Demand / Tenant profile", `${p.rental.demand || "—"} / ${p.rental.tenantProfile || "—"}`],
    ]
  );
  const v = a.valuation;
  table(["Valuation", "Amount"], [["Conservative", inr(v.conservativeValue)], ["Base case", inr(v.baseValue)], ["Optimistic", inr(v.optimisticValue)], ["Annual rental value", inr(v.rentalValueAnnual)], ["Basis", v.basis]]);

  // ---------- 6 Due diligence ----------
  heading("6. Due Diligence");
  table(["Legal check", "Status", "Note"], p.legalDD.map((d) => [d.check, d.status, d.note]));
  table(["Technical check", "Status", "Note"], p.technicalDD.map((d) => [d.check, d.status, d.note]));
  table(["Risk", "Rating", "Comments / Mitigation"], p.risks.map((x) => [x.category, x.rating, x.comments]));
  if (ai?.missingInformation.length) {
    para("Missing information:", 9);
    bullets(ai.missingInformation);
  }

  // ---------- 7 Strategy ----------
  heading("7. Investment Strategy");
  table(
    ["Rank", "Strategy", "Investment", "Revenue", "Profit", "ROI", "IRR", "Payback", "Risk"],
    a.ranked.map((s) => (s.applicable ? [s.rank ?? "—", s.name, inr(s.totalInvestment), inr(s.revenue), inr(s.netProfit), pct(s.roiPct), pct(s.irrPct), mo(s.paybackMonths), s.risk] : ["—", s.name, `Needs: ${s.missingInputs.join(", ")}`, "", "", "", "", "", s.risk]))
  );
  para(`Recommended: ${rec?.name || "—"}. Ranking = IRR (or annualised ROI) less risk penalty (Medium −3pp, High −8pp).`);

  // ---------- 8 Financial model ----------
  heading("8. Financial Model");
  if (rec?.applicable) {
    table(["Group", "Component", "Amount", "Calculation"], rec.costLines.map((l) => [l.group, l.item, inr(l.amount), l.formula]));
    table(
      ["Output", "Value"],
      [
        ["Total Investment", inr(rec.totalInvestment)],
        ["Total Revenue", inr(rec.revenue)],
        ["Gross / Net Profit", `${inr(rec.grossProfit)} / ${inr(rec.netProfit)}`],
        ["ROI / IRR", `${pct(rec.roiPct)} / ${pct(rec.irrPct)}`],
        ["NPV", `${inr(rec.npv)} @ ${p.assumptions.holding.discountRatePct}%`],
        ["Gross / Net Rental Yield", `${pct(rec.grossYieldPct)} / ${pct(rec.netYieldPct)}`],
        ["Payback", mo(rec.paybackMonths)],
        ["Break-even Rate", rec.breakEvenRate ? `${rec.breakEvenRate.toFixed(2)} ${rec.breakEvenUnit}` : "—"],
      ]
    );
    para("Formulas:", 9);
    bullets(rec.formulas);
    table(["Year", "Outflow", "Inflow", "Net", "Cumulative"], rec.yearly.map((x) => [`Y${x.year}`, inr(x.outflow), inr(x.inflow), inr(x.net), inr(x.cumulative)]));
  } else para("Financial model cannot be calculated until the required market inputs are entered.");

  // ---------- 9 Scenarios ----------
  heading("9. Scenario Analysis");
  table(["Scenario", "Profit", "ROI", "IRR", "Payback"], a.scenarios.map((s) => [s.name, inr(s.profit), pct(s.roiPct), pct(s.irrPct), mo(s.paybackMonths)]));
  para(SCENARIOS.map((s) => `${s.name}: ${s.notes}`).join(". "), 8);
  table(["Sensitivity", "Change", "Profit", "Δ Profit", "ROI"], a.sensitivity.map((s) => [s.variable, s.change, inr(s.profit), inr(s.deltaProfit), pct(s.roiPct)]));
  if (a.drivers.length) para(`Highest-impact variables: ${a.drivers.join(", ")}.`);

  // ---------- 10 Acquisition recommendation ----------
  heading("10. Acquisition Recommendation");
  table(["Strategy", "Exit Value", "Costs excl. Purchase", "Required Profit", "Max Purchase Price"], a.ceilings.map((c) => [c.name, inr(c.expectedExitValue), inr(c.costsExcludingPurchase), inr(c.requiredProfit), c.maxPurchasePrice === null ? "Not viable" : inr(c.maxPurchasePrice)]));
  const pr = a.price;
  table(
    ["Price Measure", "Value"],
    [
      [r.priceIsReserve ? "Reserve" : "Asking", inr(pr.reserveOrAsking)],
      ["Estimated Market Value", inr(pr.estimatedMarketValue)],
      ["Recommended Offer", inr(pr.recommendedOffer)],
      ["Maximum Acquisition Price", inr(pr.maximumAcquisitionPrice)],
      ["Negotiation Range", pr.negotiationLow !== null ? `${inr(pr.negotiationLow)} – ${inr(pr.negotiationHigh)}` : "—"],
      ["Walk-Away Price", inr(pr.walkAwayPrice)],
    ]
  );
  para(pr.note);

  // ---------- 11 Final decision ----------
  heading("11. Final Decision");
  table(
    ["Field", "Value"],
    [
      ["Decision", p.decision.decision || "Not yet recorded"],
      ["System suggestion", a.decision.decision],
      ["Decision maker / date", `${p.decision.decisionMaker || "—"} / ${p.decision.date || "—"}`],
      ["Reason", p.decision.reason || "—"],
      ["Conditions", p.decision.conditions || "—"],
    ]
  );

  // ---------- 12 Next steps ----------
  heading("12. Next Steps");
  table(["Action", "Owner", "Target Date", "Done"], p.actions.map((x) => [x.action, x.owner, x.targetDate, x.done ? "Yes" : "No"]));
  if (ai?.sources.length) {
    para("Sources:", 9);
    ai.sources.forEach((s, i) => para(`[${i + 1}] ${s.title} — ${s.url}`, 7.5));
  }

  // footer
  const pages = doc.getNumberOfPages();
  for (let i = 2; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor("#64748B");
    doc.text(`BrickFour · ${r.prospectId} · Page ${i} of ${pages}`, 15, H - 8);
  }
  return doc;
}

export function downloadProspectReport(p: Prospect) {
  const doc = buildProspectReportPdf(p);
  const blob = doc.output("blob");
  saveAs(blob, `BrickFour_Prospect_${p.register.prospectId}_${new Date().toISOString().split("T")[0]}.pdf`);
}
