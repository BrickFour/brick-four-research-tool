import { MarketResearchReport, CompetitorResearchReport, ResearchFormData } from "./types";
import { generateIndustrialMarketResearch, generateIndustrialCompetitorResearch } from "./services/industrial_data_generator";
import { generateCommercialMarketResearch, generateCommercialCompetitorResearch } from "./services/commercial_data_generator";

/**
 * Generates dynamic, highly realistic dummy data for Market Research
 * in Institutional Format (JLL / Knight Frank / ANAROCK Style)
 */
export function generateMarketResearch(form: ResearchFormData): MarketResearchReport {
  if (form.propertyType === "industrial") {
    return generateIndustrialMarketResearch(form);
  }
  if (form.propertyType === "commercial") {
    return generateCommercialMarketResearch(form);
  }
  return generateResidentialMarketResearch(form);
}

function generateResidentialMarketResearch(form: ResearchFormData): MarketResearchReport {
  const { targetArea, websiteUrl, date } = form;
  
  return {
    companyName: "",
    industry: "",
    reportType: "Market Research",
    date: date,
    targetArea: targetArea,
    websiteUrl: websiteUrl,
    microMarketSnapshot: {
      metrics: [
        { metric: "Total Active Projects", estimate: "22–26" },
        { metric: "Total Estimated Inventory", estimate: "~3,800 – 4,300 units" },
        { metric: "Primary vs Secondary Split", estimate: "45% Primary / 55% Resale" },
        { metric: "Configuration Split", estimate: "1 BHK: 8% | 2 BHK: 42% | 3 BHK: 38% | 4 BHK+: 12%" },
        { metric: "Market Positioning", estimate: "Upper Mid → Premium (dominant), selective Luxury pockets" }
      ],
      marketPositioning: "Upper Mid → Premium (dominant), selective Luxury pockets",
      keyObservations: [
        "Mature micro-market with limited land parcels, which supports long-term baseline values.",
        "High redevelopment-driven supply leading to premium quality standards.",
        "Strong end-user driven demand + stable investor interest in prime zones.",
        `Premiumization trend across the greater ${targetArea} corridor and adjacent high-growth nodes.`
      ]
    },
    projectIntelligence: {
      projects: [
        {
          project: "Kumar Hill View",
          developer: "Kumar Properties",
          stage: "Under Construction",
          possession: "2026",
          units: "~220",
          activeInventory: "~65",
          bhk2: "800 sqft | ₹1.15 Cr",
          bhk3: "1100 sqft | ₹1.65 Cr",
          sqftPrice: "₹14,500"
        },
        {
          project: "Vanaz Corner Redev",
          developer: "Local Dev Cluster",
          stage: "Under Construction",
          possession: "2025",
          units: "~150",
          activeInventory: "~40",
          bhk2: "750 sqft | ₹1.05 Cr",
          bhk3: "1050 sqft | ₹1.50 Cr",
          sqftPrice: "₹14,000"
        },
        {
          project: "Amit Ved Vihar Redev",
          developer: "Amit Enterprises",
          stage: "Under Construction",
          possession: "2026",
          units: "~180",
          activeInventory: "~55",
          bhk2: "820 sqft | ₹1.20 Cr",
          bhk3: "1150 sqft | ₹1.75 Cr",
          sqftPrice: "₹15,000"
        },
        {
          project: "Pandit Javdekar Projects (Cluster)",
          developer: "PJC Developers",
          stage: "UC/Ready",
          possession: "2025–2027",
          units: "~300",
          activeInventory: "~90",
          bhk2: "850 sqft | ₹1.35 Cr",
          bhk3: "1200 sqft | ₹2.00 Cr",
          sqftPrice: "₹16,000–17,500"
        },
        {
          project: "Shree Bal Developers Redev",
          developer: "Shree Bal",
          stage: "Under Construction",
          possession: "2025",
          units: "~120",
          activeInventory: "~30",
          bhk2: "780 sqft | ₹1.10 Cr",
          bhk3: "1080 sqft | ₹1.60 Cr",
          sqftPrice: "₹14,200"
        },
        {
          project: "Ravetkar Group Projects",
          developer: "Ravetkar",
          stage: "Under Construction",
          possession: "2026",
          units: "~200",
          activeInventory: "~60",
          bhk2: "900 sqft | ₹1.45 Cr",
          bhk3: "1250 sqft | ₹2.20 Cr",
          sqftPrice: "₹17,000–18,000"
        },
        {
          project: "Luxury Boutique Pockets",
          developer: "Boutique Devs",
          stage: "Ready/UC",
          possession: "2024–2026",
          units: "~80",
          activeInventory: "~15",
          bhk2: "NA",
          bhk3: "1500 sqft | ₹3.2 Cr",
          sqftPrice: "₹21,000–24,000"
        }
      ],
      aggregatedSupply: [
        { metric: "Total Inventory (Primary)", value: "~1,900 units" },
        { metric: "2 BHK Supply", value: "~800 units" },
        { metric: "3 BHK Supply", value: "~720 units" },
        { metric: "4 BHK+ Supply", value: "~230 units" }
      ]
    },
    pricingBenchmarking: {
      priceSpectrum: [
        { category: "Lowest Priced", sqftPrice: "₹11,500 (older resale)" },
        { category: "Highest Priced", sqftPrice: "₹24,000 (luxury boutique)" },
        { category: "Market Average", sqftPrice: "₹15,800 – ₹16,500" }
      ],
      segmentClassification: [
        { segment: "Mid Segment", priceBand: "₹11,500 – ₹13,500", typicalProduct: "Old resale / basic redevelopment" },
        { segment: "Upper Mid", priceBand: "₹13,500 – ₹16,000", typicalProduct: "Standard 2/3 BHK under construction" },
        { segment: "Premium", priceBand: "₹16,000 – ₹19,000", typicalProduct: "Branded developers & high-end redev" },
        { segment: "Luxury", priceBand: "₹19,000 – ₹24,000", typicalProduct: "Low-density exclusive pockets" }
      ],
      priceGapAnalysis: [
        { transition: "Mid → Upper Mid", gapPercent: "~18%" },
        { transition: "Upper Mid → Premium", gapPercent: "~15%" },
        { transition: "Premium → Luxury", gapPercent: "~25–30%" }
      ]
    },
    demandSupplyAnalysis: {
      supplyDistribution: [
        "2 BHK: 42% (Highest overall supply within pipeline)",
        "3 BHK: 38% (Highly balanced absorption velocity)",
        "1 BHK: 8% (Minimal, highly niche developer focus)",
        "4 BHK+: 12% (Emerging segment targeting luxury upgrades)"
      ],
      demandIndicators: [
        { metric: "Resale Inventory Depth", insight: "High (~1,500+ units)" },
        { metric: "Absorption Rate", insight: "Moderate (3–5% active stock absorbed monthly)" },
        { metric: "Buyer Type", insight: "70% End-users upgrading regionally, 30% local investors" }
      ],
      builderQoQSales: [
        { builder: "Kumar Properties", unitsSoldQoQ: "120 Units", marketShare: "32%" },
        { builder: "Ravetkar Group", unitsSoldQoQ: "85 Units", marketShare: "23%" },
        { builder: "Amit Enterprises", unitsSoldQoQ: "70 Units", marketShare: "19%" },
        { builder: "PJC Developers", unitsSoldQoQ: "60 Units", marketShare: "16%" },
        { builder: "Other Local Developers", unitsSoldQoQ: "40 Units", marketShare: "10%" }
      ],
      keyInsights: [
        "Oversupplied segment: 2 BHK homes in the 750–850 sqft range facing heavy volume pressure.",
        "Fastest moving segment: Compact 3 BHK units (1000–1200 sqft) moving quickly.",
        "Upgrade demographic driving high demand for exclusive 3 BHK and premium 4 BHK layouts."
      ]
    },
    rentalYieldAnalysis: {
      monthlyRent: [
        { configuration: "1 BHK", rent: "₹15,000 – ₹20,000" },
        { configuration: "2 BHK", rent: "₹25,000 – ₹35,000" },
        { configuration: "3 BHK", rent: "₹35,000 – ₹55,000" }
      ],
      yieldCalculation: [
        { config: "1 BHK", avgPrice: "₹70L", annualRent: "₹2.1L", yield: "3.0%" },
        { config: "2 BHK", avgPrice: "₹1.2 Cr", annualRent: "₹3.6L", yield: "3.0%" },
        { config: "3 BHK", avgPrice: "₹1.8 Cr", annualRent: "₹5.4L", yield: "3.0%" }
      ],
      investorInsight: [
        "Best yield liquidity: 2 BHK (highly consistent tenant demand + fast leasing velocity).",
        "Capital appreciation champion: Compact 3 BHK apartments in core residential clusters.",
        `Gross rental yields average 3.0% in ${targetArea}, characteristic of premium residential zones.`
      ]
    },
    priceTrendAnalysis: {
      movement: [
        { period: "Q2 2025", sqftPrice: "₹14,200" },
        { period: "Q3 2025", sqftPrice: "₹14,800" },
        { period: "Q4 2025", sqftPrice: "₹15,500" },
        { period: "Q1 2026", sqftPrice: "₹16,200" },
        { period: "Q2 2026", sqftPrice: "₹16,500" }
      ],
      growthMetrics: [
        { metric: "QoQ Growth Rate", value: "~3–5%" },
        { metric: "YoY Growth Rate", value: "~14–16%" }
      ],
      conclusion: "The market is in a rising phase (Late Growth Stage) driven by rapid redevelopment and premiumization. Price acceleration is expected to transition into a stable baseline."
    },
    newLaunchRisk: {
      upcomingSupply: [
        { category: "Redevelopment Pipeline", estimate: "~1,500–2,000 units" },
        { category: "New Greenfield Launches", estimate: "8–10 projects within 12–18 months" }
      ],
      expectedPricing: "₹15,500 – ₹18,500 per sqft for general premium stock, going up to ₹20,000+ for luxury.",
      impactAssessment: [
        { factor: "High pipeline volume", impact: "Temporary short-term supply pressure on standard 2 BHK stock." },
        { factor: "Limited land availability", impact: "Strong support for baseline asset valuations over the 5-year cycle." },
        { factor: "Redevelopment pace", impact: "Establishes a uniform premium pricing floor across the sub-market." }
      ],
      insight: "Prices are highly resilient and likely to stabilize or climb slowly rather than contract. Short-term absorption cycles may lengthen slightly."
    },
    developerStrategy: {
      idealConfigurationMix: [
        "60% → Compact 3 BHK (1000–1200 sqft)",
        "30% → Premium 2 BHK (800–900 sqft)",
        "10% → Exclusive 3.5 / 4 BHK+ Penthouses"
      ],
      idealTicketSize: [
        { segment: "Premium 2 BHK", ticketSize: "₹1.1 – ₹1.4 Cr" },
        { segment: "Compact 3 BHK", ticketSize: "₹1.6 – ₹2.2 Cr" }
      ],
      pricingStrategy: "Enter at ₹15,500 – ₹16,500/sqft to sustain a healthy competitive buffer of 5–8% compared to branded developers. Avoid pricing too high unless backed by elite delivery.",
      differentiationStrategy: [
        { lever: "Product Layout", recommendation: "Optimize carpet efficiencies (zero passage wastage) and maintain clean open vistas." },
        { lever: "Functional Amenities", recommendation: "Prioritize senior citizen seating decks, co-working lounges, and fast EV charge ports." },
        { lever: "Parking Allocation", recommendation: "Provide exactly 2 dedicated car parks for every 3 BHK unit to circumvent street space constraints." }
      ],
      avoid: [
        "Overloading pipeline with standard 2 BHK inventory under 750 sqft.",
        "Attempting high-luxury premium pricing without exceptional branding.",
        "Launching poorly ventilated layouts with low carpet efficiency."
      ]
    },
    finalInvestmentSummary: {
      idealBuyerProfile: [
        "End-users looking to upgrade to larger configurations",
        "Long-term investors seeking wealth preservation",
        "NRIs seeking rental yield and capital appreciation"
      ],
      marketPosition: [
        `Highly mature, premium defensive micro-market within ${targetArea}.`,
        "Strong upgrade-driven consumer base ensuring resilient baseline demand."
      ],
      keyCatalysts: [
        "Upcoming metro rail extension reducing travel time to commercial hubs",
        "Limited layout options causing localized land scarcity",
        "Robust job creation in neighboring business corridors"
      ],
      keyRisks: [
        "Temporary supply oversupply pressure from concurrent launches",
        "Tightening of regulatory norms causing project launch delays"
      ],
      strategicTakeaways: [
        "Primarily a Capital Appreciation market with stable price appreciation rather than high cash yields.",
        "The 3 BHK configuration is the key driver of local market absorption.",
        "Short-term supply pressure exists, but limited land guarantees a robust long-term outlook."
      ],
      finalVerdict: "The micro-market presents an attractive entry window for developers and investors alike. High upgrade-driven demand coupled with upcoming infrastructure catalysts justifies a clear Buy rating for well-executed projects."
    }
  };
}

