// BrickFour SOP — Auction & Property Prospect Analysis data model.
// Every section of the SOP (sections 2–17) maps to a field group below.

export type ProspectPropertyType = "Industrial" | "Commercial" | "Residential" | "Land" | "Mixed";

export type ProspectSourceCategory =
  | "Bank / Financial Institution Auction"
  | "SARFAESI Auction"
  | "Auction Portal"
  | "Government / Authority Auction"
  | "Industrial Authority (MIDC etc.)"
  | "Direct Owner"
  | "Broker"
  | "Developer / Distressed Inventory"
  | "Land Aggregation";

export const SOURCE_CATEGORIES: ProspectSourceCategory[] = [
  "Bank / Financial Institution Auction",
  "SARFAESI Auction",
  "Auction Portal",
  "Government / Authority Auction",
  "Industrial Authority (MIDC etc.)",
  "Direct Owner",
  "Broker",
  "Developer / Distressed Inventory",
  "Land Aggregation",
];

// SOP §17 — Prospect tracker statuses
export type ProspectStatus =
  | "NEW"
  | "SCREENING"
  | "RESEARCH"
  | "SHORTLISTED"
  | "SITE VISIT PENDING"
  | "DUE DILIGENCE"
  | "NEGOTIATION"
  | "APPROVAL"
  | "ACTIVE ACQUISITION"
  | "HOLD"
  | "REJECTED"
  | "CLOSED";

export const STATUS_META: Record<ProspectStatus, { meaning: string; nextAction: string }> = {
  NEW: { meaning: "Prospect sourced but not screened.", nextAction: "Complete initial screening." },
  SCREENING: { meaning: "Initial criteria being checked.", nextAction: "Finalize proceed / hold / reject." },
  RESEARCH: { meaning: "Detailed research in progress.", nextAction: "Complete market and location research." },
  SHORTLISTED: { meaning: "Prospect appears suitable.", nextAction: "Complete due diligence and financial analysis." },
  "SITE VISIT PENDING": { meaning: "Physical inspection required.", nextAction: "Schedule and record site visit." },
  "DUE DILIGENCE": { meaning: "Legal / technical checks underway.", nextAction: "Resolve / assess outstanding issues." },
  NEGOTIATION: { meaning: "Price and terms under discussion.", nextAction: "Compare offer with acquisition ceiling." },
  APPROVAL: { meaning: "Awaiting internal investment decision.", nextAction: "Prepare approval summary." },
  "ACTIVE ACQUISITION": { meaning: "Acquisition execution underway.", nextAction: "Track payments, documents and milestones." },
  HOLD: { meaning: "Temporarily paused.", nextAction: "Set reason and review date." },
  REJECTED: { meaning: "Opportunity closed without proceeding.", nextAction: "Record reason." },
  CLOSED: { meaning: "Completed / final status.", nextAction: "Archive documents and outcome." },
};

export const ALL_STATUSES = Object.keys(STATUS_META) as ProspectStatus[];

export type PossessionStatus = "Physical" | "Symbolic" | "Vacant" | "Occupied" | "Unknown";

// SOP §2 — Initial prospect register mandatory fields
export interface ProspectRegister {
  prospectId: string;
  dateIdentified: string;
  sourceCategory: ProspectSourceCategory;
  sourceDetail: string; // portal / bank / broker name
  sourceUrl: string;
  listingReference: string;
  dateAccessed: string;
  name: string;
  propertyType: ProspectPropertyType;
  village: string;
  taluka: string;
  district: string;
  state: string;
  mapsLink: string;
  latitude: string;
  longitude: string;
  coordinatesVerified: boolean;
  surveyGatPlotNo: string;
  landAreaSqft: number;
  builtUpAreaSqft: number;
  carpetAreaSqft: number;
  saleableAreaSqft: number;
  reserveOrAskingPrice: number;
  priceIsReserve: boolean; // true = auction reserve, false = asking
  auctionDate: string;
  emd: number;
  lender: string;
  auctionReference: string;
  auctionTerms: string;
  possessionStatus: PossessionStatus;
  investmentBudget: number;
  preferredStrategy: string;
  // Broker / owner extras (SOP §2 source table)
  contactName: string;
  contactPhone: string;
  negotiationStatus: string;
  sourceReliability: "" | "High" | "Medium" | "Low";
}

