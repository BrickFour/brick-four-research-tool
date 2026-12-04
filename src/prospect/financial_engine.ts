// BrickFour SOP §7–§13 — deterministic financial engine.
// Pure functions only: same inputs → same outputs. Every output carries the formula used,
// so the report can show calculation logic (SOP §16 "Formula Transparency").

import { Prospect, ProspectAssumptions, RiskRating, StrategyKey, FinalDecision } from "./types";

export interface Overrides {
  price?: number; // purchase price to evaluate (default = reserve / asking)
  priceMult?: number;
  rateMult?: number; // multiplier on exit sale / land rates
  rentMult?: number;
  vacancyAddPct?: number; // percentage points
  devCostMult?: number;
  delayMonths?: number;
  absorptionMult?: number;
}

export interface CostLine {
  group: "Purchase" | "Acquisition" | "Development" | "Holding" | "Selling";
  item: string;
  amount: number;
  formula: string;
}

export interface YearRow {
  year: number;
  outflow: number;
  inflow: number;
  net: number;
  cumulative: number;
}

export interface StrategyResult {
  key: StrategyKey;
  name: string;
  description: string;
  applicable: boolean;
  missingInputs: string[];
  periodMonths: number;
  costLines: CostLine[];
  purchasePrice: number;
  acquisitionCosts: number;
  developmentCosts: number;
  holdingCosts: number;
  sellingCosts: number;
  totalInvestment: number;
  capitalDeployed: number; // purchase + acquisition + development
  revenue: number;
  rentalIncome: number;
  exitValue: number;
  grossProfit: number; // revenue − (purchase + acquisition + development)
  netProfit: number; // revenue − total investment
  roiPct: number;
  irrPct: number | null;
  npv: number;
  paybackMonths: number | null;
  grossYieldPct: number | null;
  netYieldPct: number | null;
  breakEvenRate: number | null;
  breakEvenUnit: string;
  primaryRate: number;
  monthlyCashflows: number[];
  yearly: YearRow[];
  formulas: string[];
  risk: RiskRating;
  extra?: Record<string, number | string>;
}

export const STRATEGY_INFO: Record<StrategyKey, { name: string; description: string; risks: string[] }> = {
  buyResell: { name: "Buy & Resell", description: "Acquire and sell without major development.", risks: ["Market", "Exit", "Title"] },
  buyConvertResell: { name: "Buy, Convert & Resell", description: "Acquire land, obtain conversion/permissions and sell.", risks: ["Development", "Legal", "Market"] },
  plotHold: { name: "Buy Plot & Hold", description: "Hold land for appreciation.", risks: ["Market", "Exit", "Financial"] },
  shedLease: { name: "Buy Existing Shed & Lease", description: "Acquire an existing industrial property and rent it.", risks: ["Market", "Possession", "Financial"] },
  renovateLease: { name: "Buy, Renovate & Lease", description: "Improve existing building and rent it.", risks: ["Development", "Market", "Financial"] },
  buildShedLease: { name: "Buy Land & Build Shed", description: "Develop an industrial shed and lease it.", risks: ["Development", "Market", "Financial", "Legal"] },
  buildSell: { name: "Buy Land, Build & Sell", description: "Develop property and sell.", risks: ["Development", "Market", "Exit", "Legal"] },
  plotting: { name: "Plotting & Sale", description: "Develop land into saleable plots.", risks: ["Development", "Legal", "Market", "Exit"] },
  residentialFlip: { name: "Residential Buy & Sell", description: "Acquire residential unit, improve and resell.", risks: ["Market", "Possession", "Exit"] },
  commercialLease: { name: "Commercial Leasing", description: "Acquire office/shop and lease.", risks: ["Market", "Financial", "Possession"] },
  mixed: { name: "Mixed (Lease then Sell)", description: "Lease during holding period and sell later.", risks: ["Market", "Exit", "Financial"] },
};

// ---------- generic finance helpers ----------

export function npv(ratePerPeriod: number, flows: number[]): number {
  return flows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + ratePerPeriod, t), 0);
}

/** Monthly IRR via bisection, annualised. Returns null if no sign change. */
export function irrAnnual(monthlyFlows: number[]): number | null {
  const hasNeg = monthlyFlows.some((f) => f < 0);
  const hasPos = monthlyFlows.some((f) => f > 0);
  if (!hasNeg || !hasPos) return null;
  let lo = -0.99;
  let hi = 1.0;
  let fLo = npv(lo, monthlyFlows);
  let fHi = npv(hi, monthlyFlows);
  if (fLo * fHi > 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    const fMid = npv(mid, monthlyFlows);
    if (Math.abs(fMid) < 1e-6) {
      lo = hi = mid;
      break;
    }
    if (fLo * fMid < 0) {
      hi = mid;
      fHi = fMid;
    } else {
      lo = mid;
      fLo = fMid;
    }
  }
  const monthly = (lo + hi) / 2;
  return (Math.pow(1 + monthly, 12) - 1) * 100;
}

function paybackMonths(flows: number[]): number | null {
  let cum = 0;
  for (let t = 0; t < flows.length; t++) {
    cum += flows[t];
    if (t > 0 && cum >= 0) return t;
  }
  return null;
}

function toYearly(flows: number[]): YearRow[] {
  const rows: YearRow[] = [];
  let cumulative = 0;
  const years = Math.ceil(flows.length / 12) || 1;
  for (let y = 0; y < years; y++) {
    const slice = flows.slice(y * 12, y * 12 + 12);
    const outflow = slice.filter((f) => f < 0).reduce((a, b) => a + b, 0);
    const inflow = slice.filter((f) => f > 0).reduce((a, b) => a + b, 0);
    const net = outflow + inflow;
    cumulative += net;
    rows.push({ year: y + 1, outflow, inflow, net, cumulative });
  }
  return rows;
}

