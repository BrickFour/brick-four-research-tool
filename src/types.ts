export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface SWOT {
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface MetricItem {
  metric: string;
  estimate: string;
}

export interface MicroMarketSnapshot {
  metrics: MetricItem[];
  marketPositioning: string;
  keyObservations: string[];
}

export interface ProjectIntelItem {
  project: string;
  developer: string;
  stage: string;
  possession: string;
  units: string;
  activeInventory: string;
  bhk2: string;
  bhk3: string;
  sqftPrice: string;
  latitude?: number;
  longitude?: number;
  isApproximateLocation?: boolean;
}

export interface AggregatedSupplyItem {
  metric: string;
  value: string;
}

export interface ProjectIntelligence {
  projects: ProjectIntelItem[];
  aggregatedSupply: AggregatedSupplyItem[];
}

export interface PriceSpectrumItem {
  category: string;
  sqftPrice: string;
}

export interface SegmentClassificationItem {
  segment: string;
  priceBand: string;
  typicalProduct: string;
}

export interface PriceGapAnalysisItem {
  transition: string;
  gapPercent: string;
}

export interface PricingBenchmarking {
  priceSpectrum: PriceSpectrumItem[];
  segmentClassification: SegmentClassificationItem[];
  priceGapAnalysis: PriceGapAnalysisItem[];
}

export interface DemandIndicatorItem {
  metric: string;
  insight: string;
}

export interface BuilderQoQSalesItem {
  builder: string;
  unitsSoldQoQ: string;
  marketShare: string;
}

export interface DemandSupplyAnalysis {
  supplyDistribution: string[];
  demandIndicators: DemandIndicatorItem[];
  builderQoQSales: BuilderQoQSalesItem[];
  keyInsights: string[];
}

export interface MonthlyRentItem {
  configuration: string;
  rent: string;
}

export interface YieldCalculationItem {
  config: string;
  avgPrice: string;
  annualRent: string;
  yield: string;
}

export interface RentalYieldAnalysis {
  monthlyRent: MonthlyRentItem[];
  yieldCalculation: YieldCalculationItem[];
  investorInsight: string[];
}

export interface PriceTrendMovementItem {
  period: string;
  sqftPrice: string;
}

export interface GrowthMetricItem {
  metric: string;
  value: string;
}

export interface PriceTrendAnalysis {
  movement: PriceTrendMovementItem[];
  growthMetrics: GrowthMetricItem[];
  conclusion: string;
}

export interface UpcomingSupplyItem {
  category: string;
  estimate: string;
}

export interface ImpactAssessmentItem {
  factor: string;
  impact: string;
}

export interface NewLaunchRisk {
  upcomingSupply: UpcomingSupplyItem[];
  expectedPricing: string;
  impactAssessment: ImpactAssessmentItem[];
  insight: string;
}

export interface TicketSizeItem {
  segment: string;
  ticketSize: string;
}

export interface DifferentiationStrategyItem {
  lever: string;
  recommendation: string;
}

export interface DeveloperStrategy {
  idealConfigurationMix: string[];
  idealTicketSize: TicketSizeItem[];
  pricingStrategy: string;
  differentiationStrategy: DifferentiationStrategyItem[];
  avoid: string[];
}

export interface FinalInvestmentSummary {
  idealBuyerProfile: string[];
  marketPosition: string[];
  keyCatalysts: string[];
  keyRisks: string[];
  strategicTakeaways: string[];
  finalVerdict: string;
}

export interface SourceRef {
  id: number;
  title: string;
  url: string;
}

export interface MarketResearchReport {
  companyName: string;
  industry: string;
  reportType: "Market Research";
  date: string;
  targetArea: string;
  websiteUrl: string;
  microMarketSnapshot: MicroMarketSnapshot;
  projectIntelligence: ProjectIntelligence;
  pricingBenchmarking: PricingBenchmarking;
  demandSupplyAnalysis: DemandSupplyAnalysis;
  rentalYieldAnalysis: RentalYieldAnalysis;
  priceTrendAnalysis: PriceTrendAnalysis;
  newLaunchRisk: NewLaunchRisk;
  developerStrategy: DeveloperStrategy;
  finalInvestmentSummary: FinalInvestmentSummary;
  isOfflineFallback?: boolean;
  mapCenter?: GeoPoint;
  mapSnapshotBase64?: string;
  sources?: SourceRef[];
  propertyType?: "residential" | "industrial" | "commercial";
}

export interface MarketCompositionItem {
  category: string;
  count: string;
  sharePercent: string;
}

export interface InventoryEstimateItem {
  metric: string;
  value: string;
}

export interface CompetitiveOverview {
  marketComposition: MarketCompositionItem[];
  inventoryEstimates: InventoryEstimateItem[];
  competitiveIntensityScore: string;
  keyObservations: string[];
}

export interface CompetitorDatabaseItem {
  project: string;
  developer: string;
  distance: string;
  projectType: string;
  launchYear: string;
  possession: string;
  status: string;
  reraStatus: string;
  landParcel: string;
  towersFloors: string;
  totalUnits: string;
  unitsSold: string;
  unsoldInventory: string;
  constructionProgress: string;
  latitude?: number;
  longitude?: number;
  isApproximateLocation?: boolean;
}

export interface ProductConfigurationItem {
  project: string;
  configuration: string;
  carpetArea: string;
  builtUpArea: string;
  ticketSize: string;
  ratePerCarpetSqft: string;
  floorPlanEfficiency: string;
}

export interface MarketAverageItem {
  metric: string;
  value: string;
}

export interface ProductConfiguration {
  configurations: ProductConfigurationItem[];
  marketAverages: MarketAverageItem[];
}

export interface PriceBenchmarkItem {
  metric: string;
  value: string;
}

export interface DeveloperPricingStrategyItem {
  project: string;
  strategy: string;
  rationale: string;
}

export interface CommercialLeverItem {
  lever: string;
  prevalence: string;
  typicalValue: string;
}

export interface PricingIntelligence {
  priceBenchmark: PriceBenchmarkItem[];
  developerPricingStrategy: DeveloperPricingStrategyItem[];
  commercialLevers: CommercialLeverItem[];
}

export interface MysteryShopFindingItem {
  project: string;
  salesPitch: string;
  usp: string;
  positioning: string;
  urgencyTactics: string;
  crmResponsiveness: string;
  siteVisitExperience: string;
  closingTechnique: string;
}

export interface SalesStrategyAnalysis {
  mysteryShopFindings: MysteryShopFindingItem[];
  brokerAndChannelHandling: string[];
  keyInsights: string[];
}

export interface TopBuyingReasonItem {
  rank: string;
  reason: string;
  weight: string;
}

export interface CustomerDecisionAnalysis {
  topBuyingReasons: TopBuyingReasonItem[];
  topObjections: string[];
  cancellationReasons: string[];
  commonComplaints: string[];
}

export interface AmenityMatrixItem {
  amenity: string;
  availabilityAcrossMarket: string;
  qualityBenchmark: string;
  gapOpportunity: string;
}

export interface ProjectRankingItem {
  project: string;
  amenityScore: string;
}

export interface AmenityBenchmarking {
  amenityMatrix: AmenityMatrixItem[];
  projectRanking: ProjectRankingItem[];
  exploitableGaps: string[];
}

export interface InfrastructureNodeItem {
  node: string;
  name: string;
  distance: string;
  impact: string;
}

export interface LocationConnectivity {
  infrastructureNodes: InfrastructureNodeItem[];
  upcomingInfrastructure: string[];
  appreciationPotential: string;
}

export interface DeveloperBenchmarkingItem {
  developer: string;
  yearsInBusiness: string;
  projectsDelivered: string;
  deliveryRecord: string;
  constructionQuality: string;
  customerSatisfaction: string;
  financialStrength: string;
  litigationHistory: string;
  developerScore: string;
}

export interface DigitalPresenceItem {
  project: string;
  websiteQuality: string;
  seoVisibility: string;
  paidAdsActivity: string;
  socialEngagement: string;
  virtualTours: string;
  googleRating: string;
  portalRatings: string;
  digitalScore: string;
}

export interface InventoryHealthMetricItem {
  metric: string;
  value: string;
}

export interface InventoryHealth {
  metrics: InventoryHealthMetricItem[];
  marketVerdict: string;
}

export interface BuyerMixItem {
  segment: string;
  sharePercent: string;
  behaviourNote: string;
}

export interface DemandAnalysis {
  buyerMix: BuyerMixItem[];
  fastestSellingConfiguration: string;
  slowestSellingConfiguration: string;
  budgetPreference: string;
}

export interface RentalYieldItem {
  configuration: string;
  averageRent: string;
  averagePrice: string;
  grossYield: string;
  vacancyRate: string;
}

/** One row of the source-ranked resale/transaction rate evidence (Competitor report, section 14). */
export interface ResaleRateEvidenceItem {
  rank: string;
  source: string;
  dataType: string;
  reliability: string;
  rateFound: string;
  notes: string;
}

export interface RentalInvestment {
  rentalYields: RentalYieldItem[];
  capitalAppreciation: string;
  bestInvestmentOption: string;
  /** Missing on reports generated before this section existed. */
  resaleRateEvidence?: ResaleRateEvidenceItem[];
}

export interface UpcomingProjectItem {
  project: string;
  developer: string;
  launchTimeline: string;
  expectedPricing: string;
  expectedInventory: string;
  targetSegment: string;
}

export interface FuturePipelineImpactItem {
  factor: string;
  impact: string;
}

/** A company setting up / expanding in the area (Competitor report, section 15). */
export interface UpcomingCompanyItem {
  companyName: string;
  /** e.g. "Manufacturing of auto components", "IT services", "Warehousing & logistics". */
  industryType: string;
}

export interface FuturePipeline {
  /** Missing on reports generated before this table existed. */
  upcomingCompanies?: UpcomingCompanyItem[];
  upcomingProjects: UpcomingProjectItem[];
  impactAssessment: FuturePipelineImpactItem[];
}

export interface SwotAnalysisItem {
  entity: string;
  isSubjectProject: boolean;
  strengths: string[];
  weaknesses: string[];
  opportunities: string[];
  threats: string[];
}

export interface LikelyObjectionItem {
  objection: string;
  counter: string;
}

export interface SalesBattleCardItem {
  competitor: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  customerPerception: string;
  idealCustomer: string;
  likelyObjections: LikelyObjectionItem[];
  talkingPoints: string[];
  closingStatement: string;
  winProbability: string;
}

export interface PositioningStrategyItem {
  lever: string;
  recommendation: string;
  justification: string;
}

export interface ExecutiveDashboardItem {
  project: string;
  priceRating: string;
  salesVelocityRating: string;
  inventoryRating: string;
  brandRating: string;
  valueForMoneyRating: string;
  investmentRating: string;
  customerSatisfactionRating: string;
}

export interface ManagementRecommendationItem {
  area: string;
  recommendation: string;
  reasoning: string;
  priority: string;
}

export interface CompetitorResearchReport {
  companyName: string;
  industry: string;
  reportType: "Competitor Research";
  date: string;
  targetArea: string;
  websiteUrl: string;
  detailedReportMarkdown?: string;

  competitiveOverview: CompetitiveOverview;
  competitorDatabase: CompetitorDatabaseItem[];
  productConfiguration: ProductConfiguration;
  pricingIntelligence: PricingIntelligence;
  salesStrategyAnalysis: SalesStrategyAnalysis;
  customerDecisionAnalysis: CustomerDecisionAnalysis;
  amenityBenchmarking: AmenityBenchmarking;
  locationConnectivity: LocationConnectivity;
  developerBenchmarking: DeveloperBenchmarkingItem[];
  digitalPresence: DigitalPresenceItem[];
  inventoryHealth: InventoryHealth;
  demandAnalysis: DemandAnalysis;
  rentalInvestment: RentalInvestment;
  futurePipeline: FuturePipeline;
  swotAnalysis: SwotAnalysisItem[];
  salesBattleCards: SalesBattleCardItem[];
  positioningStrategy: PositioningStrategyItem[];
  executiveDashboard: ExecutiveDashboardItem[];
  managementRecommendations: ManagementRecommendationItem[];
  isOfflineFallback?: boolean;
  mapCenter?: GeoPoint;
  mapSnapshotBase64?: string;
  sources?: SourceRef[];
  propertyType?: "residential" | "industrial" | "commercial";
}

export interface ResearchFormData {
  date: string;
  targetArea: string;
  websiteUrl: string;
  businessName?: string;
  industry?: string;
  propertyType?: "residential" | "industrial" | "commercial";
}

export interface AuctionResult {
  id: string;
  title: string;
  bankOrIssuer: string;
  category: "Residential" | "Commercial" | "Industrial" | "Land" | "Other";
  propertySubtype?: string;
  address: string;
  locality?: string;
  district?: string;
  state?: string;
  pincode?: string;
  reservePriceInr: number;
  reservePriceFormatted: string;
  emdInr?: number;
  emdFormatted?: string;
  auctionDate: string;
  countdownText: string;
  source: "Official Registry" | "Web Notice" | "Scraped Website";
  noticeUrl?: string;
  description?: string;
  branchName?: string;
  // Multi-website scraping metadata (SOP §2: save URL, listing reference, date accessed)
  sourceSite?: string;
  sourceUrl?: string;
  listingReference?: string;
  dateAccessed?: string;
  extractionMethod?: "site-adapter" | "json-ld" | "html-table" | "text-heuristic" | "ai-extraction";
  areaText?: string;
  possessionText?: string;
  lastDateOfBid?: string;
}

export interface AuctionSource {
  id: string;
  label: string;
  url: string;
  enabled: boolean;
  addedAt: string;
  lastScrapedAt?: string;
  lastStatus?: string;
  lastCount?: number;
}

export interface SiteScrapeReport {
  url: string;
  label: string;
  ok: boolean;
  pagesFetched: number;
  itemsFound: number;
  methods: string[];
  message: string;
}

export interface AuctionScrapeResponse {
  results: AuctionResult[];
  reports: SiteScrapeReport[];
  scrapedAt: string;
}

export interface AuctionChatRequest {
  sessionId?: string;
  userMessage: string;
  categoryFilter?: "All" | "Residential" | "Commercial" | "Industrial" | "Land";
  propertyTypeContext?: "residential" | "industrial" | "commercial";
  targetAreaContext?: string;
}

export interface AuctionChatResponse {
  sessionId: string;
  replyText: string;
  results: AuctionResult[];
  meta: {
    totalResults: number;
    registryCalls: number;
    estimatedCostInr: number;
    isRefinement: boolean;
    clarificationNeeded?: boolean;
    clarificationQuestion?: string;
  };
}

