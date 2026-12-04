import { MarketResearchReport, CompetitorResearchReport, ResearchFormData } from "../types";

export function generateCommercialMarketResearch(form: ResearchFormData): MarketResearchReport {
  const { targetArea, websiteUrl, date } = form;

  return {
    companyName: "",
    industry: form.industry || "Commercial Real Estate",
    reportType: "Market Research",
    date: date,
    targetArea: targetArea,
    propertyType: "commercial",
    websiteUrl: websiteUrl || "",
    microMarketSnapshot: {
      metrics: [
        { metric: "Total Active Commercial Projects", estimate: "18–22 Grade A/B Buildings" },
        { metric: "Total Estimated Leasable Inventory", estimate: "~8.5M – 10.2M sq.ft." },
        { metric: "Asset Class Split", estimate: "Grade A Office: 58% | Retail & F&B: 24% | Managed Offices: 18%" },
        { metric: "Occupancy / Vacancy Split", estimate: "91% Occupied / 9% Available" },
        { metric: "Market Positioning", estimate: "Prime Central Business & Tech Innovation Corridor" }
      ],
      marketPositioning: "Prime Central Business & Tech Innovation Corridor",
      keyObservations: [
        "Strong tenant absorption driven by Global Capability Centers (GCCs), BFSI multinationals, and high-growth tech firms.",
        "Flight to quality: Grade A+ LEED Platinum certified buildings command a 20–25% rental premium over secondary office stock.",
        "Limited new office completions over the next 18 months keeping vacancy under 10% across prime commercial nodes.",
        `Robust capital appreciation and institutional commercial leasing across the ${targetArea} corridor.`
      ]
    },
    projectIntelligence: {
      projects: [
        {
          project: "Prestige Tech Cloud",
          developer: "Prestige Group",
          stage: "Operational",
          possession: "Ready",
          units: "~1,200,000 sqft",
          activeInventory: "~140,000 sqft",
          bhk2: "2,500 sqft | ₹3.8 Cr (₹125/sqft/mo)",
          bhk3: "25,000 sqft | ₹38.0 Cr (₹115/sqft/mo)",
          sqftPrice: "₹15,200"
        },
        {
          project: "Panchshil Business Hub",
          developer: "Panchshil Realty",
          stage: "Operational",
          possession: "Ready",
          units: "~950,000 sqft",
          activeInventory: "~85,000 sqft",
          bhk2: "3,000 sqft | ₹4.8 Cr (₹135/sqft/mo)",
          bhk3: "30,000 sqft | ₹48.0 Cr (₹120/sqft/mo)",
          sqftPrice: "₹16,000"
        },
        {
          project: "Brigade Corporate Opus",
          developer: "Brigade Group",
          stage: "Under Construction",
          possession: "2026",
          units: "~850,000 sqft",
          activeInventory: "~220,000 sqft",
          bhk2: "2,000 sqft | ₹2.9 Cr (₹118/sqft/mo)",
          bhk3: "20,000 sqft | ₹29.0 Cr (₹105/sqft/mo)",
          sqftPrice: "₹14,500"
        },
        {
          project: "Oberoi Commerz Center",
          developer: "Oberoi Realty",
          stage: "Under Construction",
          possession: "2026",
          units: "~1,100,000 sqft",
          activeInventory: "~290,000 sqft",
          bhk2: "3,500 sqft | ₹5.8 Cr (₹145/sqft/mo)",
          bhk3: "35,000 sqft | ₹58.0 Cr (₹130/sqft/mo)",
          sqftPrice: "₹16,800"
        },
        {
          project: "K Raheja Mindspace Tower",
          developer: "K Raheja Corp",
          stage: "Operational",
          possession: "Ready",
          units: "~1,400,000 sqft",
          activeInventory: "~110,000 sqft",
          bhk2: "2,800 sqft | ₹4.2 Cr (₹128/sqft/mo)",
          bhk3: "28,000 sqft | ₹42.0 Cr (₹112/sqft/mo)",
          sqftPrice: "₹15,000"
        },
        {
          project: "Apex Landmark Corporate",
          developer: "Apex Commercial",
          stage: "Under Construction",
          possession: "2026",
          units: "~750,000 sqft",
          activeInventory: "~190,000 sqft",
          bhk2: "2,200 sqft | ₹3.1 Cr (₹120/sqft/mo)",
          bhk3: "22,000 sqft | ₹31.0 Cr (₹108/sqft/mo)",
          sqftPrice: "₹14,200"
        },
        {
          project: "High-Street Galleria Retail",
          developer: "Boutique Retail Devs",
          stage: "Operational",
          possession: "Ready",
          units: "~320,000 sqft",
          activeInventory: "~35,000 sqft",
          bhk2: "1,200 sqft | ₹2.9 Cr (₹190/sqft/mo)",
          bhk3: "8,500 sqft | ₹20.5 Cr (₹165/sqft/mo)",
          sqftPrice: "₹24,000"
        }
      ],
      aggregatedSupply: [
        { metric: "Total Leasable Commercial Stock", value: "~6,570,000 sq.ft." },
        { metric: "Total Vacant Available Space", value: "~1,070,000 sq.ft." },
        { metric: "Small Commercial Unit Supply (<5k sqft)", value: "~320,000 sq.ft." },
        { metric: "Large Floor Plate Supply (>20k sqft)", value: "~750,000 sq.ft." }
      ]
    },
    pricingBenchmarking: {
      priceSpectrum: [
        { category: "Lowest Priced", sqftPrice: "₹9,500/sqft sale | ₹65/sqft/mo lease (older strata office)" },
        { category: "Highest Priced", sqftPrice: "₹26,000/sqft sale | ₹210/sqft/mo lease (prime high-street retail)" },
        { category: "Market Average", sqftPrice: "₹15,200/sqft sale | ₹112 – ₹128/sqft/mo lease" }
      ],
      segmentClassification: [
        { segment: "Grade C / Strata Office", priceBand: "₹9,500 – ₹12,000 | ₹65–85/mo", typicalProduct: "Older non-centralized buildings, fragmented individual ownership" },
        { segment: "Grade B Corporate Tower", priceBand: "₹12,000 – ₹14,500 | ₹85–105/mo", typicalProduct: "Standard corporate building, 75% efficiency, conventional HVAC" },
        { segment: "Grade A Institutional", priceBand: "₹14,500 – ₹17,500 | ₹105–135/mo", typicalProduct: "Single institutional ownership, high-speed elevators, LEED Gold" },
        { segment: "Grade A+ LEED Platinum", priceBand: "₹17,500 – ₹22,000 | ₹135–170/mo", typicalProduct: "Top landmark tower, destination elevators, WELL certified, premium F&B" }
      ],
      priceGapAnalysis: [
        { transition: "Grade C → Grade B", gapPercent: "~25%" },
        { transition: "Grade B → Grade A", gapPercent: "~22%" },
        { transition: "Grade A → Grade A+ LEED Platinum", gapPercent: "~24%" }
      ]
    },
    demandSupplyAnalysis: {
      supplyDistribution: [
        "Grade A Corporate Offices: 58% (Primary driver of absorption)",
        "Premium High-Street & Mall Retail: 24% (High revenue share / rental yield)",
        "Managed Workspace / Enterprise Coworking: 18% (Fast-growing flex footprint)"
      ],
      demandIndicators: [
        { metric: "Corridor Office Vacancy", insight: "Healthy (8.9% across Grade A institutional assets)" },
        { metric: "Annual Net Space Absorption", insight: "High (~1.45M sq.ft. net absorption over last 12 months)" },
        { metric: "Occupier Demand Sectors", insight: "GCCs & Tech (42%), BFSI & Consulting (30%), Coworking (16%), Retail & Healthcare (12%)" }
      ],
      builderQoQSales: [
        { builder: "Prestige Group", unitsSoldQoQ: "165,000 sq.ft.", marketShare: "31%" },
        { builder: "Panchshil Realty", unitsSoldQoQ: "130,000 sq.ft.", marketShare: "24%" },
        { builder: "K Raheja Corp", unitsSoldQoQ: "110,000 sq.ft.", marketShare: "21%" },
        { builder: "Brigade Group", unitsSoldQoQ: "75,000 sq.ft.", marketShare: "14%" },
        { builder: "Boutique Commercial Devs", unitsSoldQoQ: "55,000 sq.ft.", marketShare: "10%" }
      ],
      keyInsights: [
        "Unprecedented demand for contiguous floor plates (>25,000 sq.ft.) from multinational Global Capability Centers.",
        "Fastest moving asset class: Ready warm-shell corporate suites with pre-certified green building ratings.",
        "High-street ground-floor retail experiencing intense bidding from premium F&B, banking, and luxury consumer brands."
      ]
    },
    rentalYieldAnalysis: {
      monthlyRent: [
        { configuration: "Small Boutique Office (<3,000 sqft)", rent: "₹105 – ₹130/sq.ft./month" },
        { configuration: "Medium Corporate Suite (5k-15k sqft)", rent: "₹115 – ₹145/sq.ft./month" },
        { configuration: "Large Contiguous Floor Plate (>25k sqft)", rent: "₹100 – ₹125/sq.ft./month" }
      ],
      yieldCalculation: [
        { config: "Small Boutique Office", avgPrice: "₹14,500/sqft", annualRent: "₹1,440/sqft", yield: "9.93%" },
        { config: "Medium Corporate Suite", avgPrice: "₹15,500/sqft", annualRent: "₹1,560/sqft", yield: "10.06%" },
        { config: "Large Floor Plate", avgPrice: "₹16,500/sqft", annualRent: "₹1,380/sqft", yield: "8.36%" }
      ],
      investorInsight: [
        "Grade A commercial assets provide high cash-flow visibility with gross yields averaging 8.2%–9.8%.",
        "Pre-leased commercial offices with blue-chip corporate covenants offer stable quarterly dividends and strong resale liquidity.",
        `Sustained tenant demand in ${targetArea} driven by access to premier engineering and business management talent.`
      ]
    },
    priceTrendAnalysis: {
      movement: [
        { period: "Q2 2025", sqftPrice: "₹13,800 (Rent: ₹102/mo)" },
        { period: "Q3 2025", sqftPrice: "₹14,200 (Rent: ₹106/mo)" },
        { period: "Q4 2025", sqftPrice: "₹14,800 (Rent: ₹110/mo)" },
        { period: "Q1 2026", sqftPrice: "₹15,300 (Rent: ₹115/mo)" },
        { period: "Q2 2026", sqftPrice: "₹15,800 (Rent: ₹118/mo)" }
      ],
      growthMetrics: [
        { metric: "QoQ Rental Growth Rate", value: "~2.6%" },
        { metric: "YoY Capital Value Growth Rate", value: "~14.5%" }
      ],
      conclusion: "The commercial office market is in an institutional expansion phase, fueled by multinational return-to-office policies and rapid GCC establishment."
    },
    newLaunchRisk: {
      upcomingSupply: [
        { category: "Upcoming Commercial Towers", estimate: "~1.8M sq.ft. across 4 projects (18–24 months)" },
        { category: "Planned Retail / Mixed-Use Centers", estimate: "450,000 sq.ft. leasable retail" }
      ],
      expectedPricing: "₹115 – ₹140/sq.ft./month for Grade A office; retail rents ₹180 – ₹260/sq.ft./month.",
      impactAssessment: [
        { factor: "New institutional supply", impact: "High pre-leasing velocity mitigates oversupply; 55% of upcoming stock is already committed." },
        { factor: "Metro connectivity launch", impact: "Dramatically enhances employee commute comfort, expanding tenant catchment across city quadrants." },
        { factor: "Construction material inflation", impact: "Pushes development replacement cost higher, reinforcing existing asset capital values." }
      ],
      insight: "Rental rates will remain resilient with steady upward bias for institutional assets with floor plate efficiency above 78%."
    },
    developerStrategy: {
      idealConfigurationMix: [
        "60% → Contiguous Corporate Floor Plates (20,000–30,000 sq.ft., central core)",
        "25% → Ground & Mezzanine Experiential High-Street Retail & F&B",
        "15% → Fitted Enterprise Managed Suites (3,000–8,000 sq.ft.)"
      ],
      idealTicketSize: [
        { segment: "Contiguous Office Floor Plate", ticketSize: "₹30 – ₹45 Cr (Lease ₹25L – ₹40L/mo)" },
        { segment: "Boutique Executive Office", ticketSize: "₹3.5 – ₹6.0 Cr (Lease ₹3L – ₹5L/mo)" }
      ],
      pricingStrategy: "Launch base warm-shell rent at ₹112–₹118/sq.ft./month to undercut landmark towers by 8%, offering a 60-day fit-out holiday and 1:800 sqft parking ratio.",
      differentiationStrategy: [
        { lever: "Floor Plate Efficiency", recommendation: "Optimize core-to-perimeter layout to achieve 80%+ carpet-to-built-up efficiency with column-free spans." },
        { lever: "Elevator Performance & HVAC", recommendation: "Install destination-controlled high-speed elevators (wait time <25s) and energy-efficient VAV / MERV 14 air filtration." },
        { lever: "Retail Frontage & F&B Plazas", recommendation: "Incorporate outdoor landscaped F&B promenades to enhance employee experience and boost retail footfall." }
      ],
      avoid: [
        "Developing small, fragmented strata offices with multiple micro-owners (causes poor building maintenance).",
        "Inadequate parking allocation (<1 car park per 1,000 sqft deters corporate enterprise tenants).",
        "Ignoring sustainability credentials; non-LEED certified buildings face multinational procurement bans."
      ]
    },
    finalInvestmentSummary: {
      idealBuyerProfile: [
        "Institutional commercial REITs (e.g. Embassy, Nexus, Mindspace, Brookfield)",
        "Global Capability Centers (GCCs) seeking long-term corporate headquarters",
        "Family offices and UHNIs acquiring pre-leased assets for 8.5%+ yields"
      ],
      marketPosition: [
        `Premier business corridor and technology employment engine within ${targetArea}.`,
        "Mature commercial ecosystem supported by Grade A residential towers and retail hubs."
      ],
      keyCatalysts: [
        "Direct metro station connectivity and signal-free arterial corridor access",
        "Rapid expansion of technology, financial, and management consulting GCCs",
        "Limited new land parcels zoned for large-format commercial developments"
      ],
      keyRisks: [
        "Temporary pipeline congestion if concurrent corporate towers deliver simultaneously in 2026",
        "Elevated interest rate environment moderating commercial cap rate compression"
      ],
      strategicTakeaways: [
        "Commercial office is an annuity asset class generating steady quarterly dividend yields.",
        "Single-ownership institutional maintenance is essential for commanding Grade A rental premiums.",
        "Retail integration at podium levels enhances asset valuation and overall yield by 150–200 bps."
      ],
      finalVerdict: "The commercial real estate sector in this sub-market demonstrates solid occupier fundamentals and persistent rental hardening. High institutional demand and restrained supply justify a confident Buy / Accumulate rating."
    }
  };
}