// SOP §3 — Initial screening
export type ScreeningOutcome = "" | "Pass" | "Hold" | "Reject";
export interface ScreeningItem {
  parameter: string;
  question: string;
  outcome: ScreeningOutcome;
  note: string;
}
export type ScreeningDecision = "" | "Proceed" | "Hold" | "Reject";

// SOP §4 — Location verification checks
export interface LocationCheck {
  check: string;
  requiredWork: string;
  finding: string;
  evidence: string;
  verified: boolean;
}

// SOP §5 — Rate benchmarks with mandatory classification labels
export type RateClassification =
  | "Government rate (RR/ASR)"
  | "Asking rate"
  | "Resale estimate"
  | "Verified transaction"
  | "Authority rate"
  | "Broker quote"
  | "Auction reserve / outcome"
  | "Analyst estimate"
  | "Rental asking rate";

export const RATE_CLASSIFICATIONS: RateClassification[] = [
  "Government rate (RR/ASR)",
  "Asking rate",
  "Resale estimate",
  "Verified transaction",
  "Authority rate",
  "Broker quote",
  "Auction reserve / outcome",
  "Analyst estimate",
  "Rental asking rate",
];

export interface RateBenchmark {
  id: string;
  description: string;
  classification: RateClassification;
  rate: number;
  unit: string; // e.g. "₹/sq.ft.", "₹/sq.ft./month", "₹/acre"
  source: string;
  sourceUrl: string;
  dateAccessed: string;
}

export interface ComparableProperty {
  id: string;
  name: string;
  location: string;
  type: string;
  area: string;
  price: string;
  ratePerSqft: number;
  classification: RateClassification;
  source: string;
  sourceUrl: string;
}

export interface BuildingDetails {
  constructionType: string;
  age: string;
  condition: "" | "Good" | "Average" | "Poor" | "Requires inspection";
  renovationRequired: string;
  replacementCostPerSqft: number;
  potentialUse: string;
  rentalPotential: string;
}

export interface RentalResearch {
  marketRentPerSqftMonth: number;
  demand: string;
  vacancyPct: number;
  escalationPct: number;
  securityDepositMonths: number;
  leasePeriodYears: number;
  tenantProfile: string;
}

// SOP §6 — DD checklists & risk
export type DDStatus = "Pending" | "Clear" | "Issue";
export interface DDItem {
  check: string;
  requiredReview: string;
  status: DDStatus;
  note: string;
}
export type RiskRating = "Low" | "Medium" | "High";
export interface RiskItem {
  category: string;
  rating: RiskRating;
  comments: string;
}

// SOP §8 — Acquisition cost components (all editable)
export interface CostAssumptions {
  stampDutyPct: number;
  registrationPct: number;
  registrationCap: number; // 0 = no cap
  transferFee: number;
  gstPct: number; // applied on purchase price where applicable
  legalCharges: number;
  dueDiligence: number;
  brokeragePct: number;
  auctionProcessing: number;
  lenderCharges: number;
  outstandingDues: number;
  possessionCost: number;
  renovationPerSqft: number;
  demolition: number;
  developmentCost: number; // conversion / NA / misc development
  infrastructurePerSqft: number; // on land area for plotting
  constructionPerSqft: number;
  approvalCost: number;
  contingencyPct: number; // on development + construction + renovation
}

export interface HoldingAssumptions {
  holdingYears: number; // for buy & resell / hold
  constructionMonths: number;
  renovationMonths: number;
  flipSaleMonths: number; // months to sell after renovation (residential flip)
  approvalMonths: number;
  annualHoldingCostPct: number; // property tax, maintenance, insurance as % of purchase
  financeRatePct: number; // cost of capital on debt
  loanToCostPct: number; // 0 = all equity
  discountRatePct: number; // hurdle for NPV
  sellingCostPct: number; // marketing + brokerage on exit
  requiredProfitPct: number; // minimum profit on total cost for acquisition ceiling
}

