import {
  Prospect,
  ProspectAssumptions,
  ScreeningItem,
  LocationCheck,
  DDItem,
  RiskItem,
  StrategyKey,
  ProspectPropertyType,
  ProspectRegister,
} from "./types";

export const todayIso = () => new Date().toISOString().split("T")[0];

export const uid = (prefix = "id") =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

export function nextProspectId(existingIds: string[]): string {
  const year = new Date().getFullYear();
  const nums = existingIds
    .map((id) => id.match(/^BF-(\d{4})-(\d+)$/))
    .filter((m): m is RegExpMatchArray => !!m && Number(m[1]) === year)
    .map((m) => Number(m[2]));
  const next = (nums.length ? Math.max(...nums) : 0) + 1;
  return `BF-${year}-${String(next).padStart(4, "0")}`;
}

export const defaultScreening = (): ScreeningItem[] => [
  { parameter: "Location", question: "Is the location suitable for the intended property use and investment strategy?", outcome: "", note: "" },
  { parameter: "Property Size", question: "Does it meet minimum land/building area requirements?", outcome: "", note: "" },
  { parameter: "Price / Budget", question: "Is reserve or asking price within budget or potentially negotiable?", outcome: "", note: "" },
  { parameter: "Property Type", question: "Can the property be used for a target investment strategy?", outcome: "", note: "" },
  { parameter: "Access", question: "Is legal and practical access available?", outcome: "", note: "" },
  { parameter: "Land Use", question: "Is existing/proposed use compatible with intended strategy?", outcome: "", note: "" },
  { parameter: "Possession", question: "Is possession status acceptable or manageable?", outcome: "", note: "" },
  { parameter: "Auction Conditions", question: "Are EMD, payment timeline, deposit and conditions workable?", outcome: "", note: "" },
  { parameter: "Market Demand", question: "Is there a resale, lease or end-user market?", outcome: "", note: "" },
  { parameter: "Exit Potential", question: "Is a realistic exit route available?", outcome: "", note: "" },
];

export const defaultLocationChecks = (): LocationCheck[] => [
  { check: "Property Location", requiredWork: "Confirm address, village, taluka, district and state.", finding: "", evidence: "", verified: false },
  { check: "Map Pin", requiredWork: "Identify the location using mapping sources.", finding: "", evidence: "", verified: false },
  { check: "Coordinates", requiredWork: "Capture latitude and longitude; mark unverified if approximate.", finding: "", evidence: "", verified: false },
  { check: "Survey / Gat / Plot", requiredWork: "Match property number to available listing/document.", finding: "", evidence: "", verified: false },
  { check: "Boundary", requiredWork: "Identify boundary and parcel shape where available.", finding: "", evidence: "", verified: false },
  { check: "Road Access", requiredWork: "Assess approach road, frontage, width and access restrictions.", finding: "", evidence: "", verified: false },
  { check: "Connectivity", requiredWork: "Assess highway, railway, airport, logistics and city connectivity.", finding: "", evidence: "", verified: false },
  { check: "Nearby Infrastructure", requiredWork: "Industrial estates, commercial nodes, residential areas, planned projects.", finding: "", evidence: "", verified: false },
  { check: "Nearby Businesses", requiredWork: "Identify companies and establishments relevant to demand.", finding: "", evidence: "", verified: false },
  { check: "Competing Properties", requiredWork: "Identify similar properties for sale or lease.", finding: "", evidence: "", verified: false },
];

const dd = (check: string, requiredReview: string): DDItem => ({ check, requiredReview, status: "Pending", note: "" });

export const defaultLegalDD = (): DDItem[] => [
  dd("Title", "Review available title and ownership documents."),
  dd("Ownership", "Confirm owner / seller authority and ownership details."),
  dd("Property Description", "Match property description, area and identifiers."),
  dd("Survey / Gat / Plot Number", "Verify against documents and available records."),
  dd("Encumbrances", "Check charges, mortgages and encumbrances."),
  dd("Litigation", "Check known litigation and disputes."),
  dd("Land Use / Zoning", "Confirm land-use classification and permissible use."),
  dd("Conversion", "Review NA / conversion status and required permissions."),
  dd("Tenure", "Freehold / leasehold / authority lease and related restrictions."),
  dd("Transfer Restrictions", "Review transfer, assignment, consent and transfer-fee requirements."),
  dd("Outstanding Dues", "Property tax, authority dues, electricity, water and other dues."),
  dd("Auction Terms", "Review terms, timelines, forfeiture, payment and liabilities."),
  dd("Possession", "Review possession status and legal/practical process."),
  dd("Approvals", "Identify permissions required for intended use/development."),
];

export const defaultTechnicalDD = (): DDItem[] => [
  dd("Area", "Verify actual site area and area records."),
  dd("Boundary", "Check parcel boundary and encroachment, if possible."),
  dd("Access", "Confirm practical and legal access."),
  dd("Structure", "Assess condition and structural concerns."),
  dd("Utilities", "Electricity, water, drainage and other services."),
  dd("Fire Safety", "Identify requirements for intended use."),
  dd("Environmental", "Identify environmental restrictions or concerns."),
  dd("Development Feasibility", "Check practical construction / redevelopment potential."),
  dd("Demolition / Renovation", "Estimate cost and feasibility, where applicable."),
  dd("Infrastructure", "Estimate internal roads, drainage, utility and site works."),
];

export const defaultRisks = (): RiskItem[] =>
  ["Legal", "Title", "Possession", "Location", "Access", "Development", "Market", "Financial", "Exit"].map((category) => ({
    category,
    rating: "Medium",
    comments: "",
  }));