export function generateCommercialCompetitorResearch(form: ResearchFormData): CompetitorResearchReport {
  const { targetArea, websiteUrl, date } = form;
  const subjectProject = form.businessName || "Apex Business Tower";

  const competitors = [
    "Prestige Tech Cloud",
    "Panchshil Business Park",
    "Brigade Corporate Opus",
    "Oberoi Commerz Center",
    "K Raheja Mindspace Tower"
  ];

  return {
    companyName: subjectProject,
    industry: form.industry || "Commercial Real Estate",
    reportType: "Competitor Research",
    date: date,
    targetArea: targetArea,
    propertyType: "commercial",
    websiteUrl: websiteUrl || "",

    competitiveOverview: {
      marketComposition: [
        { category: "Total Active Commercial Towers", count: "16", sharePercent: "100%" },
        { category: "Grade A Institutional Towers", count: "9", sharePercent: "56%" },
        { category: "Grade B Corporate Towers", count: "4", sharePercent: "25%" },
        { category: "Retail & Mixed-Use Centers", count: "3", sharePercent: "19%" },
        { category: "LEED / Green Certified", count: "8", sharePercent: "50%" },
        { category: "Operational Buildings", count: "11", sharePercent: "69%" },
        { category: "Under Construction", count: "5", sharePercent: "31%" },
        { category: "Contiguous Floor Plates >25k sqft", count: "6", sharePercent: "38%" }
      ],
      inventoryEstimates: [
        { metric: "Total Cumulative Leasable Area", value: "7,800,000 sq.ft." },
        { metric: "Total Available Vacant Space", value: "690,000 sq.ft." },
        { metric: "Annual Net Space Absorption", value: "1,450,000 sq.ft./Yr" },
        { metric: "Micro-market Vacancy Rate", value: "8.8% (Healthy buffer)" },
        { metric: "Commercial Market Maturity", value: "Institutional / Mature" }
      ],
      competitiveIntensityScore: "8.1/10 (High competitive intensity among branded developers competing for multinational corporate mandates)",
      keyObservations: [
        "Institutional Grade-A developers capture over 78% of enterprise leasing mandates in the corridor.",
        "Average price realization and lease rates have grown by 7.4% YoY, reflecting strong GCC tenant expansion.",
        "Over 65% of enterprise inquiries demand minimum 25,000 sq.ft. contiguous floor plates with 80%+ efficiency."
      ]
    },

    competitorDatabase: [
      {
        project: competitors[0],
        developer: "Prestige Group",
        distance: "0.9 km",
        projectType: "Grade A+ Corporate Tower",
        launchYear: "2022",
        possession: "Operational",
        status: "Operational",
        reraStatus: "Full OC Received (P52100067890)",
        landParcel: "8.5 acres",
        towersFloors: "3 Towers / 3B+G+22 Floors",
        totalUnits: "1,200,000 sqft",
        unitsSold: "1,060,000 sqft",
        unsoldInventory: "140,000 sqft",
        constructionProgress: "100%"
      },
      {
        project: competitors[1],
        developer: "Panchshil Realty",
        distance: "1.4 km",
        projectType: "Grade A Institutional",
        launchYear: "2021",
        possession: "Operational",
        status: "Operational",
        reraStatus: "Full OC Received (P52100089012)",
        landParcel: "6.2 acres",
        towersFloors: "2 Towers / 2B+G+18 Floors",
        totalUnits: "950,000 sqft",
        unitsSold: "865,000 sqft",
        unsoldInventory: "85,000 sqft",
        constructionProgress: "100%"
      },
      {
        project: competitors[2],
        developer: "Brigade Group",
        distance: "2.1 km",
        projectType: "Grade A Office",
        launchYear: "2023",
        possession: "Dec 2026",
        status: "Under Construction",
        reraStatus: "RERA Registered (P52100034123)",
        landParcel: "5.8 acres",
        towersFloors: "2 Towers / 3B+G+16 Floors",
        totalUnits: "850,000 sqft",
        unitsSold: "630,000 sqft",
        unsoldInventory: "220,000 sqft",
        constructionProgress: "60%"
      },
      {
        project: competitors[3],
        developer: "Oberoi Realty",
        distance: "2.8 km",
        projectType: "Grade A+ Landmark",
        launchYear: "2023",
        possession: "Mar 2027",
        status: "Under Construction",
        reraStatus: "RERA Registered (P52100056789)",
        landParcel: "7.4 acres",
        towersFloors: "2 Towers / 4B+G+26 Floors",
        totalUnits: "1,100,000 sqft",
        unitsSold: "810,000 sqft",
        unsoldInventory: "290,000 sqft",
        constructionProgress: "45%"
      },
      {
        project: competitors[4],
        developer: "K Raheja Corp",
        distance: "1.8 km",
        projectType: "Grade A Institutional",
        launchYear: "2020",
        possession: "Operational",
        status: "Operational",
        reraStatus: "Full OC Received (P52100023456)",
        landParcel: "10.0 acres",
        towersFloors: "4 Towers / 3B+G+20 Floors",
        totalUnits: "1,400,000 sqft",
        unitsSold: "1,290,000 sqft",
        unsoldInventory: "110,000 sqft",
        constructionProgress: "100%"
      }
    ],

    productConfiguration: {
      configurations: [
        { project: competitors[0], configuration: "Boutique Executive Office", carpetArea: "2,500 sqft", builtUpArea: "3,125 sqft", ticketSize: "₹3.8 Cr (₹125/sqft/mo)", ratePerCarpetSqft: "₹125/sqft/mo", floorPlanEfficiency: "80%" },
        { project: competitors[0], configuration: "Corporate Floor Plate", carpetArea: "25,000 sqft", builtUpArea: "31,250 sqft", ticketSize: "₹38.0 Cr (₹115/sqft/mo)", ratePerCarpetSqft: "₹115/sqft/mo", floorPlanEfficiency: "80%" },
        { project: competitors[1], configuration: "Large Floor Plate", carpetArea: "30,000 sqft", builtUpArea: "37,000 sqft", ticketSize: "₹48.0 Cr (₹120/sqft/mo)", ratePerCarpetSqft: "₹120/sqft/mo", floorPlanEfficiency: "81%" },
        { project: competitors[2], configuration: "Corporate Suite", carpetArea: "10,000 sqft", builtUpArea: "12,650 sqft", ticketSize: "₹14.5 Cr (₹110/sqft/mo)", ratePerCarpetSqft: "₹110/sqft/mo", floorPlanEfficiency: "79%" },
        { project: competitors[3], configuration: "High-Rise Penthouse Office", carpetArea: "35,000 sqft", builtUpArea: "42,600 sqft", ticketSize: "₹58.0 Cr (₹130/sqft/mo)", ratePerCarpetSqft: "₹130/sqft/mo", floorPlanEfficiency: "82%" },
        { project: competitors[4], configuration: "Enterprise Floor", carpetArea: "28,000 sqft", builtUpArea: "35,000 sqft", ticketSize: "₹42.0 Cr (₹112/sqft/mo)", ratePerCarpetSqft: "₹112/sqft/mo", floorPlanEfficiency: "80%" }
      ],
      marketAverages: [
        { metric: "Average Leasable Unit Area", value: "21,750 sq.ft." },
        { metric: "Average Grade A Office Lease Rate", value: "₹118.6/sq.ft./month" },
        { metric: "Average Capital Sale Rate", value: "₹15,300/sq.ft." },
        { metric: "Average Carpet-to-Saleable Efficiency (Loading)", value: "80.3%" }
      ]
    },

    pricingIntelligence: {
      priceBenchmark: [
        { metric: "Lowest Lease Rate in Radius", value: "₹75/sq.ft./mo (Older Secondary Strata)" },
        { metric: "Highest Lease Rate in Radius", value: "₹165/sq.ft./mo (Grade A+ Landmark Tower)" },
        { metric: "Average Lease Rate in Radius", value: "₹118.0/sq.ft./mo" },
        { metric: "Median Lease Rate in Radius", value: "₹116.0/sq.ft./mo" },
        { metric: "Weighted Average Capital Sale Price", value: "₹15,250/sq.ft." },
        { metric: "Standard Lease Escalation Terms", value: "15% escalation every 3 years" },
        { metric: "Standard Commercial Lease Lock-in", value: "3 – 5 Years (with 9-year tenure)" },
        { metric: "Average Annual Rental Appreciation", value: "7.4%" }
      ],
      developerPricingStrategy: [
        { project: competitors[0], strategy: "Premium Institutional", rationale: "Maintains high base rents (₹125/mo) backed by LEED Platinum certification and international facility management." },
        { project: competitors[1], strategy: "GCC Relationship Focus", rationale: "Offers customized turnkey fit-out packages amortized into lease rent to lock in 9-year anchor tenants." },
        { project: competitors[2], strategy: "Early Pre-Leasing Incentive", rationale: "Quotes competitive early-bird pricing (₹105/mo) to pre-lease 50% of the building before structural topping out." }
      ],
      commercialLevers: [
        { lever: "Fit-Out Rent-Free Period", prevalence: "Standard", typicalValue: "60 to 90 days for warm-shell handovers depending on floor plate size." },
        { lever: "Security Deposit", prevalence: "Universal", typicalValue: "6 months of gross rental in interest-free refundable deposit." },
        { lever: "Car Park Allocation Ratio", prevalence: "Universal", typicalValue: "1 dedicated car park space per 750 – 900 sq.ft. of leased leasable area." },
        { lever: "Common Area Maintenance (CAM)", prevalence: "Universal", typicalValue: "₹14.0 to ₹18.5/sq.ft./month including centralized HVAC chiller operation and security." },
        { lever: "Commercial Broker Commission", prevalence: "Standard", typicalValue: "1 to 2 months gross rent for fresh institutional 5-year lease commitments." },
        { lever: "Signage & Façade Branding Rights", prevalence: "Selective", typicalValue: "Offered to anchor tenants leasing over 60,000 sq.ft." }
      ]
    },

    salesStrategyAnalysis: {
      mysteryShopFindings: [
        {
          project: competitors[0],
          salesPitch: "Highlighting superior energy efficiency (LEED Platinum), 80%+ layout efficiency, and destination-dispatch elevators.",
          usp: "Lowest energy operating cost and highest employee satisfaction amenities in the corridor.",
          positioning: "Flagship corporate headquarters for global tech leaders and financial institutions.",
          urgencyTactics: "Demonstrating high pre-commitment letters from prominent GCC tenants to accelerate closures.",
          crmResponsiveness: "Instant response. Detailed architectural floor plates and stacking plans sent within 3 hours.",
          siteVisitExperience: "Senior commercial director walkthrough featuring mock-up corporate floor, double-height lobby, and food court.",
          closingTechnique: "Structured lease offering tailored fit-out subsidies and flexible 3-year renewal terms."
        },
        {
          project: competitors[1],
          salesPitch: "Highlighting bespoke managed office solutions, campus lifestyle, and sports recreation decks.",
          usp: "Vast outdoor retail plaza, gym, and landscaped amphitheatre integrated into office park.",
          positioning: "Lifestyle business ecosystem promoting corporate wellness.",
          urgencyTactics: "Highlighting that high-rise panoramic view floors are 85% absorbed.",
          crmResponsiveness: "Institutional proposal and financial cash-flow model delivered within 24 hours.",
          siteVisitExperience: "High-tech presentation suite with interactive light simulation and 3D stacking model.",
          closingTechnique: "Board-level commercial negotiation offering car parking ratio incentives."
        }
      ],
      brokerAndChannelHandling: [
        "Quarterly commercial transaction conferences held with CBRE, JLL, Cushman & Wakefield, and Colliers.",
        "Commission cleared within 30 days of lease registration and token deposit receipt."
      ],
      keyInsights: [
        "Multinational enterprise occupiers require strict compliance with NBC fire safety, dual power substations, and MERV 14 indoor air filtration.",
        "Destination-controlled high-speed elevators (wait times <25s) are a primary differentiator for high-density tech occupiers."
      ]
    },

    customerDecisionAnalysis: {
      topBuyingReasons: [
        { rank: "1", reason: "Direct Proximity to Metro & Arterial Highways (Transit Ease)", weight: "Critical" },
        { rank: "2", reason: "Contiguous Floor Plate Efficiency (>80% Carpet Efficiency)", weight: "Critical" },
        { rank: "3", reason: "Developer Brand, Single Ownership & Institutional Maintenance", weight: "Critical" },
        { rank: "4", reason: "Power Redundancy (100% DG Backup with N+1 Substation)", weight: "High" },
        { rank: "5", reason: "Green Building Certification (LEED / WELL Platinum)", weight: "High" },
        { rank: "6", reason: "High-Speed Elevators with Destination Dispatch (<25s wait time)", weight: "High" },
        { rank: "7", reason: "Competitive Base Lease Commercials & Fair CAM Terms", weight: "High" },
        { rank: "8", reason: "Generous Car Parking Ratio (1:750 sqft or better)", weight: "Medium-High" },
        { rank: "9", reason: "Integrated Retail, Multi-Cuisine Food Court & Coffee Lounges", weight: "Medium-High" },
        { rank: "10", reason: "Floor-to-Ceiling Height (min 3.85m enabling raised flooring)", weight: "Medium" },
        { rank: "11", reason: "Double-Glazed Facade (DGU) with High Acoustic & Thermal Insulation", weight: "Medium" },
        { rank: "12", reason: "24/7 Security, Turnstile Access & Visitor Management Systems", weight: "Medium" },
        { rank: "13", reason: "Corporate Signage Rights on Main Building Façade", weight: "Medium-Low" },
        { rank: "14", reason: "Enterprise Managed Office & Coworking Spillover Space", weight: "Medium-Low" },
        { rank: "15", reason: "On-site Wellness, Gym, Creche & Medical First-Aid Center", weight: "Low" }
      ],
      topObjections: [
        "Base rental rates at Grade A+ landmark towers are 20–25% higher than secondary corporate buildings.",
        "Strict 5-year lock-in terms required by institutional landlords.",
        "High common area maintenance (CAM) charges (₹16–₹19/sqft/month).",
        "Peak hour vehicular congestion at immediate arterial expressway entry ramps.",
        "Limited dedicated visitor car parking during large corporate seminars.",
        "Restrictions on custom exterior signage for mid-sized floor tenants."
      ],
      cancellationReasons: [
        "Corporate delays in global headquarter capex budget clearance.",
        "Delay in developer achieving structural completion or obtaining partial Occupancy Certificate (OC).",
        "Shift towards hybrid work models resulting in reduced physical desk space requirements.",
        "Inability to agree on tenant improvement (TI) cost amortization terms."
      ],
      commonComplaints: [
        "Elevator congestion during peak 9:00 AM entry and 6:00 PM exit windows.",
        "Slow turnaround time on air-conditioning temperature adjustments in multi-tenant zones.",
        "Insufficient visitor parking bays during mid-day corporate meetings.",
        "Strict restrictions on external vendor catering inside common cafeteria areas."
      ]
    },

    amenityBenchmarking: {
      amenityMatrix: [
        { amenity: "Destination-Controlled High-Speed Elevators", availabilityAcrossMarket: "6 of 10 towers", qualityBenchmark: "Excellent (Otis/Kone with <25s wait time)", gapOpportunity: "Provide dedicated VIP and service elevator cores." },
        { amenity: "LEED Platinum / Gold Green Building", availabilityAcrossMarket: "5 of 10 towers", qualityBenchmark: "High (30% energy savings, MERV 14 filters)", gapOpportunity: "Achieve WELL Health-Safety rating for indoor air." },
        { amenity: "100% DG Power Backup (N+1 Redundancy)", availabilityAcrossMarket: "9 of 10 towers", qualityBenchmark: "Universal (Dual grid feeders + automatic sync)", gapOpportunity: "Provide dedicated tenant emergency battery UPS rooms." },
        { amenity: "Double-Glazed Low-E Glass Façade (DGU)", availabilityAcrossMarket: "8 of 10 towers", qualityBenchmark: "High (Thermal acoustic dampening)", gapOpportunity: "Incorporate motorized internal solar louvers." },
        { amenity: "Multi-Cuisine Corporate Food Court", availabilityAcrossMarket: "7 of 10 towers", qualityBenchmark: "High (500+ seat cafeteria with outdoor deck)", gapOpportunity: "Introduce celebrity-curated executive dining lounges." },
        { amenity: "Turnstile Access with Biometric & QR", availabilityAcrossMarket: "8 of 10 towers", qualityBenchmark: "Excellent (Contactless visitor check-in)", gapOpportunity: "Deploy smartphone BLE seamless turnstile entry." },
        { amenity: "EV Charging Infrastructure in Basements", availabilityAcrossMarket: "6 of 10 towers", qualityBenchmark: "Medium (10–15 common fast chargers)", gapOpportunity: "Equip 10% of total parking bays with EV charge points." },
        { amenity: "Multi-Level Basement Parking (1:750 sqft)", availabilityAcrossMarket: "7 of 10 towers", qualityBenchmark: "Standard (Sensored guidance system)", gapOpportunity: "Add automated valet parking and reserved female bays." },
        { amenity: "Executive Conference Center & Auditorium", availabilityAcrossMarket: "4 of 10 towers", qualityBenchmark: "High (150-seat acoustic theatre)", gapOpportunity: "Deliver broadcast-grade video podcast studios." },
        { amenity: "Indoor Fitness Center & Wellness Spa", availabilityAcrossMarket: "5 of 10 towers", qualityBenchmark: "Medium (Standard gym & yoga room)", gapOpportunity: "Partner with premium fitness chains with trainer sessions." },
        { amenity: "Daycare / Crèche Facilities", availabilityAcrossMarket: "3 of 10 towers", qualityBenchmark: "Medium (Basic childcare room)", gapOpportunity: "Host certified professional preschool crèche for employees." },
        { amenity: "Rainwater Harvesting & Zero Liquid Discharge", availabilityAcrossMarket: "9 of 10 towers", qualityBenchmark: "Standard (100% recycled STP water)", gapOpportunity: "Attain Net-Zero water certification to minimize CAM." }
      ],
      projectRanking: [
        { project: competitors[0], amenityScore: "9.3/10" },
        { project: competitors[1], amenityScore: "9.0/10" },
        { project: competitors[3], amenityScore: "8.8/10" }
      ],
      exploitableGaps: [
        "Most towers provide basic 1:1000 parking ratios; delivering 1:750 creates an immediate competitive advantage.",
        "Limited daycare / crèche amenities despite heavy female participation in tech GCC workforces.",
        "Indoor air quality monitoring is rarely visible; adding real-time lobby PM2.5 displays builds corporate confidence."
      ]
    },

    locationConnectivity: {
      infrastructureNodes: [
        { node: "Metro Station", name: "Corridor Metro Interchange", distance: "0.4 km", impact: "High positive impact, providing immediate rapid transit for thousands of employees." },
        { node: "Arterial Expressway", name: "Main Central Business Corridor", distance: "0.2 km", impact: "High impact, offering prominent corporate visibility and fast arterial commute." },
        { node: "International Airport Link", name: "City International Airport", distance: "14.5 km", impact: "High impact for visiting corporate leadership and multinational executives." },
        { node: "Five-Star Business Hotel", name: "JW Marriott / Westin", distance: "1.2 km", impact: "High, premier venue for international delegates and conferences." },
        { node: "Premium Shopping Mall", name: "City Center Mall", distance: "1.8 km", impact: "High, essential social infrastructure for tech workforce after hours." },
        { node: "Railway Terminal", name: "Central Railway Station", distance: "8.5 km", impact: "Medium impact, inter-city passenger connectivity." },
        { node: "Super Specialty Hospital", name: "Apollo / Fortis Hospital", distance: "1.5 km", impact: "Critical for emergency healthcare and corporate safety protocols." },
        { node: "Premium Residential Hub", name: "Luxury High-Rise Enclave", distance: "1.0 km", impact: "High, allows senior leadership to live within walking distance." },
        { node: "Convention Center", name: "Trade & Exhibition Expo Center", distance: "4.5 km", impact: "Medium-High, hosts major corporate summits and trade shows." },
        { node: "City Golf Club", name: "Championship Golf Course", distance: "3.2 km", impact: "High prestige value for corporate CXO entertaining." }
      ],
      upcomingInfrastructure: [
        "New elevated metro loop operational by Q4 2026, cutting cross-city transit time by 45%.",
        "Dedicated pedestrian skywalk linking the metro concourse directly into the office tower atrium."
      ],
      appreciationPotential: "Expected 16-20% capital asset appreciation over the next 36 months, driven by scarce contiguous land and high enterprise GCC demand."
    },

    developerBenchmarking: [
      {
        developer: "Prestige Group",
        yearsInBusiness: "38 years",
        projectsDelivered: "280+ projects across residential, commercial, and retail",
        deliveryRecord: "95% on-time delivery across commercial portfolios",
        constructionQuality: "Excellent (Flawless structural integrity and premium facade glass)",
        customerSatisfaction: "9.0/10 (Highest corporate tenant retention in India)",
        financialStrength: "Very Strong (Publicly listed, substantial institutional backing)",
        litigationHistory: "Clear (Pristine commercial title record)",
        developerScore: "9.2/10"
      },
      {
        developer: "Panchshil Realty",
        yearsInBusiness: "22 years",
        projectsDelivered: "55+ landmark luxury and commercial developments",
        deliveryRecord: "92% on-time delivery with benchmark design finishing",
        constructionQuality: "World-Class (Global architect collaborations, YOO design)",
        customerSatisfaction: "8.9/10 (High loyalty from global tech firms)",
        financialStrength: "Strong (Backed by Blackstone institutional partnerships)",
        litigationHistory: "Clear (Clean regulatory filings)",
        developerScore: "9.0/10"
      },
      {
        developer: "K Raheja Corp",
        yearsInBusiness: "45 years",
        projectsDelivered: "60+ commercial business parks (Mindspace REIT sponsor)",
        deliveryRecord: "96% on-time delivery across multi-phase business parks",
        constructionQuality: "Excellent (High sustainability and energy standards)",
        customerSatisfaction: "9.1/10 (Pioneer in institutional business park campus design)",
        financialStrength: "Very Strong (Sponsor of Mindspace Business Parks REIT)",
        litigationHistory: "Clear (No material litigations)",
        developerScore: "9.3/10"
      }
    ],

    digitalPresence: [
      {
        project: competitors[0],
        websiteQuality: "High (Virtual corporate reality walkthroughs, interactive floor plate selector, live carbon offset tracking)",
        seoVisibility: "Ranks #1 for 'Grade A office space in corridor', 'Commercial space for lease'",
        paidAdsActivity: "Active B2B LinkedIn sponsored campaigns targeting Corporate Real Estate & Facilities Heads",
        socialEngagement: "Highly engaged LinkedIn presence covering corporate events, sustainability awards, and tenant partnerships",
        virtualTours: "High-definition 360-degree virtual walkthrough and drone sunset views",
        googleRating: "4.7/5 (based on 340 verified reviews)",
        portalRatings: "4.9/5 on 99acres commercial",
        digitalScore: "9.2/10"
      },
      {
        project: competitors[1],
        websiteQuality: "Excellent (Architectural showcase, dynamic leasing availability engine, VIP concierge contact)",
        seoVisibility: "Dominates high-intent commercial keywords and corporate leasing queries",
        paidAdsActivity: "Targeted Google Ads campaigns focused on multinational relocations",
        socialEngagement: "Active thought leadership highlighting campus wellness and design excellence",
        virtualTours: "Interactive 3D digital twin of office floor plates and retail atrium",
        googleRating: "4.6/5 (based on 215 reviews)",
        portalRatings: "4.8/5 on Magicbricks commercial",
        digitalScore: "8.8/10"
      }
    ],

    inventoryHealth: {
      metrics: [
        { metric: "Total Cumulative Unsold/Vacant Area", value: "690,000 sq.ft." },
        { metric: "Ready Operational Vacant Space", value: "225,000 sq.ft." },
        { metric: "Under Construction Active Vacant Space", value: "465,000 sq.ft." },
        { metric: "Months of Inventory (MOI) Supply", value: "5.7 Months (Tight, high-absorption market)" },
        { metric: "Monthly Absorption Run-rate", value: "120,000 sq.ft./month" },
        { metric: "Standard Quarterly Sales/Leasing Velocity", value: "360,000 sq.ft./Quarter" },
        { metric: "Fresh Pre-Commitment Velocity", value: "Very Strong (55% pre-leased ahead of OC)" },
        { metric: "Lease Non-Renewal / Default Rate", value: "Negligible (<1.5% across Grade A assets)" },
        { metric: "Expected Future Pipeline Supply (24M)", value: "1,800,000 sq.ft. planned" }
      ],
      marketVerdict: "Landlord Favourable / Low Vacancy. Heavy demand from multinational GCCs and tech firms ensures rapid pre-leasing and firm rental pricing power."
    },

    demandAnalysis: {
      buyerMix: [
        { segment: "Global Capability Centers (GCCs)", sharePercent: "42%", behaviourNote: "Leasing contiguous 30k-80k sqft floor plates. Demanding LEED Platinum, high power redundancy, and metro proximity." },
        { segment: "BFSI & Institutional Consulting", sharePercent: "30%", behaviourNote: "Seeking premium high-rise corporate suites with executive dining and acoustic insulation." },
        { segment: "Enterprise Coworking / Flex Operators", sharePercent: "16%", behaviourNote: "Taking 25k-50k sqft on revenue-share or long-term lease to serve SME tech clients." },
        { segment: "High-Street Retail & Fine Dining", sharePercent: "12%", behaviourNote: "Acquiring ground and podium spaces at high capital values to capture campus captive spend." }
      ],
      fastestSellingConfiguration: "Large Floor Plate (25,000 – 35,000 sq.ft.)",
      slowestSellingConfiguration: "Small Strata Office (<1,500 sq.ft. without central AC)",
      budgetPreference: "₹110 – ₹130/sq.ft./month (Sweet-spot for multinational Grade A office leasing)"
    },

    rentalInvestment: {
      rentalYields: [
        { configuration: "Boutique Executive Office", averageRent: "₹120/sq.ft./month", averagePrice: "₹14,500/sq.ft.", grossYield: "9.93%", vacancyRate: "3.5% (High local consulting demand)" },
        { configuration: "Corporate Suite (5k-15k sqft)", averageRent: "₹130/sq.ft./month", averagePrice: "₹15,500/sq.ft.", grossYield: "10.06%", vacancyRate: "2.8% (Steady mid-sized firm lock-in)" },
        { configuration: "Contiguous Large Floor Plate", averageRent: "₹115/sq.ft./month", averagePrice: "₹16,500/sq.ft.", grossYield: "8.36%", vacancyRate: "1.5% (Long 9-year institutional lease)" },
        { configuration: "Prime Ground Floor Retail", averageRent: "₹190/sq.ft./month", averagePrice: "₹24,000/sq.ft.", grossYield: "9.50%", vacancyRate: "1.0% (Zero vacancy in core retail)" }
      ],
      capitalAppreciation: "9.5% compounded annual capital growth expected over the next 5 years.",
      bestInvestmentOption: "Contiguous large floor plates provide unbeatable 9-year institutional security, while ground retail delivers maximum cash yield."
    },

    futurePipeline: {
      upcomingProjects: [
        { project: "Godrej Commercial One", developer: "Godrej Properties", launchTimeline: "Q3 2026", expectedPricing: "₹125/sq.ft./mo", expectedInventory: "650,000 sqft", targetSegment: "Grade A Tech Park" },
        { project: "Prestige Cyber Central", developer: "Prestige Group", launchTimeline: "Q1 2027", expectedPricing: "₹135/sq.ft./mo", expectedInventory: "800,000 sqft", targetSegment: "BFSI Headquarters" },
        { project: "Apex Global Tower", developer: "Apex Commercial", launchTimeline: "Q2 2027", expectedPricing: "₹120/sq.ft./mo", expectedInventory: "550,000 sqft", targetSegment: "GCC & Innovation Hub" }
      ],
      impactAssessment: [
        { factor: "Incoming Pipeline Volume", impact: "Pipeline is well balanced against steady net absorption run-rates (~1.45M sq.ft./year)." },
        { factor: "Metro Interchange Launch", impact: "Dramatically lifts employee convenience, allowing developers to firm up base rental rates by 5-8%." },
        { factor: "Benchmark Rental Inflation", impact: "New institutional towers launching at ₹125+ will establish a higher floor for existing assets." },
        { factor: "Secondary Strata Impact", impact: "Accelerates tenant flight away from unorganized commercial buildings lacking institutional upkeep." }
      ]
    },

    swotAnalysis: [
      {
        entity: subjectProject,
        isSubjectProject: true,
        strengths: ["Direct 0.4 km proximity to metro station", "High 81% floor plate layout efficiency", "IGBC Platinum green certification and dual power feeder"],
        weaknesses: ["Newer commercial brand presence relative to Prestige and Panchshil", "Under-construction runway until late 2026"],
        opportunities: ["Pre-lease 40% of building to a GCC anchor tenant seeking customized floor designs", "Offer superior 1:750 parking ratio"],
        threats: ["Concurrent delivery of Godrej Commercial One in late 2026"]
      },
      {
        entity: competitors[0],
        isSubjectProject: false,
        strengths: ["Market-leading brand trust and institutional pedigree", "Proven multi-city corporate tenant relationships"],
        weaknesses: ["High base rent at ₹125/sqft/mo", "Rigid 5-year lock-in terms"],
        opportunities: ["Capturing large multi-floor expansions from existing Fortune 500 tenants"],
        threats: ["Limited vacant contiguous space remaining for immediate large RFPs"]
      },
      {
        entity: competitors[1],
        isSubjectProject: false,
        strengths: ["Exceptional lifestyle design and campus food court amenities", "Strong luxury corporate brand equity"],
        weaknesses: ["High CAM expenses passed on to occupiers", "Selective leasing criteria"],
        opportunities: ["Hosting international corporate headquarters and private equity desks"],
        threats: ["Traffic congestion on immediate access service lane during evening peak hours"]
      },
      {
        entity: competitors[2],
        isSubjectProject: false,
        strengths: ["Competitive pre-leasing pricing (₹110/mo)", "Solid institutional developer track record"],
        weaknesses: ["Slightly lower floor plate efficiency (79%)", "Handover timeline scheduled for late 2026"],
        opportunities: ["Capturing mid-sized enterprise tech relocations"],
        threats: ["Cost escalation on imported facade glazing"]
      },
      {
        entity: competitors[3],
        isSubjectProject: false,
        strengths: ["Architectural landmark stature with premium glass façade", "Extensive multi-level podium parking"],
        weaknesses: ["Highest asking rent in the micro-market (₹145/mo)", "Delivery runway extends into 2027"],
        opportunities: ["Winning high-paying financial institutions and multinational law firms"],
        threats: ["Long gestation timeline exposing developer to macroeconomic hiring cycles"]
      },
      {
        entity: competitors[4],
        isSubjectProject: false,
        strengths: ["Scale of 10-acre campus with mature amenities and high tenant stickiness", "REIT backing"],
        weaknesses: ["Older tower sections lack latest smart-building IoT integrations"],
        opportunities: ["Capturing existing campus tenant expansion mandates"],
        threats: ["Tenant migration to newer, smarter Grade A+ buildings"]
      }
    ],

    salesBattleCards: [
      {
        competitor: competitors[0],
        summary: "The dominant market leader with exceptional tenant trust but high asking rents and rigid commercial terms.",
        strengths: ["Institutional reputation", "Proven global tenant base"],
        weaknesses: ["High asking rent (₹125/mo)", "Inflexible lock-in conditions"],
        customerPerception: "Prestigious and reliable, but carries an unnecessary brand premium.",
        idealCustomer: "Multinational corporations with corporate guidelines requiring specific top-3 developer portfolios.",
        likelyObjections: [
          { objection: "Prestige has an established corporate track record.", counter: "Emphasize our identical Grade A+ specifications (LEED Platinum, destination elevators, 81% efficiency) at an ₹8/sqft/month saving, delivering ₹24L annual opex savings on a 25,000 sq.ft. floor." }
        ],
        talkingPoints: [
          "Our building offers a superior 1:750 parking ratio compared to Prestige's 1:950 ratio.",
          "We offer direct metro connectivity via an enclosed skywalk, cutting employee walk times to under 3 minutes."
        ],
        closingStatement: "Why pay a corporate brand premium when you can get identical Grade A+ engineering and lower total occupancy cost with us?",
        winProbability: "70%"
      },
      {
        competitor: competitors[1],
        summary: "Lifestyle-focused institutional developer with premium amenities but higher CAM costs.",
        strengths: ["Campus amenity ecosystem", "Strong corporate wellness focus"],
        weaknesses: ["High CAM charges (₹18.5/sqft/mo)", "Limited remaining contiguous space"],
        customerPerception: "Magnificent campus, but expensive maintenance overheads.",
        idealCustomer: "Design-conscious technology and consulting firms.",
        likelyObjections: [
          { objection: "Panchshil offers extensive outdoor lifestyle recreation.", counter: "Highlight our landscaped rooftop executive deck and wellness center with 20% lower CAM charges due to captive solar net metering." }
        ],
        talkingPoints: [
          "Our energy-efficient HVAC and solar installation lower monthly CAM fees by ₹4/sqft, saving substantial operating costs.",
          "Our column-free floor plates allow higher desk density without corridor bottlenecks."
        ],
        closingStatement: "Enjoy world-class corporate architecture with highly optimized, transparent operating overheads.",
        winProbability: "65%"
      }
    ],

    positioningStrategy: [
      { lever: "Pricing Strategy", recommendation: "Launch base rent at ₹115/sq.ft./month to undercut Prestige (₹125) and Panchshil (₹120) while commanding a healthy margin over Grade B stock (₹95).", justification: "Attracts cost-conscious GCCs needing Grade A+ compliance without paying top-tier brand premiums." },
      { lever: "Floor Plate Layout", recommendation: "Engineer column-free 25,000–30,000 sq.ft. floor plates with central core layout achieving 81% carpet-to-saleable efficiency.", justification: "Directly matches the sweet-spot required by expanding multinational tech firms." },
      { lever: "Elevator Performance", recommendation: "Install destination-dispatch high-speed elevators (minimum 8 passenger elevators per tower) guaranteeing wait times <22 seconds.", justification: "Eliminates morning lobby queues, a primary pain point for tech occupiers with strict shift timings." },
      { lever: "Generous Parking Allocation", recommendation: "Provide 1 dedicated car park space per 750 sq.ft. of leased space and 1 two-wheeler space per 150 sq.ft.", justification: "Creates a decisive competitive advantage over older towers offering only 1:1000 ratios." },
      { lever: "Enclosed Metro Skywalk", recommendation: "Construct a climate-controlled skywalk linking the tower mezzanine directly into the metro concourse.", justification: "Becomes an unassailable recruitment and retention catalyst for corporate HR teams." },
      { lever: "Captive Solar Net Metering", recommendation: "Install 400 kW rooftop solar panels to offset common area lighting and basement ventilation power.", justification: "Lowers monthly CAM charges by ₹3.50/sq.ft., directly improving tenant total occupancy cost." },
      { lever: "Commercial Broker Accelerator", recommendation: "Offer 1.5 months gross rent brokerage for 5-year leases and 2.0 months for 9-year commitments, paid within 21 days.", justification: "Energizes commercial transaction teams at JLL, CBRE, and Cushman to pitch our tower first." },
      { lever: "Turnkey Fit-Out Financing", recommendation: "Provide optional amortized tenant improvement (TI) financing at 10.5% interest folded into the monthly rent.", justification: "Dramatically lowers upfront capital expenditure for expanding corporate tenants." },
      { lever: "Real-Time Indoor Air Quality", recommendation: "Display live PM2.5 and CO2 metrics on digital screens in the main lobby, verified by MERV 14 air filtration.", justification: "Appeals directly to multinational ESG and employee wellness compliance audits." },
      { lever: "Podium Retail & F&B Hub", recommendation: "Curate a 35,000 sq.ft. podium retail promenade with specialty coffee brands, banks, and casual dining.", justification: "Creates an energetic social hub, enhancing asset valuation and leasing appeal." }
    ],

    executiveDashboard: [
      { project: subjectProject, priceRating: "Strong", salesVelocityRating: "Strong", inventoryRating: "Strong", brandRating: "Moderate", valueForMoneyRating: "Strong", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[0], priceRating: "Moderate", salesVelocityRating: "Strong", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[1], priceRating: "Moderate", salesVelocityRating: "Strong", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Strong" },
      { project: competitors[2], priceRating: "Strong", salesVelocityRating: "Moderate", inventoryRating: "Strong", brandRating: "Moderate", valueForMoneyRating: "Strong", investmentRating: "Moderate", customerSatisfactionRating: "Moderate" },
      { project: competitors[3], priceRating: "Weak", salesVelocityRating: "Moderate", inventoryRating: "Moderate", brandRating: "Strong", valueForMoneyRating: "Moderate", investmentRating: "Strong", customerSatisfactionRating: "Moderate" }
    ],

    managementRecommendations: [
      { area: "Base Rent & Escalation Structure", recommendation: "Quote base warm-shell rent at ₹115/sq.ft./month with 15% escalation every 3 years on a 5+4 year lease structure.", reasoning: "Strikes the ideal balance between maximum leasing velocity and long-term capital capitalization yield.", priority: "High" },
      { area: "Parking Allocation Ratio", recommendation: "Pre-commit to a 1:750 sq.ft. parking ratio in all corporate lease contracts, offering supplemental bays on subscription.", reasoning: "Directly solves the single most common enterprise leasing objection in the corridor.", priority: "High" },
      { area: "Metro Skywalk Execution", recommendation: "Expedite statutory municipal approvals for the direct elevated pedestrian connection to the metro station.", reasoning: "Provides an unbeatable competitive edge that competing towers cannot replicate.", priority: "High" },
      { area: "Commercial Broker Outreach", recommendation: "Conduct monthly breakfast presentations with senior transaction directors from JLL, CBRE, Colliers, and Cushman & Wakefield.", reasoning: "Secures inclusion in all active corporate RFP searches across the city.", priority: "High" },
      { area: "Solar Rooftop Net-Metering", recommendation: "Commission a 400 kW solar array to power building common areas, directly passing savings to tenant CAM accounts.", reasoning: "Reduces tenant CAM burden while fulfilling corporate ESG green criteria.", priority: "High" },
      { area: "High-Efficiency Core Layout", recommendation: "Ensure 81%+ carpet efficiency with clean column-free spans of 15m x 12m for maximum modular desk planning.", reasoning: "Enables occupiers to seat 15% more employees per floor compared to competing floor plates.", priority: "High" },
      { area: "Turnkey Fit-Out Capability", recommendation: "Partner with top interior design contractors to offer pre-designed modular warm-shell and fully-furnished options.", reasoning: "Attracts corporate tenants needing to commence operations within 60 days.", priority: "Medium" },
      { area: "Podium Retail Activation", recommendation: "Pre-lease ground-floor retail to marquee third-wave coffee roasters, national banks, and convenience stores.", reasoning: "Significantly enhances daytime footfall and tenant workplace satisfaction.", priority: "Medium" },
      { area: "Digital Corporate Marketing", recommendation: "Target Corporate Real Estate Heads, Facilities VPs, and GCC leadership via targeted LinkedIn and Google Ads.", reasoning: "Builds a direct corporate pipeline alongside traditional broker channels.", priority: "Medium" },
      { area: "Statutory & RERA Compliance", recommendation: "Maintain transparent single-window documentation for fire NOC, environmental clearance, and Occupancy Certificates.", reasoning: "Eliminates legal due-diligence friction and accelerates corporate lease execution.", priority: "High" }
    ]
  };
}