export interface ExitAssumptions {
  resaleRatePerSqft: number; // as-is resale rate (on land or built-up depending on type)
  resaleBasis: "land" | "builtUp" | "saleable";
  landRatePerSqft: number; // current land rate (as-is)
  postConversionRatePerSqft: number; // land rate after NA / conversion
  annualAppreciationPct: number;
  newBuildSaleRatePerSqft: number; // for build & sell
  rentPerSqftMonth: number; // as-is
  renovatedRentPerSqftMonth: number;
  newBuildRentPerSqftMonth: number;
  vacancyPct: number;
  opexPctOfRent: number;
  rentEscalationPct: number;
  leaseUpMonths: number;
  exitCapRatePct: number; // cap rate for valuing rental assets on exit
  newBuildCoverage: number; // built area / land area for build strategies (FSI-like)
}

export interface PlottingAssumptions {
  openSpacePct: number;
  amenityPct: number;
  roadPct: number;
  otherDeductionPct: number;
  plotSizes: { sizeSqft: number; sharePct: number }[]; // editable mix
  plotSaleRatePerSqft: number;
  absorptionMonths: number;
  marketingPct: number;
  layoutApprovalCost: number;
}

export interface ProspectAssumptions {
  cost: CostAssumptions;
  holding: HoldingAssumptions;
  exit: ExitAssumptions;
  plotting: PlottingAssumptions;
}

export type StrategyKey =
  | "buyResell"
  | "buyConvertResell"
  | "plotHold"
  | "shedLease"
  | "renovateLease"
  | "buildShedLease"
  | "buildSell"
  | "plotting"
  | "residentialFlip"
  | "commercialLease"
  | "mixed";

// SOP §15 — decisions
export type FinalDecision = "" | "BUY / PROCEED" | "BUY SUBJECT TO CONDITIONS" | "NEGOTIATE" | "HOLD" | "REJECT";

export interface DecisionRecord {
  decision: FinalDecision;
  decisionMaker: string;
  date: string;
  reason: string;
  conditions: string;
}

export interface ActionItem {
  id: string;
  action: string;
  owner: string;
  targetDate: string;
  done: boolean;
}

export interface AuditEntry {
  at: string;
  by: string;
  action: string;
  detail: string;
}

export interface AIResearchResult {
  generatedAt: string;
  factSheet: string[];
  locationSummary: string;
  connectivity: { node: string; name: string; distance: string }[];
  nearbyInfrastructure: string[];
  nearbyBusinesses: string[];
  strengths: string[];
  weaknesses: string[];
  demandDrivers: string[];
  constraints: string[];
  missingInformation: string[];
  sources: { title: string; url: string }[];
  // Suggestions the analyst may apply — never auto-applied over user inputs.
  extractedFacts: Partial<ProspectRegister>;
  suggestedBenchmarks: RateBenchmark[];
  suggestedComparables: ComparableProperty[];
  riskNotes: { category: string; rating: RiskRating; comment: string }[];
  ddNotes: { check: string; note: string }[];
  isFallback?: boolean;
  error?: string;
}

export interface Prospect {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: ProspectStatus;
  statusReviewDate: string;
  statusReason: string;
  register: ProspectRegister;
  screening: ScreeningItem[];
  screeningDecision: ScreeningDecision;
  screeningReason: string;
  locationChecks: LocationCheck[];
  building: BuildingDetails;
  rental: RentalResearch;
  benchmarks: RateBenchmark[];
  comparables: ComparableProperty[];
  legalDD: DDItem[];
  technicalDD: DDItem[];
  risks: RiskItem[];
  assumptions: ProspectAssumptions;
  enabledStrategies: StrategyKey[];
  recommendedStrategy: StrategyKey | "";
  decision: DecisionRecord;
  actions: ActionItem[];
  aiResearch?: AIResearchResult;
  audit: AuditEntry[];
  notes: string;
}