export const inr = (n: number | null | undefined): string => {
  if (n === null || n === undefined || !isFinite(n)) return "—";
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1e7) return `${sign}₹${(a / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `${sign}₹${(a / 1e5).toFixed(2)} L`;
  return `${sign}₹${Math.round(a).toLocaleString("en-IN")}`;
};
const pct = (n: number) => `${n}%`;

// ---------- areas ----------

export function areas(p: Prospect) {
  const r = p.register;
  const land = r.landAreaSqft || 0;
  const builtUp = r.builtUpAreaSqft || r.carpetAreaSqft || r.saleableAreaSqft || 0;
  const saleable = r.saleableAreaSqft || r.carpetAreaSqft || r.builtUpAreaSqft || 0;
  return { land, builtUp, saleable };
}

// ---------- SOP §8 acquisition costs ----------

export function acquisitionCostLines(price: number, a: ProspectAssumptions): CostLine[] {
  const c = a.cost;
  const regRaw = (price * c.registrationPct) / 100;
  const registration = c.registrationCap > 0 ? Math.min(regRaw, c.registrationCap) : regRaw;
  const lines: CostLine[] = [
    { group: "Acquisition", item: "Stamp Duty", amount: (price * c.stampDutyPct) / 100, formula: `Price × ${pct(c.stampDutyPct)}` },
    {
      group: "Acquisition",
      item: "Registration",
      amount: registration,
      formula: `Price × ${pct(c.registrationPct)}${c.registrationCap > 0 ? `, capped at ${inr(c.registrationCap)}` : ""}`,
    },
    { group: "Acquisition", item: "Transfer Fee", amount: c.transferFee, formula: "Input (authority / transaction-specific)" },
    { group: "Acquisition", item: "GST", amount: (price * c.gstPct) / 100, formula: `Price × ${pct(c.gstPct)} (where applicable)` },
    { group: "Acquisition", item: "Legal Charges", amount: c.legalCharges, formula: "Estimate / quotation" },
    { group: "Acquisition", item: "Due Diligence", amount: c.dueDiligence, formula: "Estimate" },
    { group: "Acquisition", item: "Brokerage", amount: (price * c.brokeragePct) / 100, formula: `Price × ${pct(c.brokeragePct)}` },
    { group: "Acquisition", item: "Auction Processing", amount: c.auctionProcessing, formula: "Input" },
    { group: "Acquisition", item: "Bank / Lender Charges", amount: c.lenderCharges, formula: "Input" },
    { group: "Acquisition", item: "Outstanding Dues", amount: c.outstandingDues, formula: "Property-specific input" },
    { group: "Acquisition", item: "Possession Cost", amount: c.possessionCost, formula: "Estimate" },
  ];
  return lines.filter((l) => l.amount !== 0 || ["Stamp Duty", "Registration"].includes(l.item));
}

const sumLines = (lines: CostLine[], group?: CostLine["group"]) =>
  lines.filter((l) => !group || l.group === group).reduce((a, l) => a + l.amount, 0);

// ---------- strategy builder ----------

interface BuildCtx {
  p: Prospect;
  a: ProspectAssumptions;
  o: Required<Omit<Overrides, "price">> & { price: number };
}

function ctx(p: Prospect, overrides: Overrides = {}): BuildCtx {
  const basePrice = overrides.price ?? p.register.reserveOrAskingPrice ?? 0;
  return {
    p,
    a: p.assumptions,
    o: {
      price: basePrice * (overrides.priceMult ?? 1),
      priceMult: overrides.priceMult ?? 1,
      rateMult: overrides.rateMult ?? 1,
      rentMult: overrides.rentMult ?? 1,
      vacancyAddPct: overrides.vacancyAddPct ?? 0,
      devCostMult: overrides.devCostMult ?? 1,
      delayMonths: overrides.delayMonths ?? 0,
      absorptionMult: overrides.absorptionMult ?? 1,
    },
  };
}

interface Draft {
  months: number;
  flows: number[];
  lines: CostLine[];
  rentalIncome: number;
  exitValue: number;
  revenue: number;
  stabilisedGrossRent: number;
  stabilisedNOI: number;
  formulas: string[];
  missing: string[];
  primaryRate: number;
  breakEvenUnit: string;
  extra?: Record<string, number | string>;
}

function newDraft(months: number): Draft {
  return {
    months,
    flows: new Array(Math.max(1, months) + 1).fill(0),
    lines: [],
    rentalIncome: 0,
    exitValue: 0,
    revenue: 0,
    stabilisedGrossRent: 0,
    stabilisedNOI: 0,
    formulas: [],
    missing: [],
    primaryRate: 0,
    breakEvenUnit: "₹/sq.ft.",
  };
}

/** Adds purchase + acquisition at month 0. */
function addPurchase(d: Draft, c: BuildCtx) {
  d.lines.push({ group: "Purchase", item: "Purchase / Reserve Price", amount: c.o.price, formula: "Input" });
  const acq = acquisitionCostLines(c.o.price, c.a);
  d.lines.push(...acq);
  d.flows[0] -= c.o.price + sumLines(acq);
  if (!c.o.price) d.missing.push("Reserve / asking price");
}

/** Spreads an amount evenly across months [start, end). */
function spread(d: Draft, amount: number, start: number, end: number) {
  const s = Math.max(0, Math.min(start, d.months));
  const e = Math.max(s + 1, Math.min(end, d.months + 1));
  const per = amount / (e - s);
  for (let t = s; t < e; t++) d.flows[t] += per;
}

function addDevelopment(d: Draft, c: BuildCtx, items: { item: string; amount: number; formula: string }[], start: number, end: number) {
  const base = items.reduce((a, i) => a + i.amount, 0) * c.o.devCostMult;
  items.forEach((i) => {
    if (i.amount) d.lines.push({ group: "Development", item: i.item, amount: i.amount * c.o.devCostMult, formula: i.formula + (c.o.devCostMult !== 1 ? ` × ${c.o.devCostMult.toFixed(2)} (scenario)` : "") });
  });
  const contingency = (base * c.a.cost.contingencyPct) / 100;
  if (contingency) d.lines.push({ group: "Development", item: "Contingency", amount: contingency, formula: `Development × ${pct(c.a.cost.contingencyPct)}` });
  spread(d, -(base + contingency), start, end);
  return base + contingency;
}

/** Holding costs (tax/maintenance/insurance + finance) over the period. */
function addHolding(d: Draft, c: BuildCtx, capitalBase: number, months: number) {
  const h = c.a.holding;
  const annual = (c.o.price * h.annualHoldingCostPct) / 100;
  const holding = (annual * months) / 12;
  if (holding) {
    d.lines.push({ group: "Holding", item: "Property tax / maintenance / insurance", amount: holding, formula: `Price × ${pct(h.annualHoldingCostPct)} × ${months} / 12 months` });
    spread(d, -holding, 1, months + 1);
  }
  const loan = (capitalBase * h.loanToCostPct) / 100;
  const interest = (loan * h.financeRatePct * months) / 1200;
  if (interest) {
    d.lines.push({ group: "Holding", item: "Finance cost (interest)", amount: interest, formula: `Loan ${inr(loan)} (${pct(h.loanToCostPct)} LTC) × ${pct(h.financeRatePct)} × ${months} / 12` });
    spread(d, -interest, 1, months + 1);
  }
}

function addSale(d: Draft, c: BuildCtx, grossValue: number, startMonth: number, endMonth: number, label: string) {
  const sellPct = c.a.holding.sellingCostPct;
  const selling = (grossValue * sellPct) / 100;
  d.exitValue += grossValue;
  d.revenue += grossValue;
  spread(d, grossValue, startMonth, endMonth);
  if (selling) {
    d.lines.push({ group: "Selling", item: `Selling costs (${label})`, amount: selling, formula: `Sale value × ${pct(sellPct)}` });
    spread(d, -selling, startMonth, endMonth);
  }
}

/** Monthly rent stream. Returns stabilised year-1 gross rent and NOI. */
function addRent(d: Draft, c: BuildCtx, area: number, ratePerSqftMonth: number, startMonth: number, endMonth: number) {
  const e = c.a.exit;
  const rate = ratePerSqftMonth * c.o.rentMult;
  const vacancy = Math.min(100, Math.max(0, e.vacancyPct + c.o.vacancyAddPct)) / 100;
  let total = 0;
  let opexTotal = 0;
  for (let t = startMonth; t < Math.min(endMonth, d.months + 1); t++) {
    const yearsIn = Math.floor((t - startMonth) / 12);
    const gross = area * rate * Math.pow(1 + e.rentEscalationPct / 100, yearsIn);
    const effective = gross * (1 - vacancy);
    const opex = (effective * e.opexPctOfRent) / 100;
    d.flows[t] += effective - opex;
    total += effective;
    opexTotal += opex;
  }
  d.rentalIncome += total;
  d.revenue += total;
  if (opexTotal) d.lines.push({ group: "Holding", item: "Operating expenses (owner)", amount: opexTotal, formula: `Effective rent × ${pct(e.opexPctOfRent)}` });
  const grossAnnual = area * rate * 12;
  d.stabilisedGrossRent = grossAnnual;
  d.stabilisedNOI = grossAnnual * (1 - vacancy) * (1 - e.opexPctOfRent / 100);
  d.formulas.push(
    `Gross Monthly Rent = ${area.toLocaleString("en-IN")} sq.ft. × ₹${rate.toFixed(2)} = ${inr(area * rate)}`,
    `Gross Annual Rent = Monthly × 12 = ${inr(grossAnnual)}`,
    `Vacancy Loss = Gross × ${(vacancy * 100).toFixed(1)}% = ${inr(grossAnnual * vacancy)}`,
    `NOI = Rent after vacancy − opex (${pct(e.opexPctOfRent)}) = ${inr(d.stabilisedNOI)}`
  );
  return { grossAnnual, noi: d.stabilisedNOI };
}

function capValue(c: BuildCtx, noiAtExit: number) {
  const cap = c.a.exit.exitCapRatePct;
  return cap > 0 ? noiAtExit / (cap / 100) : 0;
}

// ---------- individual strategies ----------

function buildStrategy(key: StrategyKey, c: BuildCtx): Draft {
  const { land, builtUp, saleable } = areas(c.p);
  const a = c.a;
  const h = a.holding;
  const e = a.exit;
  const delay = c.o.delayMonths;

  const basisArea = e.resaleBasis === "land" ? land : e.resaleBasis === "saleable" ? saleable : builtUp;

  switch (key) {
    case "buyResell":
    case "residentialFlip": {
      const isFlip = key === "residentialFlip";
      const renoMonths = isFlip ? h.renovationMonths : 0;
      const months = Math.max(1, Math.round(isFlip ? renoMonths + h.flipSaleMonths + delay : h.holdingYears * 12 + delay));
      const d = newDraft(months);
      addPurchase(d, c);
      let dev = 0;
      if (isFlip) {
        dev = addDevelopment(d, c, [{ item: "Renovation", amount: builtUp * a.cost.renovationPerSqft, formula: `${builtUp} sq.ft. × ₹${a.cost.renovationPerSqft}` }], 1, renoMonths + 1);
      }
      const rate = e.resaleRatePerSqft * c.o.rateMult;
      const exitGross = basisArea * rate * Math.pow(1 + e.annualAppreciationPct / 100, months / 12);
      addHolding(d, c, c.o.price + dev, months);
      addSale(d, c, exitGross, months, months + 1, "exit");
      if (!e.resaleRatePerSqft) d.missing.push("Resale rate (₹/sq.ft.)");
      if (!basisArea) d.missing.push(`${e.resaleBasis} area`);
      d.primaryRate = e.resaleRatePerSqft;
      d.formulas.push(
        `Exit Value = ${basisArea.toLocaleString("en-IN")} sq.ft. × ₹${rate.toFixed(0)} × (1 + ${pct(e.annualAppreciationPct)})^(${months}/12) = ${inr(exitGross)}`
      );
      return d;
    }

    case "buyConvertResell": {
      const months = Math.max(1, Math.round(h.approvalMonths + delay + 3));
      const d = newDraft(months);
      addPurchase(d, c);
      const dev = addDevelopment(
        d,
        c,
        [
          { item: "Conversion / NA & development", amount: a.cost.developmentCost, formula: "Estimate" },
          { item: "Approval / Permission", amount: a.cost.approvalCost, formula: "Estimate" },
        ],
        1,
        h.approvalMonths + 1
      );
      addHolding(d, c, c.o.price + dev, months);
      const rate = e.postConversionRatePerSqft * c.o.rateMult;
      const exitGross = land * rate;
      addSale(d, c, exitGross, months, months + 1, "converted land");
      if (!e.postConversionRatePerSqft) d.missing.push("Post-conversion land rate");
      if (!land) d.missing.push("Land area");
      d.primaryRate = e.postConversionRatePerSqft;
      d.formulas.push(`Exit Value = ${land.toLocaleString("en-IN")} sq.ft. land × ₹${rate.toFixed(0)} (post-conversion) = ${inr(exitGross)}`);
      return d;
    }

    case "plotHold": {
      const months = Math.max(12, Math.round(h.holdingYears * 12 + delay));
      const d = newDraft(months);
      addPurchase(d, c);
      addHolding(d, c, c.o.price, months);
      const rate = e.landRatePerSqft * c.o.rateMult;
      const exitGross = land * rate * Math.pow(1 + e.annualAppreciationPct / 100, months / 12);
      addSale(d, c, exitGross, months, months + 1, "land exit");
      if (!e.landRatePerSqft) d.missing.push("Land rate (₹/sq.ft.)");
      if (!land) d.missing.push("Land area");
      d.primaryRate = e.landRatePerSqft;
      d.formulas.push(`Exit Value = ${land.toLocaleString("en-IN")} sq.ft. × ₹${rate.toFixed(0)} × (1 + ${pct(e.annualAppreciationPct)})^(${months}/12) = ${inr(exitGross)}`);
      return d;
    }

    case "shedLease":
    case "commercialLease":
    case "renovateLease":
    case "mixed": {
      const reno = key === "renovateLease";
      const renoMonths = reno ? h.renovationMonths : 0;
      const leaseStart = 1 + renoMonths + e.leaseUpMonths + delay;
      const months = Math.max(leaseStart + 12, Math.round(h.holdingYears * 12 + renoMonths + delay));
      const d = newDraft(months);
      d.breakEvenUnit = "₹/sq.ft./month";
      addPurchase(d, c);
      let dev = 0;
      if (reno) {
        dev = addDevelopment(d, c, [{ item: "Renovation", amount: builtUp * a.cost.renovationPerSqft, formula: `${builtUp} sq.ft. × ₹${a.cost.renovationPerSqft}` }], 1, renoMonths + 1);
      }
      const rent = reno ? e.renovatedRentPerSqftMonth || e.rentPerSqftMonth : e.rentPerSqftMonth;
      addRent(d, c, builtUp, rent, leaseStart, months);
      addHolding(d, c, c.o.price + dev, months);
      const yearsLeased = Math.max(0, (months - leaseStart) / 12);
      const noiAtExit = d.stabilisedNOI * Math.pow(1 + e.rentEscalationPct / 100, Math.floor(yearsLeased));
      let exitGross: number;
      if (key === "mixed") {
        exitGross = basisArea * e.resaleRatePerSqft * c.o.rateMult * Math.pow(1 + e.annualAppreciationPct / 100, months / 12);
        d.formulas.push(`Exit (sale) = ${basisArea.toLocaleString("en-IN")} sq.ft. × resale ₹${(e.resaleRatePerSqft * c.o.rateMult).toFixed(0)} × appreciation = ${inr(exitGross)}`);
        if (!e.resaleRatePerSqft) d.missing.push("Resale rate (₹/sq.ft.)");
      } else {
        exitGross = capValue(c, noiAtExit) * c.o.rateMult;
        d.formulas.push(`Exit (capitalised) = NOI at exit ${inr(noiAtExit)} ÷ cap rate ${pct(e.exitCapRatePct)} = ${inr(exitGross)}`);
      }
      addSale(d, c, exitGross, months, months + 1, "exit");
      if (!rent) d.missing.push(reno ? "Renovated rent (₹/sq.ft./month)" : "Market rent (₹/sq.ft./month)");
      if (!builtUp) d.missing.push("Built-up area");
      d.primaryRate = rent;
      return d;
    }

    case "buildShedLease":
    case "buildSell": {
      const builtArea = land * e.newBuildCoverage;
      const approval = h.approvalMonths;
      const build = h.constructionMonths;
      const completion = 1 + approval + build + delay;
      const sell = key === "buildSell";
      const absorption = Math.max(1, Math.round(a.plotting.absorptionMonths * c.o.absorptionMult));
      const months = sell ? completion + absorption : Math.max(completion + e.leaseUpMonths + 12, Math.round(h.holdingYears * 12 + completion));
      const d = newDraft(months);
      if (!sell) d.breakEvenUnit = "₹/sq.ft./month";
      addPurchase(d, c);
      const approvals = addDevelopment(d, c, [{ item: "Approval / Permission", amount: a.cost.approvalCost, formula: "Estimate" }], 1, approval + 1);
      const dev = addDevelopment(
        d,
        c,
        [
          { item: "Demolition", amount: a.cost.demolition, formula: "If required" },
          { item: "Development / site works", amount: a.cost.developmentCost, formula: "Estimate" },
          { item: "Infrastructure", amount: land * a.cost.infrastructurePerSqft, formula: `${land} sq.ft. land × ₹${a.cost.infrastructurePerSqft}` },
          { item: "Construction", amount: builtArea * a.cost.constructionPerSqft, formula: `${Math.round(builtArea)} sq.ft. (land × ${e.newBuildCoverage}) × ₹${a.cost.constructionPerSqft}` },
        ],
        approval + 1,
        completion
      );
      addHolding(d, c, c.o.price + dev + approvals, months);
      if (sell) {
        const rate = e.newBuildSaleRatePerSqft * c.o.rateMult;
        const gross = builtArea * rate;
        addSale(d, c, gross, completion, months + 1, "unit sales");
        d.formulas.push(`Sales Revenue = ${Math.round(builtArea).toLocaleString("en-IN")} sq.ft. × ₹${rate.toFixed(0)} = ${inr(gross)}, absorbed over ${absorption} months`);
        if (!e.newBuildSaleRatePerSqft) d.missing.push("New-build sale rate");
        d.primaryRate = e.newBuildSaleRatePerSqft;
      } else {
        const leaseStart = completion + e.leaseUpMonths;
        addRent(d, c, builtArea, e.newBuildRentPerSqftMonth, leaseStart, months);
        const yearsLeased = Math.max(0, (months - leaseStart) / 12);
        const noiAtExit = d.stabilisedNOI * Math.pow(1 + e.rentEscalationPct / 100, Math.floor(yearsLeased));
        const exitGross = capValue(c, noiAtExit) * c.o.rateMult;
        addSale(d, c, exitGross, months, months + 1, "exit");
        d.formulas.push(`Exit (capitalised) = NOI ${inr(noiAtExit)} ÷ ${pct(e.exitCapRatePct)} = ${inr(exitGross)}`);
        if (!e.newBuildRentPerSqftMonth) d.missing.push("New-build rent (₹/sq.ft./month)");
        d.primaryRate = e.newBuildRentPerSqftMonth;
      }
      if (!land) d.missing.push("Land area");
      if (!a.cost.constructionPerSqft) d.missing.push("Construction rate (₹/sq.ft.)");
      d.formulas.unshift(`Timeline: approvals ${approval}m + construction ${build}m${delay ? ` + delay ${delay}m` : ""} → completion month ${completion}`);
      d.extra = { builtArea: Math.round(builtArea) };
      return d;
    }

    case "plotting": {
      const pl = a.plotting;
      const deductPct = pl.openSpacePct + pl.amenityPct + pl.roadPct + pl.otherDeductionPct;
      const net = land * Math.max(0, 1 - deductPct / 100);
      const plan = plotMix(net, pl.plotSizes);
      const approval = h.approvalMonths + delay;
      const devEnd = approval + 6;
      const absorption = Math.max(1, Math.round(pl.absorptionMonths * c.o.absorptionMult));
      const salesStart = approval + 3;
      const months = salesStart + absorption;
      const d = newDraft(months);
      addPurchase(d, c);
      const appr = addDevelopment(d, c, [{ item: "Layout approval", amount: pl.layoutApprovalCost + a.cost.approvalCost, formula: "Estimate" }], 1, approval + 1);
      const dev = addDevelopment(
        d,
        c,
        [
          { item: "Infrastructure (roads, drainage, utilities)", amount: land * a.cost.infrastructurePerSqft, formula: `${land} sq.ft. × ₹${a.cost.infrastructurePerSqft}` },
          { item: "Development / conversion", amount: a.cost.developmentCost, formula: "Estimate" },
        ],
        approval + 1,
        devEnd + 1
      );
      addHolding(d, c, c.o.price + dev + appr, months);
      const rate = pl.plotSaleRatePerSqft * c.o.rateMult;
      const gross = plan.soldArea * rate;
      d.exitValue += gross;
      d.revenue += gross;
      spread(d, gross, salesStart, months + 1);
      const mkt = (gross * (pl.marketingPct + h.sellingCostPct)) / 100;
      if (mkt) {
        d.lines.push({ group: "Selling", item: "Marketing & brokerage", amount: mkt, formula: `Revenue × (${pct(pl.marketingPct)} + ${pct(h.sellingCostPct)})` });
        spread(d, -mkt, salesStart, months + 1);
      }
      d.formulas.push(
        `Net Saleable Area = ${land.toLocaleString("en-IN")} × (1 − ${deductPct}% deductions) = ${Math.round(net).toLocaleString("en-IN")} sq.ft.`,
        `Plot mix: ${plan.rows.map((r) => `${r.count} × ${r.sizeSqft} sq.ft.`).join(", ")} (remainder ${Math.round(plan.remainder)} sq.ft. unallocated)`,
        `Total Sales Revenue = ${Math.round(plan.soldArea).toLocaleString("en-IN")} sq.ft. × ₹${rate.toFixed(0)} = ${inr(gross)}, absorbed over ${absorption} months`
      );
      if (!pl.plotSaleRatePerSqft) d.missing.push("Plot selling rate");
      if (!land) d.missing.push("Land area");
      d.primaryRate = pl.plotSaleRatePerSqft;
      d.extra = { netSaleableArea: Math.round(net), plotCount: plan.totalCount, unallocatedSqft: Math.round(plan.remainder) };
      return d;
    }
  }
}

export interface PlotPlan {
  rows: { sizeSqft: number; count: number; area: number }[];
  totalCount: number;
  soldArea: number;
  remainder: number;
}

/** Allocates net saleable area across the plot-size mix; leftover is re-filled with the smallest plot that fits. */
export function plotMix(netArea: number, sizes: { sizeSqft: number; sharePct: number }[]): PlotPlan {
  const valid = sizes.filter((s) => s.sizeSqft > 0 && s.sharePct > 0);
  const shareTotal = valid.reduce((a, s) => a + s.sharePct, 0) || 1;
  const rows = valid.map((s) => {
    const alloc = (netArea * s.sharePct) / shareTotal;
    const count = Math.floor(alloc / s.sizeSqft);
    return { sizeSqft: s.sizeSqft, count, area: count * s.sizeSqft };
  });
  let used = rows.reduce((a, r) => a + r.area, 0);
  let remainder = netArea - used;
  const smallest = [...rows].sort((x, y) => x.sizeSqft - y.sizeSqft)[0];
  if (smallest && remainder >= smallest.sizeSqft) {
    const extra = Math.floor(remainder / smallest.sizeSqft);
    smallest.count += extra;
    smallest.area += extra * smallest.sizeSqft;
    used += extra * smallest.sizeSqft;
    remainder = netArea - used;
  }
  return { rows, totalCount: rows.reduce((a, r) => a + r.count, 0), soldArea: used, remainder };
}

function riskForStrategy(p: Prospect, key: StrategyKey): RiskRating {
  const relevant = STRATEGY_INFO[key].risks;
  const ratings = p.risks.filter((r) => relevant.includes(r.category)).map((r) => r.rating);
  if (ratings.includes("High")) return "High";
  if (ratings.filter((r) => r === "Medium").length >= 2) return "Medium";
  return ratings.includes("Medium") ? "Medium" : "Low";
}

function finalise(key: StrategyKey, p: Prospect, d: Draft, c: BuildCtx): StrategyResult {
  const purchase = sumLines(d.lines, "Purchase");
  const acquisition = sumLines(d.lines, "Acquisition");
  const development = sumLines(d.lines, "Development");
  const holding = sumLines(d.lines, "Holding");
  const selling = sumLines(d.lines, "Selling");
  const totalInvestment = purchase + acquisition + development + holding + selling;
  const capital = purchase + acquisition + development;
  const netProfit = d.revenue - totalInvestment;
  const grossProfit = d.revenue - capital;
  const monthlyDisc = Math.pow(1 + c.a.holding.discountRatePct / 100, 1 / 12) - 1;
  const formulas = [
    `Total Investment = Purchase ${inr(purchase)} + Acquisition ${inr(acquisition)} + Development ${inr(development)} + Holding ${inr(holding)} + Selling ${inr(selling)} = ${inr(totalInvestment)}`,
    ...d.formulas,
    `Net Profit = Revenue ${inr(d.revenue)} − Total Investment = ${inr(netProfit)}`,
    `ROI = Net Profit ÷ Total Investment × 100 = ${totalInvestment ? ((netProfit / totalInvestment) * 100).toFixed(1) : "—"}%`,
    `IRR = monthly IRR of period cash flows, annualised as (1 + r)^12 − 1`,
  ];
  if (d.stabilisedGrossRent) {
    formulas.push(
      `Gross Rental Yield = Annual Gross Rent ÷ Capital Deployed ${inr(capital)} × 100`,
      `Net Rental Yield = Annual NOI ÷ Capital Deployed × 100`
    );
  }
  return {
    key,
    name: STRATEGY_INFO[key].name,
    description: STRATEGY_INFO[key].description,
    applicable: d.missing.length === 0,
    missingInputs: Array.from(new Set(d.missing)),
    periodMonths: d.months,
    costLines: d.lines,
    purchasePrice: purchase,
    acquisitionCosts: acquisition,
    developmentCosts: development,
    holdingCosts: holding,
    sellingCosts: selling,
    totalInvestment,
    capitalDeployed: capital,
    revenue: d.revenue,
    rentalIncome: d.rentalIncome,
    exitValue: d.exitValue,
    grossProfit,
    netProfit,
    roiPct: totalInvestment ? (netProfit / totalInvestment) * 100 : 0,
    irrPct: irrAnnual(d.flows),
    npv: npv(monthlyDisc, d.flows),
    paybackMonths: paybackMonths(d.flows),
    grossYieldPct: d.stabilisedGrossRent && capital ? (d.stabilisedGrossRent / capital) * 100 : null,
    netYieldPct: d.stabilisedNOI && capital ? (d.stabilisedNOI / capital) * 100 : null,
    breakEvenRate: null,
    breakEvenUnit: d.breakEvenUnit,
    primaryRate: d.primaryRate,
    monthlyCashflows: d.flows,
    yearly: toYearly(d.flows),
    formulas,
    risk: riskForStrategy(p, key),
    extra: d.extra,
  };
}

function profitOf(key: StrategyKey, p: Prospect, o: Overrides): { profit: number; total: number } {
  const c = ctx(p, o);
  const d = buildStrategy(key, c);
  const r = finalise(key, p, d, c);
  return { profit: r.netProfit, total: r.totalInvestment };
}

export function runStrategy(key: StrategyKey, p: Prospect, overrides: Overrides = {}, withBreakEven = true): StrategyResult {
  const c = ctx(p, overrides);
  const d = buildStrategy(key, c);
  const r = finalise(key, p, d, c);
  if (withBreakEven && r.applicable && r.primaryRate > 0) {
    // break-even rate multiplier m such that net profit = 0
    const f = (m: number) => profitOf(key, p, { ...overrides, rateMult: m, rentMult: m }).profit;
    let lo = 0;
    let hi = 5;
    if (f(lo) <= 0 && f(hi) >= 0) {
      for (let i = 0; i < 60; i++) {
        const mid = (lo + hi) / 2;
        if (f(mid) >= 0) hi = mid;
        else lo = mid;
      }
      r.breakEvenRate = r.primaryRate * hi;
      r.formulas.push(`Break-even rate = rate at which Net Profit = 0 → ${r.breakEvenRate.toFixed(r.breakEvenUnit.includes("month") ? 2 : 0)} ${r.breakEvenUnit}`);
    }
  }
  return r;
}

export function runAllStrategies(p: Prospect, overrides: Overrides = {}): StrategyResult[] {
  return p.enabledStrategies.map((k) => runStrategy(k, p, overrides));
}

// ---------- SOP §7 ranking ----------

const RISK_PENALTY: Record<RiskRating, number> = { Low: 0, Medium: 3, High: 8 };

export function rankStrategies(results: StrategyResult[]): (StrategyResult & { rank: number | null; score: number | null })[] {
  const scored = results.map((r) => ({
    ...r,
    score: r.applicable ? (r.irrPct ?? r.roiPct / Math.max(1, r.periodMonths / 12)) - RISK_PENALTY[r.risk] : null,
  }));
  const ordered = scored.filter((r) => r.score !== null).sort((a, b) => (b.score as number) - (a.score as number));
  return scored.map((r) => ({ ...r, rank: r.score === null ? null : ordered.indexOf(r) + 1 }));
}

// ---------- SOP §11 acquisition ceiling ----------

export interface CeilingResult {
  key: StrategyKey;
  name: string;
  expectedExitValue: number;
  costsExcludingPurchase: number;
  requiredProfit: number;
  maxPurchasePrice: number | null;
  formula: string;
}

/** Solves purchase price P such that Net Profit = requiredProfit% × Total Investment. */
export function acquisitionCeiling(key: StrategyKey, p: Prospect, overrides: Overrides = {}): CeilingResult {
  const req = p.assumptions.holding.requiredProfitPct / 100;
  const g = (price: number) => {
    const { profit, total } = profitOf(key, p, { ...overrides, price, priceMult: 1 });
    return profit - req * total;
  };
  let lo = 0;
  let hi = Math.max(1e6, (p.register.reserveOrAskingPrice || 1e6) * 20);
  let max: number | null = null;
  if (g(lo) > 0) {
    if (g(hi) > 0) max = hi;
    else {
      for (let i = 0; i < 80; i++) {
        const mid = (lo + hi) / 2;
        if (g(mid) > 0) lo = mid;
        else hi = mid;
      }
      max = lo;
    }
  }
  const at = runStrategy(key, p, { ...overrides, price: max ?? 0, priceMult: 1 }, false);
  const costsExcl = at.totalInvestment - at.purchasePrice;
  return {
    key,
    name: STRATEGY_INFO[key].name,
    expectedExitValue: at.revenue,
    costsExcludingPurchase: costsExcl,
    requiredProfit: req * at.totalInvestment,
    maxPurchasePrice: max,
    formula: `Max Price = Exit Value ${inr(at.revenue)} − Costs excl. purchase ${inr(costsExcl)} − Required Profit (${pct(p.assumptions.holding.requiredProfitPct)} of total) ${inr(req * at.totalInvestment)}`,
  };
}

// ---------- SOP §10 scenarios & sensitivity ----------

export const SCENARIOS: { name: "Conservative" | "Base Case" | "Optimistic"; o: Overrides; notes: string }[] = [
  { name: "Conservative", o: { priceMult: 1.1, rateMult: 0.9, rentMult: 0.9, vacancyAddPct: 10, devCostMult: 1.1, delayMonths: 6, absorptionMult: 1.5 }, notes: "Price +10%, rates/rent −10%, vacancy +10pp, dev cost +10%, 6-month delay, absorption 1.5× slower" },
  { name: "Base Case", o: {}, notes: "Expected assumptions as entered" },
  { name: "Optimistic", o: { priceMult: 0.95, rateMult: 1.1, rentMult: 1.1, vacancyAddPct: -5, devCostMult: 0.95, delayMonths: -2, absorptionMult: 0.8 }, notes: "Price −5% negotiated, rates/rent +10%, vacancy −5pp, dev cost −5%, 2 months faster, faster absorption" },
];

export function runScenarios(key: StrategyKey, p: Prospect) {
  return SCENARIOS.map((s) => {
    const r = runStrategy(key, p, s.o, false);
    return { name: s.name, notes: s.notes, profit: r.netProfit, roiPct: r.roiPct, irrPct: r.irrPct, paybackMonths: r.paybackMonths, totalInvestment: r.totalInvestment, revenue: r.revenue };
  });
}

export interface SensitivityRow {
  variable: string;
  change: string;
  profit: number;
  roiPct: number;
  irrPct: number | null;
  deltaProfit: number;
}

export function runSensitivity(key: StrategyKey, p: Prospect): SensitivityRow[] {
  const base = runStrategy(key, p, {}, false);
  const tests: { variable: string; change: string; o: Overrides }[] = [
    ...[5, 10, 15].map((x) => ({ variable: "Selling rate", change: `−${x}%`, o: { rateMult: 1 - x / 100 } })),
    ...[5, 10, 15].map((x) => ({ variable: "Acquisition price", change: `+${x}%`, o: { priceMult: 1 + x / 100 } })),
    ...[5, 10, 15].map((x) => ({ variable: "Development cost", change: `+${x}%`, o: { devCostMult: 1 + x / 100 } })),
    { variable: "Rental rate", change: "−10%", o: { rentMult: 0.9 } },
    { variable: "Occupancy", change: "−10pp", o: { vacancyAddPct: 10 } },
    { variable: "Approval / completion delay", change: "+6 months", o: { delayMonths: 6 } },
    { variable: "Approval / completion delay", change: "+12 months", o: { delayMonths: 12 } },
    { variable: "Sales absorption / lease-up", change: "50% slower", o: { absorptionMult: 1.5 } },
  ];
  return tests.map((t) => {
    const r = runStrategy(key, p, t.o, false);
    return { variable: t.variable, change: t.change, profit: r.netProfit, roiPct: r.roiPct, irrPct: r.irrPct, deltaProfit: r.netProfit - base.netProfit };
  });
}

export function topSensitivityDrivers(rows: SensitivityRow[], n = 3): string[] {
  const byVar = new Map<string, number>();
  rows.forEach((r) => byVar.set(r.variable, Math.max(byVar.get(r.variable) || 0, Math.abs(r.deltaProfit))));
  return [...byVar.entries()].sort((a, b) => b[1] - a[1]).filter(([, v]) => v > 0).slice(0, n).map(([k]) => k);
}

// ---------- SOP §5.4 valuation & §11 price recommendation ----------

export function valuationConclusion(p: Prospect) {
  const { land, builtUp, saleable } = areas(p);
  const e = p.assumptions.exit;
  const basisArea = e.resaleBasis === "land" ? land : e.resaleBasis === "saleable" ? saleable : builtUp;
  const resale = basisArea * e.resaleRatePerSqft;
  const landValue = land * e.landRatePerSqft;
  const marketValue = Math.max(resale, landValue);
  const annualRent = builtUp * e.rentPerSqftMonth * 12;
  return {
    currentMarketValue: marketValue,
    conservativeValue: marketValue * 0.9,
    baseValue: marketValue,
    optimisticValue: marketValue * 1.1,
    expectedResaleRate: e.resaleRatePerSqft,
    rentalValueAnnual: annualRent,
    basis: resale >= landValue ? `${basisArea.toLocaleString("en-IN")} sq.ft. (${e.resaleBasis}) × ₹${e.resaleRatePerSqft}` : `${land.toLocaleString("en-IN")} sq.ft. land × ₹${e.landRatePerSqft}`,
  };
}

export interface PriceRecommendation {
  reserveOrAsking: number;
  estimatedMarketValue: number;
  recommendedOffer: number | null;
  maximumAcquisitionPrice: number | null;
  negotiationLow: number | null;
  negotiationHigh: number | null;
  walkAwayPrice: number | null;
  note: string;
}

export function priceRecommendation(p: Prospect, ceilingForRecommended: number | null): PriceRecommendation {
  const ask = p.register.reserveOrAskingPrice || 0;
  const mv = valuationConclusion(p).currentMarketValue;
  if (ceilingForRecommended === null || ceilingForRecommended <= 0) {
    return { reserveOrAsking: ask, estimatedMarketValue: mv, recommendedOffer: null, maximumAcquisitionPrice: null, negotiationLow: null, negotiationHigh: null, walkAwayPrice: null, note: "No strategy meets the required profit at any positive price — do not bid." };
  }
  const ceiling = ceilingForRecommended;
  if (p.register.priceIsReserve) {
    if (ask > ceiling) {
      return { reserveOrAsking: ask, estimatedMarketValue: mv, recommendedOffer: null, maximumAcquisitionPrice: ceiling, negotiationLow: null, negotiationHigh: null, walkAwayPrice: ceiling, note: "Reserve price exceeds the acquisition ceiling — do not bid unless reserve is reduced in a later round." };
    }
    return { reserveOrAsking: ask, estimatedMarketValue: mv, recommendedOffer: ask, maximumAcquisitionPrice: ceiling, negotiationLow: ask, negotiationHigh: ceiling * 0.95, walkAwayPrice: ceiling, note: "Auction: bid opens at reserve; increment within range; stop at walk-away price." };
  }
  const offer = Math.min(ask || ceiling, ceiling) * 0.85;
  return { reserveOrAsking: ask, estimatedMarketValue: mv, recommendedOffer: offer, maximumAcquisitionPrice: ceiling, negotiationLow: offer, negotiationHigh: ceiling, walkAwayPrice: ceiling, note: ask > ceiling ? "Asking price exceeds ceiling — negotiate down or walk away." : "Open ~15% below the lower of asking and ceiling." };
}

// ---------- SOP §13 decision framework ----------

export interface DecisionSuggestion {
  decision: FinalDecision;
  rationale: string[];
  escalations: string[];
}

const CRITICAL_LEGAL = ["Title", "Ownership", "Encumbrances", "Litigation", "Transfer Restrictions", "Possession", "Land Use / Zoning", "Approvals"];

export function suggestDecision(p: Prospect, best: StrategyResult | undefined, ceiling: number | null): DecisionSuggestion {
  const rationale: string[] = [];
  const escalations: string[] = [];
  ["Title", "Possession", "Access", "Development", "Legal"].forEach((cat) => {
    const r = p.risks.find((x) => x.category === cat);
    if (r?.rating === "High") escalations.push(`High ${cat} risk${r.comments ? `: ${r.comments}` : ""}`);
  });
  p.legalDD.filter((d) => d.status === "Issue" && CRITICAL_LEGAL.includes(d.check)).forEach((d) => escalations.push(`Legal DD issue — ${d.check}${d.note ? `: ${d.note}` : ""}`));
  p.technicalDD.filter((d) => d.status === "Issue" && ["Access", "Development Feasibility", "Environmental"].includes(d.check)).forEach((d) => escalations.push(`Technical DD issue — ${d.check}${d.note ? `: ${d.note}` : ""}`));

  if (p.screeningDecision === "Reject") return { decision: "REJECT", rationale: ["Rejected at initial screening."], escalations };
  if (!best || !best.applicable) return { decision: "HOLD", rationale: ["No strategy can be evaluated yet — required market inputs are missing."], escalations };

  const price = p.register.reserveOrAskingPrice;
  const req = p.assumptions.holding.requiredProfitPct;
  const pendingCritical = p.legalDD.filter((d) => d.status === "Pending" && CRITICAL_LEGAL.includes(d.check)).length;
  rationale.push(`Best strategy: ${best.name} — ROI ${best.roiPct.toFixed(1)}%, IRR ${best.irrPct?.toFixed(1) ?? "—"}%, risk ${best.risk}.`);
  if (ceiling !== null) rationale.push(`Acquisition ceiling ${inr(ceiling)} vs price ${inr(price)}.`);

  if (ceiling === null || ceiling <= 0 || best.netProfit <= 0) return { decision: "REJECT", rationale: [...rationale, "Returns are negative at any positive purchase price."], escalations };
  if (escalations.length && best.risk === "High") return { decision: "HOLD", rationale: [...rationale, "High-risk items must be resolved before recommending acquisition."], escalations };
  if (price > ceiling) {
    return price > ceiling * 1.25
      ? { decision: "REJECT", rationale: [...rationale, "Price is more than 25% above the ceiling."], escalations }
      : { decision: "NEGOTIATE", rationale: [...rationale, "Price exceeds the ceiling — negotiate within the approved range."], escalations };
  }
  if (best.roiPct < req) return { decision: "NEGOTIATE", rationale: [...rationale, `ROI below the required ${req}% at current price.`], escalations };
  if (escalations.length || pendingCritical > 0) {
    return { decision: "BUY SUBJECT TO CONDITIONS", rationale: [...rationale, `${pendingCritical} critical legal checks pending${escalations.length ? ` and ${escalations.length} escalation(s)` : ""}.`], escalations };
  }
  return { decision: "BUY / PROCEED", rationale: [...rationale, "Returns exceed the hurdle, price is within ceiling and due diligence is clear."], escalations };
}

/** One call that produces everything the report needs. */
export function analyseProspect(p: Prospect) {
  const ranked = rankStrategies(runAllStrategies(p));
  const applicable = ranked.filter((r) => r.applicable && r.rank !== null).sort((a, b) => (a.rank as number) - (b.rank as number));
  const recommendedKey = (p.recommendedStrategy || applicable[0]?.key) as StrategyKey | undefined;
  const recommended = ranked.find((r) => r.key === recommendedKey);
  const ceilings = ranked.filter((r) => r.applicable).map((r) => acquisitionCeiling(r.key, p));
  const recCeiling = ceilings.find((c) => c.key === recommendedKey)?.maxPurchasePrice ?? null;
  const scenarios = recommendedKey && recommended?.applicable ? runScenarios(recommendedKey, p) : [];
  const sensitivity = recommendedKey && recommended?.applicable ? runSensitivity(recommendedKey, p) : [];
  return {
    ranked,
    recommended,
    ceilings,
    scenarios,
    sensitivity,
    drivers: topSensitivityDrivers(sensitivity),
    valuation: valuationConclusion(p),
    price: priceRecommendation(p, recCeiling),
    decision: suggestDecision(p, recommended, recCeiling),
  };
}

export type ProspectAnalysis = ReturnType<typeof analyseProspect>;