/**
 * Generates dynamic, highly realistic dummy data for Competitor Research
 */
export function generateCompetitorResearch(form: ResearchFormData): CompetitorResearchReport {
  if (form.propertyType === "industrial") {
    return generateIndustrialCompetitorResearch(form);
  }
  if (form.propertyType === "commercial") {
    return generateCommercialCompetitorResearch(form);
  }
  return generateResidentialCompetitorResearch(form);
}

function generateResidentialCompetitorResearch(form: ResearchFormData): CompetitorResearchReport {
  const { targetArea, websiteUrl, date } = form;

  const subjectProject = "Apex Heights";
  const competitors = [
    "Shanti Niketan",
    "VTP Sierra",
    "Kohinoor President",
    "Verdant Manor",
    "Sobha Elanza"
  ];

  return {
    companyName: subjectProject,
    industry: "Real Estate",
    reportType: "Competitor Research",
    date: date,
    targetArea: targetArea,
    websiteUrl: websiteUrl || "",

    competitiveOverview: {
      marketComposition: [
        { category: "Total Active Projects", count: "14", sharePercent: "100%" },
        { category: "New Launches (Last 12M)", count: "3", sharePercent: "21%" },
        { category: "Under Construction", count: "8", sharePercent: "57%" },
        { category: "Ready Possession", count: "3", sharePercent: "22%" },
        { category: "Luxury Segment (> ₹2.5 Cr)", count: "2", sharePercent: "14%" },
        { category: "Premium Segment (₹1.5 - 2.5 Cr)", count: "6", sharePercent: "43%" },
        { category: "Mid-Income Segment (₹1.0 - 1.5 Cr)", count: "4", sharePercent: "29%" },
        { category: "Affordable Segment (< ₹1.0 Cr)", count: "2", sharePercent: "14%" }
      ],
      inventoryEstimates: [
        { metric: "Total Cumulative Supply", value: "2,450 Units" },
        { metric: "Total Unsold Inventory", value: "680 Units" },
        { metric: "Annual Absorption Velocity", value: "480 Units/Yr" },
        { metric: "Market Concentration Index", value: "High (Top 3 developers control 62% share)" },
        { metric: "Micro-market Maturity Stage", value: "Late-Growth / Stable" }
      ],
      competitiveIntensityScore: "7.2/10 (High overall intensity driven by branded developers competing in the premium segment)",
      keyObservations: [
        "Branded national developers have captured substantial market share over local players due to superior execution records.",
        "Over 60% of current demand is upgrade-driven, looking specifically for premium 3 BHK units with extensive deck space.",
        "Average price realization has increased by 8.5% YoY, reflecting strong micro-market demand despite overall supply expansion."
      ]
    },

    competitorDatabase: [
      {
        project: competitors[0],
        developer: "Shanti Developers",
        distance: "0.8 km",
        projectType: "Premium",
        launchYear: "2023",
        possession: "Dec 2026",
        status: "Under Construction",
        reraStatus: "Registered (P52100012345)",
        landParcel: "3.2 acres",
        towersFloors: "4 towers / G+22 floors",
        totalUnits: "320",
        unitsSold: "240",
        unsoldInventory: "80",
        constructionProgress: "65%"
      },
      {
        project: competitors[1],
        developer: "VTP Realty",
        distance: "1.2 km",
        projectType: "Premium",
        launchYear: "2024",
        possession: "Jun 2027",
        status: "Under Construction",
        reraStatus: "Registered (P52100098765)",
        landParcel: "5.5 acres",
        towersFloors: "6 towers / G+28 floors",
        totalUnits: "540",
        unitsSold: "310",
        unsoldInventory: "230",
        constructionProgress: "40%"
      },
      {
        project: competitors[2],
        developer: "Kohinoor Group",
        distance: "1.5 km",
        projectType: "Mid-Income",
        launchYear: "2022",
        possession: "Ready",
        status: "Ready Possession",
        reraStatus: "Completed (P52100034567)",
        landParcel: "2.8 acres",
        towersFloors: "3 towers / G+18 floors",
        totalUnits: "220",
        unitsSold: "215",
        unsoldInventory: "5",
        constructionProgress: "100%"
      },
      {
        project: competitors[3],
        developer: "Verdant Group",
        distance: "1.9 km",
        projectType: "Luxury",
        launchYear: "2024",
        possession: "Dec 2028",
        status: "New Launch",
        reraStatus: "Registered (P52100045612)",
        landParcel: "4.0 acres",
        towersFloors: "2 towers / G+32 floors",
        totalUnits: "180",
        unitsSold: "60",
        unsoldInventory: "120",
        constructionProgress: "15%"
      },
      {
        project: competitors[4],
        developer: "Sobha Developers",
        distance: "2.0 km",
        projectType: "Luxury",
        launchYear: "2023",
        possession: "Mar 2027",
        status: "Under Construction",
        reraStatus: "Registered (P52100023419)",
        landParcel: "6.2 acres",
        towersFloors: "5 towers / G+25 floors",
        totalUnits: "400",
        unitsSold: "290",
        unsoldInventory: "110",
        constructionProgress: "55%"
      }
    ],

    productConfiguration: {
      configurations: [
        { project: competitors[0], configuration: "2 BHK", carpetArea: "780 sqft", builtUpArea: "1050 sqft", ticketSize: "₹1.15 Cr", ratePerCarpetSqft: "₹14,743", floorPlanEfficiency: "74%" },
        { project: competitors[0], configuration: "3 BHK", carpetArea: "1050 sqft", builtUpArea: "1420 sqft", ticketSize: "₹1.65 Cr", ratePerCarpetSqft: "₹15,714", floorPlanEfficiency: "73.9%" },
        { project: competitors[1], configuration: "2 BHK", carpetArea: "810 sqft", builtUpArea: "1100 sqft", ticketSize: "₹1.22 Cr", ratePerCarpetSqft: "₹15,061", floorPlanEfficiency: "73.6%" },
        { project: competitors[1], configuration: "3 BHK", carpetArea: "1120 sqft", builtUpArea: "1510 sqft", ticketSize: "₹1.78 Cr", ratePerCarpetSqft: "₹15,892", floorPlanEfficiency: "74.1%" },
        { project: competitors[2], configuration: "2 BHK", carpetArea: "750 sqft", builtUpArea: "1020 sqft", ticketSize: "₹1.05 Cr", ratePerCarpetSqft: "₹14,000", floorPlanEfficiency: "73.5%" },
        { project: competitors[3], configuration: "3 BHK", carpetArea: "1350 sqft", builtUpArea: "1850 sqft", ticketSize: "₹2.45 Cr", ratePerCarpetSqft: "₹18,148", floorPlanEfficiency: "72.9%" }
      ],
      marketAverages: [
        { metric: "Average 2 BHK Carpet Area", value: "780 sqft" },
        { metric: "Average 3 BHK Carpet Area", value: "1,173 sqft" },
        { metric: "Average Premium Rate per Carpet sqft", value: "₹15,640/sqft" },
        { metric: "Average Floor Plan Efficiency", value: "73.8%" }
      ]
    },

    pricingIntelligence: {
      priceBenchmark: [
        { metric: "Lowest Price in Radius", value: "₹12,800/sqft (Carpet)" },
        { metric: "Highest Price in Radius", value: "₹19,500/sqft (Carpet - Luxury Block)" },
        { metric: "Average Price in Radius", value: "₹15,200/sqft (Carpet)" },
        { metric: "Median Price in Radius", value: "₹15,100/sqft (Carpet)" },
        { metric: "Weighted Average Price", value: "₹15,450/sqft (Carpet)" },
        { metric: "Launch Price Average (Blended)", value: "₹13,800/sqft" },
        { metric: "Current Price Average (Blended)", value: "₹15,200/sqft" },
        { metric: "Average Annual Appreciation", value: "8.5%" }
      ],
      developerPricingStrategy: [
        { project: competitors[0], strategy: "Premium Pricing", rationale: "Maintains high prices to reflect superior construction quality and premium brand perception." },
        { project: competitors[1], strategy: "Market Penetration", rationale: "Launched with hyper-competitive early bird pricing to rapidly capture volume and kickstart development velocity." },
        { project: competitors[2], strategy: "Value Optimization", rationale: "Keeps pricing tight to capture price-sensitive local upgraders from older neighborhoods." }
      ],
      commercialLevers: [
        { lever: "Negotiation Margin", prevalence: "Selective", typicalValue: "2% - 3.5% for serious buyers during closure meetings." },
        { lever: "Spot Booking Discounts", prevalence: "Common", typicalValue: "₹1,00,000 to ₹2,50,000 off on immediate token payment." },
        { lever: "Festive Season Packages", prevalence: "Selective", typicalValue: "Free gold coin, modular kitchen upgrade, or zero stamp duty charges." },
        { lever: "Channel Partner (CP) Commissions", prevalence: "Common", typicalValue: "2.5% to 4.0% base, with tiered accelerators up to 6.0% for high volume." },
        { lever: "Subvention / Construction Linked Plans (CLP)", prevalence: "Common", typicalValue: "10:90 or 20:80 customized possession-linked payment structures." },
        { lever: "Assured Rental Guarantees", prevalence: "Rare", typicalValue: "₹25,000/month for 12 months for select ready inventory." }
      ]
    },

    salesStrategyAnalysis: {
      mysteryShopFindings: [
        {
          project: competitors[0],
          salesPitch: "Highlighting superior Vastu-compliant layouts, low density, and elite local community composition.",
          usp: "Largest carpet efficiency and widest balconies in Kothrud.",
          positioning: "Aspirational luxury home for generational local families.",
          urgencyTactics: "Price hike letters shown from corporate office, claiming limited availability of 'Vastu-perfect' east-facing units.",
          crmResponsiveness: "Highly active. Immediate WhatsApp brochure delivery, followed by personalized call within 4 hours.",
          siteVisitExperience: "Premium air-conditioned experience center, dynamic touch-table model, mock apartment visit with premium finishing.",
          closingTechnique: "Dual-layer closing (Sales Manager followed by 'closing specialist' offering exclusive management discount)."
        },
        {
          project: competitors[1],
          salesPitch: "Highlighting extensive 2-acre central landscape amenities, modern high-rise lifestyle, and maximum sizing.",
          usp: "Vast bento-style clubhouse and smart home features.",
          positioning: "Premium lifestyle hub with active sports academies for children.",
          urgencyTactics: "Inventory countdown board visible in the lobby, emphasizing specific high floors selling out rapidly.",
          crmResponsiveness: "Intense. 3-4 automated SMS/WhatsApp alerts in the first 48 hours, followed by CP follow-up calls.",
          siteVisitExperience: "High-volume sales office, interactive VR goggles showing panoramic views from 20th floor.",
          closingTechnique: "Package builder logic where stamp duty, registration, or car parks are progressively discounted to hit target budget."
        }
      ],
      brokerAndChannelHandling: [
        "CP brokerage paid within 30 days of 10% payment clearance to secure local loyalty.",
        "Monthly developer-sponsored CP dinners and direct broker app updates."
      ],
      keyInsights: [
        "Competitors use interactive digital tools (VR / mock touchscreens) to increase emotional conversion during site visits.",
        "Strict follow-up frequency (WhatsApp, phone) in the first 48 hours is critical to prevent site visit interest decay."
      ]
    },

    customerDecisionAnalysis: {
      topBuyingReasons: [
        { rank: "1", reason: "Developer Brand Reputation & Execution Record", weight: "Critical" },
        { rank: "2", reason: "Proximity to Metro and Key Arterial Roads", weight: "Critical" },
        { rank: "3", reason: "Carpet Area Efficiency & Balanced Layouts", weight: "High" },
        { rank: "4", reason: "Quality of Premium Clubhouse and Sports Amenities", weight: "High" },
        { rank: "5", reason: "Open Scenic Views & Clear Balcony Vistas", weight: "High" },
        { rank: "6", reason: "Security and Closed Gated Community Vibe", weight: "High" },
        { rank: "7", reason: "Construction Stage Progress & Delivery Confidence", weight: "Medium-High" },
        { rank: "8", reason: "Reasonable Price Realization Relative to Peers", weight: "Medium-High" },
        { rank: "9", reason: "Flexibility of Payment Schedules (CLP/Possession-linked)", weight: "Medium" },
        { rank: "10", reason: "Vastu-Compliance of Main Door & Kitchen placement", weight: "Medium" },
        { rank: "11", reason: "Adequate Covered Car Parking Allocation", weight: "Medium" },
        { rank: "12", reason: "Water Supply Reliability & Local Utility Infrastructure", weight: "Medium" },
        { rank: "13", reason: "Low Density & Fewer Apartments per Floor", weight: "Medium-Low" },
        { rank: "14", reason: "CP / Referral Recommendations", weight: "Medium-Low" },
        { rank: "15", reason: "Exclusive Initial Launch Launch Promos", weight: "Low" }
      ],
      topObjections: [
        "Premium rates are 10-15% higher than similar configurations in secondary lanes.",
        "Congested access roads leading to main arterial highways.",
        "High maintenance charges expected due to extensive clubhouse facilities.",
        "Long construction runway remaining (possession > 3 years out).",
        "Limited customizations allowed inside apartments.",
        "Higher floors carry excessive floor-rise premiums."
      ],
      cancellationReasons: [
        "Inability of buyer to secure expected bank home loan sanction limits.",
        "Delay in developer achieving critical construction milestones.",
        "Sudden change in buyer's professional posting or location.",
        "Stricter tax deduction rules affecting second home investor calculations."
      ],
      commonComplaints: [
        "Lack of transparency regarding final carpet area changes in RERA filings.",
        "Slow speed of responding to queries post token booking payment.",
        "Inadequate parking allocation sizes for larger SUV vehicles.",
        "Deviation from sample flat finishes in actual master specifications."
      ]
    },

    amenityBenchmarking: {
      amenityMatrix: [
        { amenity: "Gated Security & CCTV", availabilityAcrossMarket: "10 of 10 projects", qualityBenchmark: "Excellent (AI-enabled video analytics)", gapOpportunity: "Establish custom facial recognition entry gates." },
        { amenity: "Premium Clubhouse (>15k sqft)", availabilityAcrossMarket: "4 of 10 projects", qualityBenchmark: "High (Multi-level sports + lounge space)", gapOpportunity: "Add dedicated micro-theatre and soundproof podcast recording rooms." },
        { amenity: "Swimming Pool", availabilityAcrossMarket: "7 of 10 projects", qualityBenchmark: "Medium (Standard lap pool)", gapOpportunity: "Create an exclusive temperature-controlled semi-covered pool." },
        { amenity: "Co-working Space & Wi-Fi Lounge", availabilityAcrossMarket: "5 of 10 projects", qualityBenchmark: "Medium (Shared business center)", gapOpportunity: "Integrate high-speed pods with video conference facilities." },
        { amenity: "EV Charging Infrastructure", availabilityAcrossMarket: "6 of 10 projects", qualityBenchmark: "Medium (2-3 common bays)", gapOpportunity: "Provide dedicated EV charger wiring to every individual car park." },
        { amenity: "Kids Play Area & Crèche", availabilityAcrossMarket: "8 of 10 projects", qualityBenchmark: "Medium (Outdoor sand pit)", gapOpportunity: "Develop an indoor soft-play sensory arena with professional child-care ties." },
        { amenity: "Senior Citizen Seating Deck", availabilityAcrossMarket: "9 of 10 projects", qualityBenchmark: "Standard (Benches + reflexology path)", gapOpportunity: "Incorporate quiet meditation gazebos with custom landscaping." },
        { amenity: "Fitness Center / Fully Equipped Gym", availabilityAcrossMarket: "8 of 10 projects", qualityBenchmark: "High (Branded equipment, e.g. Precor)", gapOpportunity: "Include dedicated spinning and open-air yoga decks." },
        { amenity: "Rooftop Party Deck / Skyline Lounge", availabilityAcrossMarket: "3 of 10 projects", qualityBenchmark: "Medium (Barbeque counters)", gapOpportunity: "Deliver an fully designed glass-paneled observation deck." },
        { amenity: "Rainwater Harvesting & STP", availabilityAcrossMarket: "10 of 10 projects", qualityBenchmark: "Standard (Functional systems)", gapOpportunity: "Implement 100% water recyclability with zero waste discharge certification." },
        { amenity: "Smart Home Automation", availabilityAcrossMarket: "2 of 10 projects", qualityBenchmark: "High (Alexa-integrated locks and lights)", gapOpportunity: "Provide complete app-controlled security, video doorbells, and gas leak sensors." },
        { amenity: "Pet Park & Grooming Station", availabilityAcrossMarket: "1 of 10 projects", qualityBenchmark: "Low (Small turf patch)", gapOpportunity: "Design a fully zoned sensory dog agility park with dedicated cleanup area." }
      ],
      projectRanking: [
        { project: competitors[0], amenityScore: "8.5/10" },
        { project: competitors[1], amenityScore: "8.2/10" },
        { project: competitors[4], amenityScore: "7.9/10" }
      ],
      exploitableGaps: [
        "Uncontrolled water recycling/backup guarantees (water stress is a local pain point in summers).",
        "No competitor delivers robust EV infrastructure directly to private residential car parks.",
        "Child care / crèche facilities are under-designed despite 60% of buyers being double-income nuclear families."
      ]
    },

    locationConnectivity: {
      infrastructureNodes: [
        { node: "Metro Station", name: "Kothrud Metro Hub", distance: "0.6 km", impact: "High positive impact, connecting the micro-market directly to central city business districts." },
        { node: "Arterial Highway", name: "Paud Road / Mumbai-Bangalore Bypass", distance: "1.2 km", impact: "High impact, allowing rapid bypass exit for inter-city travel." },
        { node: "IT & Business Hub", name: "Hinjewadi Tech Park Phase 1", distance: "12.5 km", impact: "Medium-High, driving substantial renter and premium end-user upgrade demand." },
        { node: "Elite School", name: "Loyola High School", distance: "4.5 km", impact: "Medium, highly favored by young premium families." },
        { node: "Hospital", name: "Sahyadri Super Specialty Hospital", distance: "1.1 km", impact: "High impact, critical for senior citizen demographic upgrades." },
        { node: "Premium Mall", name: "Pavillion Mall", distance: "5.2 km", impact: "Medium-High, primary retail and leisure draw." },
        { node: "Supermarket", name: "Star Bazaar", distance: "0.4 km", impact: "High, daily convenience shopping node." },
        { node: "Green Lung / Park", name: "Kamla Nehru Park", distance: "2.3 km", impact: "Medium, local recreation node." },
        { node: "University", name: "Savitribai Phule Pune University", distance: "6.0 km", impact: "Medium, premium educational landmark." },
        { node: "Airport Link", name: "Pune International Airport", distance: "16.8 km", impact: "Medium-Low, steady transit point." }
      ],
      upcomingInfrastructure: [
        "Pune Metro Line 2 Extension expected to complete by Q3 2027, reducing travel times to eastern suburbs by 35%.",
        "Widening of key access corridor road from 12m to 24m, easing commuter congestion."
      ],
      appreciationPotential: "Expected 18-22% capital appreciation over the next 36 months, fueled by limited residential land plots, infrastructural upgrades, and the high-density tech corridor integration."
    },

    developerBenchmarking: [
      {
        developer: "Shanti Developers",
        yearsInBusiness: "18 years",
        projectsDelivered: "24 projects",
        deliveryRecord: "90% on-time delivery across standard phases",
        constructionQuality: "Good (Consistent Grade-A finishes, minor plaster complaints)",
        customerSatisfaction: "7.8/10 (High trust in local Pune market)",
        financialStrength: "Stable (Moderate debt levels, funded primarily via customer receivables)",
        litigationHistory: "Clear (No major active consumer or RERA litigations)",
        developerScore: "8.0/10"
      },
      {
        developer: "VTP Realty",
        yearsInBusiness: "15 years",
        projectsDelivered: "38 projects",
        deliveryRecord: "85% on-time delivery, occasional delay in peripheral facilities",
        constructionQuality: "Excellent (Highly standardized formwork construction, superior structural integrity)",
        customerSatisfaction: "8.1/10 (Highly active channel partner advocacy)",
        financialStrength: "Strong (Strong credit ratings, substantial backing from major banks)",
        litigationHistory: "Minor (2 active RERA disputes regarding delay in minor open layout areas)",
        developerScore: "8.3/10"
      },
      {
        developer: "Kohinoor Group",
        yearsInBusiness: "25 years",
        projectsDelivered: "45 projects",
        deliveryRecord: "95% on-time delivery, stellar record of early handovers",
        constructionQuality: "Standard (Good durable finishes, standard fixtures)",
        customerSatisfaction: "8.4/10 (Very high brand loyalty and referral rates)",
        financialStrength: "Strong (Highly liquid, zero-debt rating on core residential verticals)",
        litigationHistory: "Clear (Completely settled RERA files)",
        developerScore: "8.5/10"
      }
    ],

    digitalPresence: [
      {
        project: competitors[0],
        websiteQuality: "High (Dedicated fast portal, interactive floor-plan selector, dynamic pricing estimator)",
        seoVisibility: "Ranks top 3 for regional terms like 'Luxury flats in Kothrud', '3 BHK apartments Pune'",
        paidAdsActivity: "Moderate active campaigns on Google Search Network targeting mid-funnel keywords",
        socialEngagement: "Highly active on Instagram and LinkedIn with video walk-throughs and customer testimonials",
        virtualTours: "Standard 360-degree tour available on website",
        googleRating: "4.4/5 (based on 182 reviews)",
        portalRatings: "4.5/5 on 99acres with verified status",
        digitalScore: "8.2/10"
      },
      {
        project: competitors[1],
        websiteQuality: "Excellent (Customized experiential interface, instant WhatsApp support, immersive drone feeds)",
        seoVisibility: "Dominating broader brand terms, but weaker on generic localized keywords",
        paidAdsActivity: "Intense (Runs programmatic display ads, retargeting social campaigns, Google performance max)",
        socialEngagement: "Celebrity-endorsed campaigns on Instagram with high engagement rate and local influencer reviews",
        virtualTours: "Excellent high-definition VR experience, drone footage showing views from various heights",
        googleRating: "4.6/5 (based on 410 reviews)",
        portalRatings: "4.7/5 on Housing.com with premier badge",
        digitalScore: "8.8/10"
      }
    ],

    inventoryHealth: {
      metrics: [
        { metric: "Total Cumulative Unsold Units", value: "680 Units" },
        { metric: "Ready Possession Unsold Inventory", value: "45 Units" },
        { metric: "Under Construction Active Unsold Inventory", value: "635 Units" },
        { metric: "Months of Inventory (MOI) Supply", value: "17 Months (Healthy buffer)" },
        { metric: "Monthly Absorption Run-rate", value: "40 Units/month" },
        { metric: "Standard Quarterly Sales Velocity", value: "120 Units/Quarter" },
        { metric: "Fresh Booking Velocity Rate", value: "Solid demand retention" },
        { metric: "Booking Cancellation Rate", value: "Low (Under 3.5% of gross bookings)" },
        { metric: "Expected Future Pipeline Supply (24M)", value: "950 units in planned pipeline" }
      ],
      marketVerdict: "Healthy / Balanced. Stable absorption trends perfectly match current supply velocity, preventing oversupply risk."
    },

    demandAnalysis: {
      buyerMix: [
        { segment: "End Users / Local Upgraders", sharePercent: "65%", behaviourNote: "Upgrading from older, non-amenity apartments. Driven by safety, parking, and clubhouse facilities." },
        { segment: "IT Professional Salaried Class", sharePercent: "20%", behaviourNote: "Young tech-sector families commuting to Western Hinjewadi/Baner tech nodes. Highly sensitive to smart home and EV specs." },
        { segment: "Investors / Capital Allocators", sharePercent: "15%", behaviourNote: "Conservative investors seeking long-term capital preservation and stable rental yields of 3% in prime sectors." }
      ],
      fastestSellingConfiguration: "3 BHK (1100 - 1300 sqft Carpet area)",
      slowestSellingConfiguration: "1 BHK (Under 500 sqft Carpet area)",
      budgetPreference: "₹1.50 Cr - ₹2.10 Cr (Sweet-spot for upgrade demand)"
    },

    rentalInvestment: {
      rentalYields: [
        { configuration: "1 BHK", averageRent: "₹22,000/month", averagePrice: "₹75 Lakhs", grossYield: "3.52%", vacancyRate: "1.5% (Extremely high demand)" },
        { configuration: "2 BHK", averageRent: "₹35,000/month", averagePrice: "₹1.20 Cr", grossYield: "3.50%", vacancyRate: "2.0% (Fast absorption)" },
        { configuration: "3 BHK", averageRent: "₹48,000/month", averagePrice: "₹1.75 Cr", grossYield: "3.29%", vacancyRate: "3.2% (Steady tenant lock-in)" },
        { configuration: "4 BHK", averageRent: "₹65,000/month", averagePrice: "₹2.60 Cr", grossYield: "3.00%", vacancyRate: "5.0% (Selective market)" }
      ],
      capitalAppreciation: "8.5% compounded annual rate expected over 5 years.",
      bestInvestmentOption: "Compact 2 BHK is the yield optimizer, while 3 BHK provides the strongest balance of steady tenant profiles and capital appreciation."
    },

    futurePipeline: {
      upcomingProjects: [
        { project: "Prestige Crest", developer: "Prestige Group", launchTimeline: "Q2 2026", expectedPricing: "₹16,500/sqft", expectedInventory: "350 units", targetSegment: "Premium Residential" },
        { project: "Gera Riverview", developer: "Gera Developments", launchTimeline: "Q4 2026", expectedPricing: "₹15,900/sqft", expectedInventory: "240 units", targetSegment: "Smart-home Premium" },
        { project: "Rohan Elite", developer: "Rohan Builders", launchTimeline: "Q1 2027", expectedPricing: "₹14,500/sqft", expectedInventory: "200 units", targetSegment: "Compact-premium" }
      ],
      impactAssessment: [
        { factor: "Existing Unsold Inventory Impact", impact: "Minimal short-term risk; incoming supply matches absorption timelines." },
        { factor: "Local Demand Run-rate Impact", impact: "Increased competition will require more intense CP broker commissions and stronger digital ads." },
        { factor: "Pricing Benchmark Impact", impact: "Entry of national players like Prestige will likely push average prices up, elevating the entire market." },
        { factor: "Sales Velocity Impact", impact: "Marginal slow-down in sales speed for non-branded local developers lacking major scale advantages." }
      ]
    },

    swotAnalysis: [
      {
        entity: subjectProject,
        isSubjectProject: true,
        strengths: ["Central location", "Custom floor-plan optimizations", "Water self-reliance technology"],
        weaknesses: ["Smaller branding scale relative to VTP", "Limited initial marketing budget"],
        opportunities: ["Capitalize on VTP's slow delivery speed", "Establish first-in-market comprehensive EV infrastructure"],
        threats: ["Incoming pipeline pressure from national players in 2026"]
      },
      {
        entity: competitors[0],
        isSubjectProject: false,
        strengths: ["Excellent local brand trust", "Excellent RERA delivery compliance record"],
        weaknesses: ["Conventional amenity design", "Rigid payment terms"],
        opportunities: ["Strong capture of older family upgraders"],
        threats: ["Loss of younger tech-buyer interest to smarter projects"]
      },
      {
        entity: competitors[1],
        isSubjectProject: false,
        strengths: ["Massive lifestyle landscaping features", "Strong active developer backing"],
        weaknesses: ["High-density community", "Reported minor RERA filing delays"],
        opportunities: ["Targeting large-scale corporate relocation employees"],
        threats: ["Reputational damage due to minor delivery timeline lag"]
      },
      {
        entity: competitors[2],
        isSubjectProject: false,
        strengths: ["Ready-to-move-in status", "Proven construction durability"],
        weaknesses: ["Aesthetic layouts feel dated", "No remaining high floors or premium views"],
        opportunities: ["Quick sales closures for immediate end-users looking to avoid construction tax"],
        threats: ["Price stagnation as nearby brand-new inventory launches with modern systems"]
      },
      {
        entity: competitors[3],
        isSubjectProject: false,
        strengths: ["Ultra-luxury specifications", "High status value"],
        weaknesses: ["Extremely high ticket sizes limiting local upgrade pool", "High construction runway duration"],
        opportunities: ["Capturing niche elite professional and wealth-creator segment"],
        threats: ["Capital lock-in if high-end absorption slows due to macroeconomic shifts"]
      },
      {
        entity: competitors[4],
        isSubjectProject: false,
        strengths: ["Elite national developer trust", "Flawless fit-and-finish standards"],
        weaknesses: ["Excessive price premium over localized competitors"],
        opportunities: ["Targeting NRI and high-net-worth real estate allocators"],
        threats: ["Local buyer resistance if localized support features are not customized"]
      }
    ],

    salesBattleCards: [
      {
        competitor: competitors[0],
        summary: "Traditional premium player with strong localized Pune trust but conservative specifications.",
        strengths: ["Robust local track record", "On-time delivery consistency"],
        weaknesses: ["Conventional layout templates", "No smart home features"],
        customerPerception: "Highly safe and reliable, but visually unexciting.",
        idealCustomer: "Multi-generational joint families upgrading locally.",
        likelyObjections: [
          { objection: "Rates are too high for conventional finishes.", counter: "Emphasize our smart home systems, water recycling assurance, and customized private balconies included at identical prices." }
        ],
        talkingPoints: [
          "Our project offers smart security (video bells, gas sensors) which Shanti lacks.",
          "Our water-saving STP guarantees 24/7 plumbing independence, whereas Shanti relies heavily on municipal trucks in dry seasons."
        ],
        closingStatement: "For an identical investment, do you prefer a conventional flat, or a forward-looking smart-home with complete utility reliability?",
        winProbability: "70%"
      },
      {
        competitor: competitors[1],
        summary: "High-volume branded developer offering excellent resort-style central amenities but high community density.",
        strengths: ["Vast amenity central courtyard", "Intense brand presence"],
        weaknesses: ["High-density layouts", "Very high traffic density inside towers (6 flats per core)"],
        customerPerception: "Glamorous resort-style complex, but crowded.",
        idealCustomer: "Active nuclear IT professional families with young kids.",
        likelyObjections: [
          { objection: "VTP offers a much larger swimming pool and central gardens.", counter: "Highlight our low-density configuration (only 3 flats per floor core), ensuring premium privacy, quieter lobbies, and shorter lift wait times." }
        ],
        talkingPoints: [
          "Our project maintains higher carpet-to-built-up layout efficiency, providing more actual living space inside your home compared to VTP's massive common pillars.",
          "Enjoy true privacy and exclusivity with fewer families sharing your elevator lobbies."
        ],
        closingStatement: "A home should be a serene private retreat, not a crowded resort. Choose the elegance of low-density living.",
        winProbability: "65%"
      }
    ],

    positioningStrategy: [
      { lever: "Pricing Strategy", recommendation: "Priced at ₹15,400/sqft carpet to sit strictly beneath branded premiums of VTP (₹15,892) while securing a healthy premium over local players (₹14,000).", justification: "Attracts value-driven quality upgraders who refuse to pay branded margins." },
      { lever: "Product Configuration Mix", recommendation: "Dedicate 70% of inventory to premium 3 BHK units (1100–1200 sqft carpet) with separate dining and double-balconies.", justification: "Directly matches the fastest-moving local micro-market demand configuration." },
      { lever: "Custom Utility Security", recommendation: "Establish 100% water recyclability and dedicated borewell recharge pits, and advertise complete summer backup guarantees.", justification: "Exploits a major unaddressed pain point in the micro-market (summer water shortages)." },
      { lever: "Private EV Infrastructure", recommendation: "Install private EV charging terminal conduits directly to 100% of the residential parking spaces.", justification: "Becomes a definitive conversion catalyst for modern tech-salaried buyers." },
      { lever: "Lobby & Core Density", recommendation: "Structure floor layouts with exactly 3 apartments per core, utilizing dual high-speed elevators.", justification: "Differentiates from competitor high-density towers that pack 6-8 units per floor core." },
      { lever: "Initial CP Tiered Launch", recommendation: "Deploy a tiered launch commission (3.0% base scaling to 4.5% accelerator upon hitting target bookings).", justification: "Energizes local micro-market channel partners to prioritize our site visits." },
      { lever: "Interactive Virtual Showroom", recommendation: "Deploy virtual interactive touch-tables in the site office immediately to present real sunlight simulation for each floor.", justification: "Outclasses competitors' generic sales models." },
      { lever: "Buyer Referral Program", recommendation: "Launch 'Apex Kinship' referral program offering 1% of the referred ticket size as direct credit.", justification: "Directly leverages Pune's strong upgrade recommendation loops." },
      { lever: "Modern Branding Tone", recommendation: "Position as 'The Intelligent Modern Home' of Kothrud, avoiding boilerplate 'classic luxury' phrases.", justification: "Captures the younger professional and progressive local demographic." },
      { lever: "Targeted digital funneling", recommendation: "Target long-tail searches (e.g. '3 BHK water self-reliance Kothrud') via localized Google search ad groups.", justification: "Circumvents high search cost of main generic keywords." }
    ],

    executiveDashboard: [
      { project: subjectProject, priceRating: "Strong", salesVelocityRating: "Strong", inventoryRating: "Strong", brandRating: "Moderate", valueForMoneyRating: "Strong", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[0], priceRating: "Moderate", salesVelocityRating: "Moderate", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Moderate", customerSatisfactionRating: "Strong" },
      { project: competitors[1], priceRating: "Moderate", salesVelocityRating: "Strong", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Moderate" },
      { project: competitors[2], priceRating: "Strong", salesVelocityRating: "Strong", inventoryRating: "Strong", brandRating: "Moderate", valueForMoneyRating: "Strong", investmentRating: "Moderate", customerSatisfactionRating: "Strong" },
      { project: competitors[3], priceRating: "Weak", salesVelocityRating: "Moderate", inventoryRating: "Weak", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Moderate" }
    ],

    managementRecommendations: [
      { area: "Pricing & Inventory Release", recommendation: "Release tower-A premium inventory in 3 carefully planned batches of 25 units each, taking price hikes of 2% with each batch completion.", reasoning: "Creates a sense of capital momentum and urgency among pipeline leads.", priority: "High" },
      { area: "Sales Acceleration Catalyst", recommendation: "Execute 10:90 possession-linked customized subvention payment plans specifically for the festival launch quarter.", reasoning: "Dramatically lowers early cash outflow constraints for upgrading families.", priority: "High" },
      { area: "Product Differentiation", recommendation: "Provide pre-wired smart switches, video doorbells, and multi-layered leakage insulation guarantees as standard specifications.", reasoning: "Establishes immediate value premium compared to Shanti's conventional specs.", priority: "High" },
      { area: "EV Charging Infrastructure", recommendation: "Pre-allocate private EV trunking to every single car park space, charging a nominal premium on parking allotment fees.", reasoning: "Creates a zero-friction purchase driver for tech upgraders.", priority: "High" },
      { area: "CP Engagement Strategy", recommendation: "Hold bi-weekly CP broker masterclass sessions, offering immediate booking confirmation and pay-out approvals within 14 business days.", reasoning: "Aggressively captures the local broker advisory share from VTP.", priority: "High" },
      { area: "Summer Water Guarantee", recommendation: "Install a localized high-capacity rainwater harvesting reservoir and high-efficiency STP, guaranteeing municipal truck independence.", reasoning: "Directly solves Kothrud's summer water stress, serving as a powerful emotional closure hook.", priority: "High" },
      { area: "Interactive Digital Tooling", recommendation: "Deploy 3D floor plan simulator screens in the site office, allowing buyers to see real-time light exposure at different times of the day.", reasoning: "Triggers high emotional conversion for upgrade-conscious buyers.", priority: "Medium" },
      { area: "Buyer Referral Outreach", recommendation: "Deliver high-touch 'Apex Circle' welcome packages to first 30 booking families, offering direct incentives for friend/family introductions.", reasoning: "Leverages strong close-knit local upgrade communities.", priority: "Medium" },
      { area: "Digital Marketing Campaign", recommendation: "Direct 70% of digital spend toward Meta custom audiences targeting Baner/Hinjewadi tech-salaried couples living in rented flats.", reasoning: "Generates high-quality inbound upgrade leads.", priority: "Medium" },
      { area: "Risk Mitigation Strategy", recommendation: "Enforce strict escrow separation of 70% customer funds directly into construction escrow, showcasing RERA construction progress monthly.", reasoning: "Dampens buyer fears regarding incoming supply pipeline congestion.", priority: "High" }
    ]
  };
}