// Neutral, editable starting assumptions. Every number is an "Analyst estimate" until overridden.
export const defaultAssumptions = (): ProspectAssumptions => ({
  cost: {
    stampDutyPct: 6, // Maharashtra urban incl. metro cess / LBT — override per state
    registrationPct: 1,
    registrationCap: 30000,
    transferFee: 0,
    gstPct: 0,
    legalCharges: 50000,
    dueDiligence: 25000,
    brokeragePct: 0,
    auctionProcessing: 0,
    lenderCharges: 0,
    outstandingDues: 0,
    possessionCost: 0,
    renovationPerSqft: 0,
    demolition: 0,
    developmentCost: 0,
    infrastructurePerSqft: 0,
    constructionPerSqft: 0,
    approvalCost: 0,
    contingencyPct: 5,
  },
  holding: {
    holdingYears: 2,
    constructionMonths: 12,
    renovationMonths: 3,
    flipSaleMonths: 4,
    approvalMonths: 6,
    annualHoldingCostPct: 0.5,
    financeRatePct: 0,
    loanToCostPct: 0,
    discountRatePct: 12,
    sellingCostPct: 2,
    requiredProfitPct: 20,
  },
  exit: {
    resaleRatePerSqft: 0,
    resaleBasis: "builtUp",
    landRatePerSqft: 0,
    postConversionRatePerSqft: 0,
    annualAppreciationPct: 6,
    newBuildSaleRatePerSqft: 0,
    rentPerSqftMonth: 0,
    renovatedRentPerSqftMonth: 0,
    newBuildRentPerSqftMonth: 0,
    vacancyPct: 10,
    opexPctOfRent: 10,
    rentEscalationPct: 5,
    leaseUpMonths: 3,
    exitCapRatePct: 8,
    newBuildCoverage: 0.6,
  },
  plotting: {
    openSpacePct: 10,
    amenityPct: 5,
    roadPct: 15,
    otherDeductionPct: 0,
    plotSizes: [
      { sizeSqft: 1000, sharePct: 40 },
      { sizeSqft: 1500, sharePct: 40 },
      { sizeSqft: 2000, sharePct: 20 },
    ],
    plotSaleRatePerSqft: 0,
    absorptionMonths: 24,
    marketingPct: 3,
    layoutApprovalCost: 0,
  },
});

export function strategiesForType(t: ProspectPropertyType): StrategyKey[] {
  switch (t) {
    case "Industrial":
      return ["buyResell", "shedLease", "renovateLease", "buildShedLease", "mixed", "plotHold"];
    case "Commercial":
      return ["buyResell", "commercialLease", "renovateLease", "mixed"];
    case "Residential":
      return ["residentialFlip", "buyResell", "mixed", "renovateLease"];
    case "Land":
      return ["buyResell", "buyConvertResell", "plotHold", "plotting", "buildShedLease", "buildSell"];
    default:
      return ["buyResell", "mixed", "renovateLease", "buildSell"];
  }
}

export const emptyRegister = (prospectId: string): ProspectRegister => ({
  prospectId,
  dateIdentified: todayIso(),
  sourceCategory: "Bank / Financial Institution Auction",
  sourceDetail: "",
  sourceUrl: "",
  listingReference: "",
  dateAccessed: todayIso(),
  name: "",
  propertyType: "Industrial",
  village: "",
  taluka: "",
  district: "",
  state: "",
  mapsLink: "",
  latitude: "",
  longitude: "",
  coordinatesVerified: false,
  surveyGatPlotNo: "",
  landAreaSqft: 0,
  builtUpAreaSqft: 0,
  carpetAreaSqft: 0,
  saleableAreaSqft: 0,
  reserveOrAskingPrice: 0,
  priceIsReserve: true,
  auctionDate: "",
  emd: 0,
  lender: "",
  auctionReference: "",
  auctionTerms: "",
  possessionStatus: "Unknown",
  investmentBudget: 0,
  preferredStrategy: "",
  contactName: "",
  contactPhone: "",
  negotiationStatus: "",
  sourceReliability: "",
});

export function createDefaultProspect(prospectId: string, partial?: Partial<ProspectRegister>): Prospect {
  const register = { ...emptyRegister(prospectId), ...(partial || {}) };
  const now = new Date().toISOString();
  return {
    id: prospectId,
    createdAt: now,
    updatedAt: now,
    status: "NEW",
    statusReviewDate: "",
    statusReason: "",
    register,
    screening: defaultScreening(),
    screeningDecision: "",
    screeningReason: "",
    locationChecks: defaultLocationChecks(),
    building: {
      constructionType: "",
      age: "",
      condition: "",
      renovationRequired: "",
      replacementCostPerSqft: 0,
      potentialUse: "",
      rentalPotential: "",
    },
    rental: {
      marketRentPerSqftMonth: 0,
      demand: "",
      vacancyPct: 10,
      escalationPct: 5,
      securityDepositMonths: 6,
      leasePeriodYears: 5,
      tenantProfile: "",
    },
    benchmarks: [],
    comparables: [],
    legalDD: defaultLegalDD(),
    technicalDD: defaultTechnicalDD(),
    risks: defaultRisks(),
    assumptions: defaultAssumptions(),
    enabledStrategies: strategiesForType(register.propertyType),
    recommendedStrategy: "",
    decision: { decision: "", decisionMaker: "", date: "", reason: "", conditions: "" },
    actions: [
      { id: uid("act"), action: "Complete initial screening", owner: "", targetDate: "", done: false },
    ],
    audit: [{ at: now, by: "system", action: "created", detail: `Prospect ${prospectId} entered into register` }],
    notes: "",
  };
}
