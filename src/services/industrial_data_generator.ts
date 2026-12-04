import { MarketResearchReport, CompetitorResearchReport, ResearchFormData } from "../types";

export function generateIndustrialMarketResearch(form: ResearchFormData): MarketResearchReport {
  const { targetArea, websiteUrl, date } = form;

  return {
    companyName: "",
    industry: form.industry || "Industrial & Logistics",
    reportType: "Market Research",
    date: date,
    targetArea: targetArea,
    propertyType: "industrial",
    websiteUrl: websiteUrl || "",
    microMarketSnapshot: {
      metrics: [
        { metric: "Total Active Parks/Clusters", estimate: "12–15 Industrial & Logistics Parks" },
        { metric: "Total Estimated Inventory", estimate: "~6.2M – 7.5M sq.ft. (Built-up space)" },
        { metric: "Park Grade Split", estimate: "Grade A: 48% | Grade B: 34% | Unorganized: 18%" },
        { metric: "Format Split", estimate: "Warehousing / 3PL: 55% | Light Mfg: 30% | Heavy Engg: 15%" },
        { metric: "Market Positioning", estimate: "Prime Freight Corridor Logistics Hub & MIDC Engineering Cluster" }
      ],
      marketPositioning: "Prime Freight Corridor Logistics Hub & MIDC Engineering Cluster",
      keyObservations: [
        "Strategic proximity to national freight corridors and multi-modal expressways driving 3PL and e-commerce absorption.",
        "Rapid transition towards institutional Grade-A compliance (FM2 laser-screed flooring, 32+ ft clear heights, ESFR sprinklers).",
        "Scarcity of unencumbered industrial land parcels >50 acres establishing a firm floor for land capital appreciation.",
        `Sustained manufacturing and warehousing expansion across the greater ${targetArea} industrial corridor.`
      ]
    },
    projectIntelligence: {
      projects: [
        {
          project: "IndoSpace Industrial Park",
          developer: "IndoSpace",
          stage: "Operational",
          possession: "Ready",
          units: "~850,000 sqft",
          activeInventory: "~120,000 sqft",
          bhk2: "20,000 sqft | ₹8.5 Cr (₹32/sqft/mo)",
          bhk3: "85,000 sqft | ₹35.0 Cr (₹30/sqft/mo)",
          sqftPrice: "₹4,200"
        },
        {
          project: "Welspun One Logistics Hub",
          developer: "Welspun One",
          stage: "Under Construction",
          possession: "2026",
          units: "~650,000 sqft",
          activeInventory: "~180,000 sqft",
          bhk2: "25,000 sqft | ₹10.2 Cr (₹29/sqft/mo)",
          bhk3: "75,000 sqft | ₹30.0 Cr (₹28/sqft/mo)",
          sqftPrice: "₹4,000"
        },
        {
          project: "ESR Industrial Zone",
          developer: "ESR India",
          stage: "Operational",
          possession: "Ready",
          units: "~1,100,000 sqft",
          activeInventory: "~95,000 sqft",
          bhk2: "30,000 sqft | ₹12.8 Cr (₹33/sqft/mo)",
          bhk3: "120,000 sqft | ₹49.0 Cr (₹31/sqft/mo)",
          sqftPrice: "₹4,300"
        },
        {
          project: "MIDC Cluster Phase II",
          developer: "State Industrial Dev Corp",
          stage: "Ready/Operational",
          possession: "2024–2025",
          units: "~500,000 sqft",
          activeInventory: "~75,000 sqft",
          bhk2: "15,000 sqft | ₹5.2 Cr (₹24/sqft/mo)",
          bhk3: "50,000 sqft | ₹17.0 Cr (₹23/sqft/mo)",
          sqftPrice: "₹3,400"
        },
        {
          project: "Logos Industrial Estate",
          developer: "Logos India",
          stage: "Under Construction",
          possession: "2026",
          units: "~720,000 sqft",
          activeInventory: "~210,000 sqft",
          bhk2: "18,000 sqft | ₹7.4 Cr (₹31/sqft/mo)",
          bhk3: "90,000 sqft | ₹36.0 Cr (₹29/sqft/mo)",
          sqftPrice: "₹4,100"
        },
        {
          project: "Apex Freight Logistics Hub",
          developer: "Apex Developers",
          stage: "Under Construction",
          possession: "2026",
          units: "~580,000 sqft",
          activeInventory: "~160,000 sqft",
          bhk2: "22,000 sqft | ₹8.9 Cr (₹30/sqft/mo)",
          bhk3: "80,000 sqft | ₹32.0 Cr (₹29/sqft/mo)",
          sqftPrice: "₹3,950"
        },
        {
          project: "Regional PEB Sheds Cluster",
          developer: "Local Industrial Promoters",
          stage: "Operational",
          possession: "Ready",
          units: "~300,000 sqft",
          activeInventory: "~45,000 sqft",
          bhk2: "10,000 sqft | ₹3.1 Cr (₹22/sqft/mo)",
          bhk3: "35,000 sqft | ₹10.5 Cr (₹21/sqft/mo)",
          sqftPrice: "₹3,000"
        }
      ],
      aggregatedSupply: [
        { metric: "Total Available Inventory", value: "~885,000 sq.ft." },
        { metric: "Small Unit/Shed Supply (<25k sqft)", value: "~280,000 sq.ft." },
        { metric: "Large Box / BTS Supply (>50k sqft)", value: "~605,000 sq.ft." },
        { metric: "Total Built-up Leasable Space", value: "~4,700,000 sq.ft." }
      ]
    },
    pricingBenchmarking: {
      priceSpectrum: [
        { category: "Lowest Priced", sqftPrice: "₹2,800/sqft sale | ₹18/sqft/mo lease (older unorganized sheds)" },
        { category: "Highest Priced", sqftPrice: "₹4,600/sqft sale | ₹36/sqft/mo lease (Grade A+ BTS)" },
        { category: "Market Average", sqftPrice: "₹3,850/sqft sale | ₹28 – ₹32/sqft/mo lease" }
      ],
      segmentClassification: [
        { segment: "Basic / Unorganized Shed", priceBand: "₹2,600 – ₹3,200 | ₹18–22/mo", typicalProduct: "Brick/asbestos sheds with <20ft clear height, non-sprinklered" },
        { segment: "Standard Grade B Park", priceBand: "₹3,200 – ₹3,900 | ₹23–27/mo", typicalProduct: "Standard PEB sheds, 24–28ft height, conventional concrete floor" },
        { segment: "Grade A Institutional", priceBand: "₹3,900 – ₹4,400 | ₹28–34/mo", typicalProduct: "FM2 laser-screed floor, 32ft clear height, dock levelers, fire NOC" },
        { segment: "Grade A+ BTS / High Spec", priceBand: "₹4,400 – ₹4,800 | ₹34–40/mo", typicalProduct: "FM1 specialized flooring, 36ft height, rooftop solar, LEED Platinum" }
      ],
      priceGapAnalysis: [
        { transition: "Unorganized → Grade B", gapPercent: "~22%" },
        { transition: "Grade B → Grade A", gapPercent: "~20%" },
        { transition: "Grade A → Grade A+ BTS", gapPercent: "~18%" }
      ]
    },
    demandSupplyAnalysis: {
      supplyDistribution: [
        "Grade A Box Warehousing: 52% (Dominant institutional focus)",
        "Multi-user Light Industrial Sheds: 26% (High SME and auto-ancillary demand)",
        "Built-to-Suit (BTS) Warehousing: 14% (Custom e-commerce & chemical storage)",
        "Industrial Plots / Yards: 8% (Heavy equipment and container staging)"
      ],
      demandIndicators: [
        { metric: "Corridor Vacancy Depth", insight: "Low (6.8% overall micro-market vacancy across Grade A stock)" },
        { metric: "Absorption Velocity", insight: "Strong (~1.25M sq.ft. annual net absorption)" },
        { metric: "Primary Occupier Mix", insight: "3PL & Freight (45%), E-Commerce (25%), Auto & Engineering (20%), FMCG (10%)" }
      ],
      builderQoQSales: [
        { builder: "IndoSpace", unitsSoldQoQ: "240,000 sq.ft.", marketShare: "34%" },
        { builder: "ESR India", unitsSoldQoQ: "185,000 sq.ft.", marketShare: "26%" },
        { builder: "Welspun One", unitsSoldQoQ: "140,000 sq.ft.", marketShare: "20%" },
        { builder: "Logos India", unitsSoldQoQ: "95,000 sq.ft.", marketShare: "13%" },
        { builder: "Regional Industrial Promoters", unitsSoldQoQ: "50,000 sq.ft.", marketShare: "7%" }
      ],
      keyInsights: [
        "Acute supply shortage of compliant Grade A warehouses with clear height >32ft resulting in high pre-lease commitments.",
        "Fastest moving segment: 40,000–80,000 sq.ft. mid-box format favored by expanding national 3PL logistics operators.",
        "Unorganized and Grade B sheds are facing rental stagnation and tenant migration to compliance-certified institutional parks."
      ]
    },
    rentalYieldAnalysis: {
      monthlyRent: [
        { configuration: "Small Shed / Unit (<20k sqft)", rent: "₹24 – ₹28/sq.ft./month" },
        { configuration: "Standard Warehouse (20k-60k sqft)", rent: "₹28 – ₹33/sq.ft./month" },
        { configuration: "Grade A Box (>60k sqft)", rent: "₹33 – ₹38/sq.ft./month" }
      ],
      yieldCalculation: [
        { config: "Small Shed / Unit", avgPrice: "₹3,400/sqft", annualRent: "₹312/sqft", yield: "9.18%" },
        { config: "Standard Warehouse", avgPrice: "₹3,900/sqft", annualRent: "₹360/sqft", yield: "9.23%" },
        { config: "Grade A Box", avgPrice: "₹4,300/sqft", annualRent: "₹420/sqft", yield: "9.77%" }
      ],
      investorInsight: [
        "Industrial & logistics assets yield institutional gross returns of 9.0%–9.8%, offering a 500+ bps premium over residential yields.",
        "Long lease lock-ins (5–9 years with 12–15% escalations every 3 years) offer bond-like cash flow stability.",
        `High tenant retention across the ${targetArea} corridor due to significant tenant-side capital expenditure on automation and racking.`
      ]
    },
    priceTrendAnalysis: {
      movement: [
        { period: "Q2 2025", sqftPrice: "₹3,550 (Lease ₹27/mo)" },
        { period: "Q3 2025", sqftPrice: "₹3,700 (Lease ₹28/mo)" },
        { period: "Q4 2025", sqftPrice: "₹3,850 (Lease ₹29.5/mo)" },
        { period: "Q1 2026", sqftPrice: "₹4,000 (Lease ₹31/mo)" },
        { period: "Q2 2026", sqftPrice: "₹4,150 (Lease ₹32/mo)" }
      ],
      growthMetrics: [
        { metric: "QoQ Rental Growth Rate", value: "~3.8%" },
        { metric: "YoY Capital Value Growth Rate", value: "~12.5%" }
      ],
      conclusion: "The industrial market is in a robust expansionary phase driven by manufacturing re-shoring, supply chain formalization, and nationwide e-commerce fulfillment decentralization."
    },
    newLaunchRisk: {
      upcomingSupply: [
        { category: "Planned Institutional Logistics Parks", estimate: "~2.2M sq.ft. across 3 parks (18–24 months)" },
        { category: "State Industrial (MIDC) Land Allocations", estimate: "350+ acres earmarked for industrial development" }
      ],
      expectedPricing: "₹30 – ₹36/sq.ft./month for Grade A; capital land values ₹2.8 – ₹4.2 Cr/acre.",
      impactAssessment: [
        { factor: "New park pipeline volume", impact: "Healthy absorption expected; Grade A specifications create immediate demand differentiation." },
        { factor: "Expressway connectivity expansion", impact: "Significantly broadens freight catchment, connecting adjacent manufacturing clusters." },
        { factor: "Land price inflation", impact: "Raises entry barriers for unorganized players, consolidating market share among institutional operators." }
      ],
      insight: "Lease rates are projected to firm up steadily rather than soften. Quality Grade A developments with superior road geometry and power infrastructure will maintain high occupancy."
    },
    developerStrategy: {
      idealConfigurationMix: [
        "50% → Standard Grade A Box (50,000–100,000 sq.ft., 32ft clear height)",
        "30% → Multi-tenant Flex Sheds (15,000–30,000 sq.ft. for auto/ancillary)",
        "20% → Built-to-Suit / Cold Chain Infrastructure"
      ],
      idealTicketSize: [
        { segment: "Standard Mid-Box Warehouse", ticketSize: "₹18 – ₹35 Cr (Lease ₹15L – ₹30L/mo)" },
        { segment: "Flex Industrial Shed", ticketSize: "₹5 – ₹10 Cr (Lease ₹4L – ₹8L/mo)" }
      ],
      pricingStrategy: "Quote base lease rent at ₹29–₹31/sq.ft./month with 12% escalation every 3 years and a 6-month security deposit. Provide a 45-day rent-free fit-out period.",
      differentiationStrategy: [
        { lever: "Flooring Specifications", recommendation: "Install laser-screed FM2 flooring with minimum 5 MT/sqm point load capacity to support high-bay racking." },
        { lever: "Clear Height & Docking", recommendation: "Ensure 34–36ft clear height with 1 hydraulic dock leveler per 10,000 sq.ft. and 35m concrete truck apron." },
        { lever: "ESG & Power Infrastructure", recommendation: "Provide rooftop solar net metering, dedicated power transformer backup (min 200 kVA per 50k sqft), and EDGE Green building certification." }
      ],
      avoid: [
        "Constructing sheds with clear heights below 28 ft or inadequate floor load ratings.",
        "Narrow internal roads (<24m truck turning apron prevents 40-ft container maneuvers).",
        "Under-provisioning electrical power sanctions required for industrial manufacturing operations."
      ]
    },
    finalInvestmentSummary: {
      idealBuyerProfile: [
        "Institutional logistics REITs and sovereign wealth funds seeking long-dated annuity yields",
        "National 3PL logistics corporations (e.g. DHL, Delhivery, Blue Dart)",
        "Tier-1 auto component and industrial manufacturing enterprises"
      ],
      marketPosition: [
        `Primary freight and industrial corridor serving the broader ${targetArea} manufacturing ecosystem.`,
        "High institutional landlord concentration ensuring organized infrastructure and standardized leasing."
      ],
      keyCatalysts: [
        "Expressway connectivity and dedicated freight corridor integration",
        "Single-window state industrial approvals and logistics park policy subsidies",
        "High localized supply chain demand from e-commerce and automotive clusters"
      ],
      keyRisks: [
        "Rising land acquisition costs compressing development capitalization yields",
        "Delays in dedicated high-tension electrical line commissioning"
      ],
      strategicTakeaways: [
        "Industrial logistics is a pure yield play delivering 9%+ cash yields with strong inflation hedging.",
        "Grade A compliance is non-negotiable for securing blue-chip multinational occupiers.",
        "Modular multi-tenant design limits vacancy risk compared to single-occupier monolithic warehouses."
      ],
      finalVerdict: "The industrial micro-market presents exceptional risk-adjusted yield fundamentals and structural demand tailwinds. Strong occupier absorption and constrained land supply justify an Overweight / Buy recommendation."
    }
  };
}

export function generateIndustrialCompetitorResearch(form: ResearchFormData): CompetitorResearchReport {
  const { targetArea, websiteUrl, date } = form;
  const subjectProject = form.businessName || "LogiPark Gateway";

  const competitors = [
    "IndoSpace Industrial Park",
    "Welspun One Logistics Park",
    "ESR Industrial Zone",
    "Logos Logistics Hub",
    "MIDC Industrial Complex"
  ];

  return {
    companyName: subjectProject,
    industry: form.industry || "Industrial & Logistics",
    reportType: "Competitor Research",
    date: date,
    targetArea: targetArea,
    propertyType: "industrial",
    websiteUrl: websiteUrl || "",

    competitiveOverview: {
      marketComposition: [
        { category: "Total Active Parks", count: "12", sharePercent: "100%" },
        { category: "Grade A Institutional Parks", count: "6", sharePercent: "50%" },
        { category: "Grade B Industrial Parks", count: "4", sharePercent: "33%" },
        { category: "Unorganized Industrial Clusters", count: "2", sharePercent: "17%" },
        { category: "Built-to-Suit (BTS) Facilities", count: "5", sharePercent: "42%" },
        { category: "Multi-Client Warehouses", count: "7", sharePercent: "58%" },
        { category: "Cold Storage / Specialized", count: "2", sharePercent: "17%" },
        { category: "Operational Parks", count: "8", sharePercent: "67%" }
      ],
      inventoryEstimates: [
        { metric: "Total Cumulative Leasable Space", value: "5,800,000 sq.ft." },
        { metric: "Total Vacant Inventory", value: "410,000 sq.ft." },
        { metric: "Annual Net Absorption Velocity", value: "1,150,000 sq.ft./Yr" },
        { metric: "Micro-market Vacancy Rate", value: "7.1% (Low vacancy)" },
        { metric: "Corridor Maturity Stage", value: "High Growth / Expansion" }
      ],
      competitiveIntensityScore: "7.8/10 (High intensity among institutional developers competing for multinational 3PL and auto-ancillary occupiers)",
      keyObservations: [
        "Institutional operators (IndoSpace, Welspun, ESR) command over 70% of organized absorption in the corridor.",
        "Occupiers prioritize pre-certified green warehousing (LEED / IGBC) with solar rooftop installations to meet global ESG mandates.",
        "Average lease rate realization has expanded by 6.8% YoY driven by modern automated warehouse demand."
      ]
    },

    competitorDatabase: [
      {
        project: competitors[0],
        developer: "IndoSpace",
        distance: "1.2 km",
        projectType: "Grade A Institutional",
        launchYear: "2022",
        possession: "Operational",
        status: "Operational",
        reraStatus: "MIDC / Industrial NOC Approved",
        landParcel: "45 acres",
        towersFloors: "6 PEB Sheds / 36ft clear height",
        totalUnits: "1,200,000 sqft",
        unitsSold: "1,050,000 sqft",
        unsoldInventory: "150,000 sqft",
        constructionProgress: "100%"
      },
      {
        project: competitors[1],
        developer: "Welspun One",
        distance: "2.5 km",
        projectType: "Grade A+",
        launchYear: "2023",
        possession: "Dec 2025",
        status: "Under Construction",
        reraStatus: "Approved / Fire NOC Compliant",
        landParcel: "38 acres",
        towersFloors: "4 PEB Sheds / 34ft clear height",
        totalUnits: "950,000 sqft",
        unitsSold: "680,000 sqft",
        unsoldInventory: "270,000 sqft",
        constructionProgress: "75%"
      },
      {
        project: competitors[2],
        developer: "ESR India",
        distance: "3.1 km",
        projectType: "Grade A Institutional",
        launchYear: "2021",
        possession: "Operational",
        status: "Operational",
        reraStatus: "MIDC Master Approved",
        landParcel: "52 acres",
        towersFloors: "8 PEB Sheds / 32ft clear height",
        totalUnits: "1,450,000 sqft",
        unitsSold: "1,380,000 sqft",
        unsoldInventory: "70,000 sqft",
        constructionProgress: "100%"
      },
      {
        project: competitors[3],
        developer: "Logos India",
        distance: "4.0 km",
        projectType: "Grade A",
        launchYear: "2023",
        possession: "Jun 2026",
        status: "Under Construction",
        reraStatus: "Industrial Zone Clearance",
        landParcel: "30 acres",
        towersFloors: "3 PEB Sheds / 36ft clear height",
        totalUnits: "800,000 sqft",
        unitsSold: "420,000 sqft",
        unsoldInventory: "380,000 sqft",
        constructionProgress: "50%"
      },
      {
        project: competitors[4],
        developer: "MIDC / Regional Operators",
        distance: "1.8 km",
        projectType: "Grade B Industrial",
        launchYear: "2019",
        possession: "Operational",
        status: "Operational",
        reraStatus: "State Industrial Clearance",
        landParcel: "25 acres",
        towersFloors: "12 RCC/PEB Units / 24ft height",
        totalUnits: "650,000 sqft",
        unitsSold: "620,000 sqft",
        unsoldInventory: "30,000 sqft",
        constructionProgress: "100%"
      }
    ],

    productConfiguration: {
      configurations: [
        { project: competitors[0], configuration: "Small Unit / Shed", carpetArea: "20,000 sqft", builtUpArea: "21,500 sqft", ticketSize: "₹8.5 Cr (₹32/sqft/mo)", ratePerCarpetSqft: "₹32/sqft/mo", floorPlanEfficiency: "54% land-use" },
        { project: competitors[0], configuration: "Grade A Box", carpetArea: "85,000 sqft", builtUpArea: "90,000 sqft", ticketSize: "₹35.0 Cr (₹30/sqft/mo)", ratePerCarpetSqft: "₹30/sqft/mo", floorPlanEfficiency: "55% land-use" },
        { project: competitors[1], configuration: "Standard Warehouse", carpetArea: "50,000 sqft", builtUpArea: "53,000 sqft", ticketSize: "₹20.0 Cr (₹29/sqft/mo)", ratePerCarpetSqft: "₹29/sqft/mo", floorPlanEfficiency: "52% land-use" },
        { project: competitors[1], configuration: "Grade A Box", carpetArea: "75,000 sqft", builtUpArea: "79,500 sqft", ticketSize: "₹30.0 Cr (₹28/sqft/mo)", ratePerCarpetSqft: "₹28/sqft/mo", floorPlanEfficiency: "53% land-use" },
        { project: competitors[2], configuration: "Grade A Box", carpetArea: "120,000 sqft", builtUpArea: "126,000 sqft", ticketSize: "₹49.0 Cr (₹31/sqft/mo)", ratePerCarpetSqft: "₹31/sqft/mo", floorPlanEfficiency: "56% land-use" },
        { project: competitors[3], configuration: "BTS Industrial Shed", carpetArea: "90,000 sqft", builtUpArea: "95,000 sqft", ticketSize: "₹36.0 Cr (₹29/sqft/mo)", ratePerCarpetSqft: "₹29/sqft/mo", floorPlanEfficiency: "54% land-use" }
      ],
      marketAverages: [
        { metric: "Average Leasable Unit Area", value: "73,300 sq.ft." },
        { metric: "Average Grade A Lease Rate", value: "₹29.8/sq.ft./month" },
        { metric: "Average Capital Sale Value", value: "₹4,100/sq.ft." },
        { metric: "Average Land-Use Efficiency (Ground Coverage)", value: "54.0%" }
      ]
    },

    pricingIntelligence: {
      priceBenchmark: [
        { metric: "Lowest Lease Rate in Radius", value: "₹20/sq.ft./mo (Older Grade B Sheds)" },
        { metric: "Highest Lease Rate in Radius", value: "₹36/sq.ft./mo (Grade A+ BTS Park)" },
        { metric: "Average Lease Rate in Radius", value: "₹30.5/sq.ft./mo" },
        { metric: "Median Lease Rate in Radius", value: "₹30.0/sq.ft./mo" },
        { metric: "Weighted Average Capital Sale Price", value: "₹4,050/sq.ft." },
        { metric: "Average Lease Escalation Rate", value: "12% - 15% every 3 years" },
        { metric: "Standard Lease Lock-in Period", value: "5 – 9 Years" },
        { metric: "Average Annual Rental Appreciation", value: "6.8%" }
      ],
      developerPricingStrategy: [
        { project: competitors[0], strategy: "Premium Institutional", rationale: "Commands market-leading rent (₹32/mo) by offering IGBC Platinum green certification, FM2 flooring, and integrated fire systems." },
        { project: competitors[1], strategy: "Market Penetration BTS", rationale: "Aggressively captures large 3PL occupiers with tailored built-to-suit specs and customized mezzanine additions." },
        { project: competitors[2], strategy: "Scale & Retention Optimization", rationale: "Leverages massive 52-acre park scale to offer expansion space options to existing Fortune 500 tenants." }
      ],
      commercialLevers: [
        { lever: "Rent-Free Fit-Out Period", prevalence: "Standard", typicalValue: "30 to 60 days depending on racking and mezzanine complexity." },
        { lever: "Security Deposit", prevalence: "Universal", typicalValue: "4 to 6 months of gross rental in interest-free refundable deposit." },
        { lever: "Lease Escalation Terms", prevalence: "Standard", typicalValue: "12% to 15% escalation compounded every 3 years." },
        { lever: "Common Area Maintenance (CAM)", prevalence: "Universal", typicalValue: "₹2.50 to ₹3.50/sq.ft./month including 24/7 security, power backup, and roads." },
        { lever: "Industrial CP / Broker Commissions", prevalence: "Standard", typicalValue: "1 to 2 months rent for new leases; 0.5 month for renewals." },
        { lever: "Dedicated Transformer Power Surcharge", prevalence: "Selective", typicalValue: "Base power included; high-load connections billed at actuals." }
      ]
    },

    salesStrategyAnalysis: {
      mysteryShopFindings: [
        {
          project: competitors[0],
          salesPitch: "Highlighting superior FM2 laser-screed floor loading (6 MT/sqm), 36ft clear height, and international HSE compliance.",
          usp: "Fastest turnaround time for trailer staging and highest racking efficiency in the corridor.",
          positioning: "Top-tier institutional asset for multinational 3PL and e-commerce leaders.",
          urgencyTactics: "Demonstrating high pre-commitment pipeline letters from national 3PLs to close remaining boxes quickly.",
          crmResponsiveness: "Immediate response. Technical specifications brochure and CAD layouts provided within 2 hours.",
          siteVisitExperience: "Guided tour by senior logistics engineer demonstrating dock leveler operations, 35m truck apron, and solar generation.",
          closingTechnique: "Board-level commercial structuring offering tiered rent escalation linked to lease tenure."
        },
        {
          project: competitors[1],
          salesPitch: "Focusing on flexible customized built-to-suit engineering and low operating CAM charges.",
          usp: "Plug-and-play manufacturing infrastructure with dedicated power sub-station.",
          positioning: "High-efficiency logistics and engineering ecosystem.",
          urgencyTactics: "Noting that upcoming phases will see a 7% rent hike due to expressway ramp completion.",
          crmResponsiveness: "Dedicated industrial account manager assigned within 24 hours.",
          siteVisitExperience: "Scale model presentation in corporate trailer with aerial drone footage of surrounding freight corridors.",
          closingTechnique: "Custom fit-out amortisation folded into monthly rental charges to reduce upfront tenant capex."
        }
      ],
      brokerAndChannelHandling: [
        "Industrial broker advisory meetings held quarterly with leading consultants (JLL, CBRE, Colliers, Savills).",
        "Brokerage disbursed within 30 days of lease execution and first month rent receipt."
      ],
      keyInsights: [
        "Multinational corporate tenants require strict HSE compliance, dock leveler counts (1 per 10k sqft), and fire sprinkler verification.",
        "Rapid technical response (CAD drawings, structural calculations) is the decisive factor in winning institutional leasing mandates."
      ]
    },

    customerDecisionAnalysis: {
      topBuyingReasons: [
        { rank: "1", reason: "Clear Height (32ft+ enabling 5-6 tier racking)", weight: "Critical" },
        { rank: "2", reason: "FM2 Laser-Screed Floor Load Capacity (min 5 MT/sqm)", weight: "Critical" },
        { rank: "3", reason: "Direct Expressway Proximity & Road Geometry (40-ft trailer access)", weight: "Critical" },
        { rank: "4", reason: "Number of Hydraulic Dock Levelers & 35m Truck Apron", weight: "High" },
        { rank: "5", reason: "Power Sanction Reliability & 100% DG Redundancy", weight: "High" },
        { rank: "6", reason: "Fire NOC & ESFR Ceiling Sprinkler Standards", weight: "High" },
        { rank: "7", reason: "24/7 Security, Perimeter CCTV & Dedicated Weighbridge", weight: "High" },
        { rank: "8", reason: "Competitive Base Lease Commercials & Flexible Lock-in", weight: "Medium-High" },
        { rank: "9", reason: "Green Building Credentials (LEED/IGBC) & Rooftop Solar", weight: "Medium-High" },
        { rank: "10", reason: "Industrial Zoning (MIDC / Orange/Green category clearance)", weight: "Medium" },
        { rank: "11", reason: "Water Supply Reliability & Industrial Effluent Treatment (STP/ETP)", weight: "Medium" },
        { rank: "12", reason: "Driver Dormitories, Rest Areas & Canteen Facilities", weight: "Medium" },
        { rank: "13", reason: "Future Expansion Land Contiguity Within Same Park", weight: "Medium-Low" },
        { rank: "14", reason: "Operator Asset Management & Facility Maintenance Track Record", weight: "Medium-Low" },
        { rank: "15", reason: "Prompt Single-Window Tenant Improvement Approvals", weight: "Low" }
      ],
      topObjections: [
        "Base rental rates at Grade A parks are 25–30% higher than unorganized regional sheds.",
        "Rigid 5-year lock-in terms demanded by institutional developers.",
        "Toll congestion bottlenecks on specific entry arterial roads during peak hours.",
        "Long approval cycle for hazardous chemical storage (PESO clearance requirements).",
        "Higher common area maintenance (CAM) charges in institutional parks.",
        "Limited dedicated parking spaces for small transport fleet vehicles."
      ],
      cancellationReasons: [
        "Occupier corporate restructuring or postponement of regional supply chain expansion.",
        "Delay in developer obtaining final industrial fire NOC or factory inspectorate clearance.",
        "Occupier selecting an alternative corridor with higher localized sales tax / state incentives.",
        "Inability to agree on tenant improvement (TI) capex cost sharing."
      ],
      commonComplaints: [
        "Delayed clearance at park security gates during peak morning trailer dispatch hours.",
        "Limited cellular network signal penetration inside large steel PEB warehouse structures.",
        "Inadequate driver rest area sanitation during high-volume festive seasons.",
        "Overcharging on water and power sub-metering reconciliation."
      ]
    },

    amenityBenchmarking: {
      amenityMatrix: [
        { amenity: "FM2 Laser-Screed Flooring (5 MT/sqm)", availabilityAcrossMarket: "6 of 10 parks", qualityBenchmark: "Excellent (Super-flat finish, joints reinforced)", gapOpportunity: "Provide heavy-duty 7 MT/sqm flooring for heavy machinery." },
        { amenity: "Clear Height 34–36 ft", availabilityAcrossMarket: "5 of 10 parks", qualityBenchmark: "High (Enables 6-high pallet racking)", gapOpportunity: "Standardize 36ft clear height across all modular units." },
        { amenity: "ESFR Ceiling Fire Sprinklers", availabilityAcrossMarket: "7 of 10 parks", qualityBenchmark: "Standard (K25 ESFR heads with high-flow pumps)", gapOpportunity: "Install automated in-rack sprinkler conduits for cold chain." },
        { amenity: "Hydraulic Dock Levelers", availabilityAcrossMarket: "8 of 10 parks", qualityBenchmark: "High (1 dock per 10,000 sqft)", gapOpportunity: "Add weather-sealed dock shelters with motorized dock levelers." },
        { amenity: "Concrete Truck Apron (35m+)", availabilityAcrossMarket: "6 of 10 parks", qualityBenchmark: "High (Smooth 40-ft trailer turning radius)", gapOpportunity: "Build separate dedicated multi-axle trailer parking bays." },
        { amenity: "Dedicated HT Power Substation", availabilityAcrossMarket: "5 of 10 parks", qualityBenchmark: "High (Dual feeder lines + 100% DG backup)", gapOpportunity: "Guarantee dedicated captive solar net metering agreements." },
        { amenity: "Rooftop Solar Photovoltaic Grid", availabilityAcrossMarket: "4 of 10 parks", qualityBenchmark: "Medium (Supplies 30% of daytime power)", gapOpportunity: "Deliver 100% green-power offset for ESG-mandated multinationals." },
        { amenity: "On-site 100 MT Weighbridge", availabilityAcrossMarket: "7 of 10 parks", qualityBenchmark: "Standard (Calibrated automated weighbridge)", gapOpportunity: "Integrate RFID tag automated weight logging into ERP." },
        { amenity: "Driver Dormitories & Rest Lounges", availabilityAcrossMarket: "5 of 10 parks", qualityBenchmark: "Medium (Clean showers, resting beds)", gapOpportunity: "Upgrade to air-conditioned driver rest pod lounges with subsidised canteen." },
        { amenity: "Effluent / Sewage Treatment (STP/ETP)", availabilityAcrossMarket: "8 of 10 parks", qualityBenchmark: "Standard (Compliant discharge)", gapOpportunity: "Provide zero liquid discharge (ZLD) certified infrastructure." },
        { amenity: "24/7 Security & AI Perimeter CCTV", availabilityAcrossMarket: "9 of 10 parks", qualityBenchmark: "Excellent (ANPR vehicle cameras & beam sensors)", gapOpportunity: "Deploy automated biometric driver and crew access control." },
        { amenity: "Rainwater Harvesting & Ground Recharge", availabilityAcrossMarket: "10 of 10 parks", qualityBenchmark: "Standard (Functional recharge pits)", gapOpportunity: "Achieve water-positive park certification to lower municipal utility fees." }
      ],
      projectRanking: [
        { project: competitors[0], amenityScore: "9.2/10" },
        { project: competitors[1], amenityScore: "8.9/10" },
        { project: competitors[2], amenityScore: "8.7/10" }
      ],
      exploitableGaps: [
        "Most parks lack built-in solar net-metering, leaving occupiers vulnerable to peak industrial power tariffs.",
        "Limited availability of compliant cold-chain staging bays within standard warehouse envelopes.",
        "Driver facilities are frequently neglected, causing logistics operator friction during peak dispatch seasons."
      ]
    },

    locationConnectivity: {
      infrastructureNodes: [
        { node: "National Highway / Expressway", name: "Corridor Freight Expressway", distance: "0.8 km", impact: "High positive impact, enabling non-stop multi-axle freight movement." },
        { node: "Multi-Modal Logistics Park (MMLP)", name: "Regional Inland Container Depot (ICD)", distance: "6.5 km", impact: "High impact, seamless customs clearance and rail freight link." },
        { node: "Dedicated Freight Rail Siding", name: "Industrial Freight Terminal", distance: "4.2 km", impact: "High positive impact for bulk raw material transportation." },
        { node: "Manufacturing Hub", name: "Automotive & Engineering SEZ", distance: "5.0 km", impact: "High, providing immediate supplier and vendor ecosystem." },
        { node: "Airport Cargo Terminal", name: "International Cargo Terminal", distance: "28.0 km", impact: "Medium impact, essential for high-value air freight." },
        { node: "Sea Port Connectivity", name: "Major Deep-Water Container Port", distance: "95.0 km", impact: "High impact for import-export container shipping." },
        { node: "Heavy Vehicle Toll Plaza", name: "Arterial Expressway Toll", distance: "2.1 km", impact: "Medium, key staging checkpoint." },
        { node: "Fire & Emergency Station", name: "MIDC Industrial Fire Station", distance: "2.4 km", impact: "Critical for industrial fire clearance and rapid response." },
        { node: "Power Substation", name: "220 kV State Grid Substation", distance: "1.5 km", impact: "High impact, guarantees stable continuous power supply." },
        { node: "Fuel & Commercial EV Hub", name: "Multi-Fuel & Heavy EV Charging Station", distance: "1.0 km", impact: "High, convenience for fleet refueling and electric trucks." }
      ],
      upcomingInfrastructure: [
        "New 6-lane access-controlled expressway spur opening by Q1 2027, reducing transit time to western ports by 40 minutes.",
        "Commissioning of the dedicated rail freight corridor feeder line, allowing direct container rail loading."
      ],
      appreciationPotential: "Expected 14-18% capital land value appreciation over the next 36 months, driven by logistics park demand and infrastructure expansions."
    },

    developerBenchmarking: [
      {
        developer: "IndoSpace",
        yearsInBusiness: "16 years",
        projectsDelivered: "50+ logistics parks across India",
        deliveryRecord: "95% on-time delivery across institutional phases",
        constructionQuality: "Excellent (World-class PEB engineering, FM2 super-flat floors)",
        customerSatisfaction: "8.9/10 (Highest renewal rates among multinational 3PLs)",
        financialStrength: "Very Strong (Backed by GLP and Everstone Capital)",
        litigationHistory: "Clear (Pristine regulatory compliance record)",
        developerScore: "9.1/10"
      },
      {
        developer: "Welspun One",
        yearsInBusiness: "7 years",
        projectsDelivered: "12 industrial & logistics parks",
        deliveryRecord: "90% on-time delivery with flexible BTS executions",
        constructionQuality: "Excellent (Modern sustainable engineering, EDGE certified)",
        customerSatisfaction: "8.6/10 (High tenant satisfaction in e-commerce sector)",
        financialStrength: "Strong (Backed by Welspun Group conglomerate)",
        litigationHistory: "Clear (No material industrial disputes)",
        developerScore: "8.8/10"
      },
      {
        developer: "ESR India",
        yearsInBusiness: "10 years",
        projectsDelivered: "25+ parks nationally",
        deliveryRecord: "92% on-time completion across regional nodes",
        constructionQuality: "Excellent (Standardized Grade A institutional specs)",
        customerSatisfaction: "8.7/10 (Strong international client relationships)",
        financialStrength: "Very Strong (Global logistics real estate fund manager)",
        litigationHistory: "Clear (Standard corporate filings)",
        developerScore: "8.9/10"
      }
    ],

    digitalPresence: [
      {
        project: competitors[0],
        websiteQuality: "High (Comprehensive park master plans, interactive box availability map, 360-degree virtual park tours)",
        seoVisibility: "Ranks #1 for 'Grade A warehousing in Pune/region', 'IndoSpace logistics corridor'",
        paidAdsActivity: "Active on LinkedIn and Google B2B search targeting Supply Chain & Logistics Directors",
        socialEngagement: "Active LinkedIn thought leadership highlighting ESG benchmarks and client handovers",
        virtualTours: "Drone fly-through videos and interactive 3D shed walkthroughs available online",
        googleRating: "4.5/5 (based on 96 industrial reviews)",
        portalRatings: "4.8/5 on commercial real estate portals",
        digitalScore: "8.9/10"
      },
      {
        project: competitors[1],
        websiteQuality: "Excellent (Modern interactive leasing calculator, floor loading spec sheets, direct inquiry chat)",
        seoVisibility: "Strong presence on industrial real estate search terms and logistics park queries",
        paidAdsActivity: "Targeted campaigns focused on warehouse relocation and 3PL expansion",
        socialEngagement: "High engagement with industry webinars and sustainability milestone updates",
        virtualTours: "High-resolution VR tours and drone layout simulations",
        googleRating: "4.4/5 (based on 58 reviews)",
        portalRatings: "4.7/5 on Magicbricks commercial",
        digitalScore: "8.5/10"
      }
    ],

    inventoryHealth: {
      metrics: [
        { metric: "Total Cumulative Unsold/Vacant Space", value: "410,000 sq.ft." },
        { metric: "Ready Operational Vacant Space", value: "115,000 sq.ft." },
        { metric: "Under Construction Active Vacant Space", value: "295,000 sq.ft." },
        { metric: "Months of Inventory (MOI) Supply", value: "4.3 Months (Extremely tight inventory)" },
        { metric: "Monthly Absorption Run-rate", value: "95,000 sq.ft./month" },
        { metric: "Standard Quarterly Absorption", value: "285,000 sq.ft./Quarter" },
        { metric: "Fresh Pre-Leasing Velocity", value: "Robust (65% pre-leased prior to OC)" },
        { metric: "Lease Non-Renewal / Default Rate", value: "Low (<2.0% across Grade A parks)" },
        { metric: "Expected Future Pipeline Supply (24M)", value: "2,200,000 sq.ft. planned" }
      ],
      marketVerdict: "Landlord Favourable / Undersupplied. Rapid absorption by institutional 3PL and e-commerce players creates strong pricing power for Grade A developers."
    },

    demandAnalysis: {
      buyerMix: [
        { segment: "Third-Party Logistics (3PL)", sharePercent: "45%", behaviourNote: "Leasing large boxes (50k-100k sqft) for regional hub-and-spoke operations. Sensitive to dock count and clear height." },
        { segment: "E-Commerce & Retail Fulfilment", sharePercent: "25%", behaviourNote: "Demanding 36ft clear heights for multi-tier automated racking, high power load, and 24/7 security." },
        { segment: "Automotive & Engineering Ancillary", sharePercent: "20%", behaviourNote: "Requiring heavy floor load (6 MT/sqm), overhead crane provisions, and dedicated industrial effluent systems." },
        { segment: "FMCG & Cold Chain Storage", sharePercent: "10%", behaviourNote: "Specialized cold storage temperature zones and insulated wall paneling." }
      ],
      fastestSellingConfiguration: "Grade A Box (50,000 – 80,000 sq.ft.)",
      slowestSellingConfiguration: "Basic Unorganized Sheds (<15,000 sq.ft.)",
      budgetPreference: "₹28 – ₹33/sq.ft./month (Sweet-spot for organized 3PL leasing)"
    },

    rentalInvestment: {
      rentalYields: [
        { configuration: "Small Flex Shed", averageRent: "₹26/sq.ft./month", averagePrice: "₹3,400/sq.ft.", grossYield: "9.18%", vacancyRate: "4.5% (High local SME demand)" },
        { configuration: "Standard Warehouse", averageRent: "₹30/sq.ft./month", averagePrice: "₹3,900/sq.ft.", grossYield: "9.23%", vacancyRate: "3.2% (Steady 3PL lock-in)" },
        { configuration: "Grade A Institutional Box", averageRent: "₹34/sq.ft./month", averagePrice: "₹4,200/sq.ft.", grossYield: "9.71%", vacancyRate: "2.1% (Near full occupancy)" },
        { configuration: "Built-to-Suit High Spec", averageRent: "₹38/sq.ft./month", averagePrice: "₹4,600/sq.ft.", grossYield: "9.91%", vacancyRate: "1.0% (Long 9-year lease lock-in)" }
      ],
      capitalAppreciation: "9.2% compounded annual land & asset capital appreciation over 5 years.",
      bestInvestmentOption: "Grade A Institutional Box delivers optimal cash flow stability with 9.7% yield and long institutional tenure."
    },

    futurePipeline: {
      upcomingProjects: [
        { project: "LogiNext Park Phase 1", developer: "LogiNext Infrastructure", launchTimeline: "Q3 2026", expectedPricing: "₹32/sq.ft./mo", expectedInventory: "600,000 sqft", targetSegment: "Grade A Logistics" },
        { project: "Welspun One Expansion", developer: "Welspun One", launchTimeline: "Q1 2027", expectedPricing: "₹34/sq.ft./mo", expectedInventory: "450,000 sqft", targetSegment: "E-Commerce BTS" },
        { project: "Apex Mega Logistics Park", developer: "Apex Industrial", launchTimeline: "Q2 2027", expectedPricing: "₹31/sq.ft./mo", expectedInventory: "750,000 sqft", targetSegment: "Multi-Client Freight" }
      ],
      impactAssessment: [
        { factor: "Incoming Pipeline Volume", impact: "Sufficient occupier pipeline exists; anticipated net absorption will absorb supply within 6-8 months." },
        { factor: "Expressway Expansion Impact", impact: "Shortens transit times, attracting national distribution centers previously located in farther suburbs." },
        { factor: "Base Lease Rate Impact", impact: "New institutional launches will set higher rental benchmarks (₹32–₹35/mo), lifting overall corridor yields." },
        { factor: "Secondary Shed Impact", impact: "Accelerates obsolescence of older non-compliant industrial sheds without modern fire compliance." }
      ]
    },

    swotAnalysis: [
      {
        entity: subjectProject,
        isSubjectProject: true,
        strengths: ["Direct arterial highway frontage", "Superior 36ft clear height and FM2 6 MT floor load", "100% captive solar rooftop capability"],
        weaknesses: ["Newer brand presence compared to IndoSpace", "Smaller land parcel scale than 50-acre mega parks"],
        opportunities: ["Capture fast-moving 40k-60k sqft 3PL leases that IndoSpace turns away due to large box bias", "Offer flexible fit-out amortization"],
        threats: ["Incoming supply from Welspun One Phase 2 in late 2026"]
      },
      {
        entity: competitors[0],
        isSubjectProject: false,
        strengths: ["Dominant brand leadership and tenant trust", "Proven multi-city institutional portfolio"],
        weaknesses: ["Rigid lease terms and high base rents", "Less flexible on small unit partitioning"],
        opportunities: ["Capturing mega national mandates from Amazon and DHL"],
        threats: ["Rising land scarcity preventing further contiguous expansion"]
      },
      {
        entity: competitors[1],
        isSubjectProject: false,
        strengths: ["Superior green credentials and EDGE certification", "Strong engineering execution"],
        weaknesses: ["Under-construction delay risk on phase 2 handovers"],
        opportunities: ["Winning sustainability-focused multinational tenants"],
        threats: ["Cost inflation on raw PEB steel impacting development yield"]
      },
      {
        entity: competitors[2],
        isSubjectProject: false,
        strengths: ["Massive 52-acre scale offering seamless tenant expansion", "Deep international fund backing"],
        weaknesses: ["Higher CAM operating expenses passed on to occupiers"],
        opportunities: ["Hosting regional automotive cluster assembly lines"],
        threats: ["Local traffic congestion at immediate park exit point"]
      },
      {
        entity: competitors[3],
        isSubjectProject: false,
        strengths: ["Modern box design with high clear heights", "Competitive early pre-lease discounts"],
        weaknesses: ["Longer construction timeline to full completion (2026)"],
        opportunities: ["Pre-leasing large blocks to electronics contract manufacturers"],
        threats: ["Execution timeline slip impacting pre-lease client trust"]
      },
      {
        entity: competitors[4],
        isSubjectProject: false,
        strengths: ["Lower base rental rates (₹22/mo)", "Established government industrial zone location"],
        weaknesses: ["Lack of FM2 flooring, low 24ft clear heights, no fire sprinklers"],
        opportunities: ["Attracting budget-conscious regional scrap and fabrication units"],
        threats: ["Tenant loss as environmental and fire safety enforcement intensifies"]
      }
    ],

    salesBattleCards: [
      {
        competitor: competitors[0],
        summary: "Market leader with premium brand perception but inflexible commercial terms and high base rents.",
        strengths: ["Institutional reputation", "Proven international tenant base"],
        weaknesses: ["Inflexible 7-year lock-in mandates", "High base rent at ₹32/sqft/mo"],
        customerPerception: "The gold standard for warehousing, but expensive and rigid.",
        idealCustomer: "Multinational logistics firms with Fortune 500 corporate contracts.",
        likelyObjections: [
          { objection: "IndoSpace has an established multi-city brand.", counter: "Emphasize our identical Grade A engineering (FM2 6 MT floor, 36ft clear height) at a ₹2/sqft/month saving, resulting in ₹15L annual opex savings per 50,000 sq.ft." }
        ],
        talkingPoints: [
          "Our park provides flexible modular unit options from 20,000 sq.ft., whereas IndoSpace requires minimum 75,000 sq.ft. commitments.",
          "We offer customized solar rooftop net-metering benefits directly to the tenant's power bill."
        ],
        closingStatement: "Why pay a corporate brand premium when you can get identical Grade A engineering and lower total occupancy cost with us?",
        winProbability: "68%"
      },
      {
        competitor: competitors[1],
        summary: "Modern developer with strong ESG credentials but facing a 12-month delivery runway on phase 2.",
        strengths: ["Green building design", "Strong corporate backing"],
        weaknesses: ["Phase 2 is still under construction with handover late next year"],
        customerPerception: "Great future park, but immediate ready boxes are not available.",
        idealCustomer: "Long-lead planning corporate occupiers seeking customized BTS.",
        likelyObjections: [
          { objection: "Welspun offers green building certification.", counter: "Highlight that our park is also IGBC Gold certified, ready for immediate fit-out without 12-month handover risk." }
        ],
        talkingPoints: [
          "Our facility is ready for immediate fit-out, eliminating business disruption and revenue lag.",
          "Our internal 35m concrete truck apron provides superior turnaround time compared to Welspun's multi-tenant shared staging area."
        ],
        closingStatement: "Gain operational certainty today rather than managing construction handover risks for the next four quarters.",
        winProbability: "72%"
      }
    ],

    positioningStrategy: [
      { lever: "Pricing Strategy", recommendation: "Set base lease rate at ₹29.50/sq.ft./month to undercut IndoSpace (₹32) while commanding a healthy premium over Grade B sheds (₹23).", justification: "Attracts cost-conscious 3PLs needing Grade A compliance without paying legacy brand surcharges." },
      { lever: "Clear Height & Floor Load", recommendation: "Guarantee 36ft clear height and 6 MT/sqm laser-screed FM2 flooring as standard across all modular bays.", justification: "Allows occupiers to achieve 6-high pallet racking, maximizing storage density per square foot." },
      { lever: "Truck Apron & Staging", recommendation: "Construct a 38-meter heavy-duty concrete truck apron and 1 hydraulic dock leveler per 8,000 sq.ft.", justification: "Eliminates trailer turnaround delays, a primary bottleneck for fast-turnaround 3PL operations." },
      { lever: "Power & Solar Integration", recommendation: "Install rooftop solar infrastructure with net-metering to deliver a 30% reduction in tenant daytime electricity bills.", justification: "Serves as a powerful commercial clincher for energy-intensive manufacturing and cold storage tenants." },
      { lever: "Flexible Modular Partitions", recommendation: "Engineer pre-installed firewall knock-out panels enabling seamless modular sizing from 20,000 to 100,000 sq.ft.", justification: "Captures high-margin mid-box demand that mega-park operators overlook." },
      { lever: "Industrial Broker Accelerator", recommendation: "Offer 1.5 months base rent brokerage for 5-year leases and 2.0 months for 9-year leases, settled within 21 days.", justification: "Incentivizes key industrial desks at JLL, CBRE, and Colliers to prioritize our inventory." },
      { lever: "Driver Welfare & ESG Lounge", recommendation: "Build an air-conditioned driver rest pod pavilion, subsidised cafeteria, and clean shower blocks.", justification: "Addresses ESG criteria demanded by multinational supply chain compliance audits." },
      { lever: "Fit-Out Capex Amortization", recommendation: "Offer to fund mezzanine and dock shelter installation, amortising the cost over the lease tenure at 11% IRR.", justification: "Reduces upfront capital burden for expanding logistics operators." },
      { lever: "Digital Twin & Remote Monitoring", recommendation: "Provide tenants with an IoT dashboard monitoring real-time power, water, solar generation, and CCTV feeds.", justification: "Differentiates our asset management against traditional park landlords." },
      { lever: "Fast-Track Regulatory Support", recommendation: "Provide dedicated in-house compliance assistance for factory licenses, fire renewals, and PCB consent.", justification: "Accelerates tenant operational commencement by 30 to 45 days." }
    ],

    executiveDashboard: [
      { project: subjectProject, priceRating: "Strong", salesVelocityRating: "Strong", inventoryRating: "Strong", brandRating: "Moderate", valueForMoneyRating: "Strong", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[0], priceRating: "Moderate", salesVelocityRating: "Strong", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[1], priceRating: "Moderate", salesVelocityRating: "Strong", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Moderate" },
      { project: competitors[2], priceRating: "Moderate", salesVelocityRating: "Strong", inventoryRating: "Strong", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[3], priceRating: "Strong", salesVelocityRating: "Moderate", inventoryRating: "Moderate", brandRating: "Moderate", valueForMoneyRating: "Strong", investmentRating: "Moderate", customerSatisfactionRating: "Moderate" }
    ],

    managementRecommendations: [
      { area: "Base Rent & Escalation", recommendation: "Structure leases at ₹29.50/sq.ft./month with 12% escalation every 3 years on a 5+5 year lock-in structure.", reasoning: "Strikes the optimum balance between maximum leasing velocity and long-term capital yield growth.", priority: "High" },
      { area: "Flooring Engineering", recommendation: "Pour laser-screed FM2 super-flat flooring with 6 MT/sqm point load to ensure compatibility with VNA forklifts.", reasoning: "Enables immediate occupier certification without costly floor grinding remedial work.", priority: "High" },
      { area: "Solar Rooftop Monetization", recommendation: "Deploy 1 MW rooftop solar plant via a CAPEX/RESCO model, selling green power to occupiers at a 15% discount to grid tariffs.", reasoning: "Generates an additional recurring revenue stream while fulfilling tenant sustainability mandates.", priority: "High" },
      { area: "Truck Apron Optimization", recommendation: "Maintain minimum 38m concrete apron depth with dedicated staging lanes for 15 multi-axle trailers.", reasoning: "Directly solves trailer congestion during morning dispatch windows, a major tenant selection criterion.", priority: "High" },
      { area: "Industrial Broker Program", recommendation: "Host monthly industrial broker briefings for CBRE, JLL, and Colliers industrial teams, offering accelerated commission release.", reasoning: "Secures top-of-mind recall for incoming corporate RFPs in the corridor.", priority: "High" },
      { area: "Water & Fire Independence", recommendation: "Install dual 500,000-litre underground fire reservoirs and automated diesel pumps compliant with NBC & NFPA guidelines.", reasoning: "Ensures immediate fire NOC compliance and lowers occupier insurance premiums.", priority: "High" },
      { area: "Modular Box Partitioning", recommendation: "Design primary PEB bays with intermediate columns spaced at 24m x 12m to allow flexible 20k, 40k, or 80k sq.ft. box configurations.", reasoning: "Reduces inventory drag by accommodating diverse tenant size requirements.", priority: "Medium" },
      { area: "Driver Rest Infrastructure", recommendation: "Commission an on-site driver rest pavilion with sanitation facilities and a clean canteen.", reasoning: "Improves ESG audit ratings required by Fortune 500 supply chain operators.", priority: "Medium" },
      { area: "Digital Leasing Outreach", recommendation: "Target supply chain VPs, logistics heads, and corporate real estate directors on LinkedIn and industry portals.", reasoning: "Builds a direct tenant pipeline reducing dependency on external sole agents.", priority: "Medium" },
      { area: "Statutory Escrow & Zoning", recommendation: "Maintain clear single-window documentation for industrial zoning, MIDC approvals, and environmental clearances.", reasoning: "Eliminates tenant legal diligence delays and speeds up lease execution.", priority: "High" }
    ]
  };
}
