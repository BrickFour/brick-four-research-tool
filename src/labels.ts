export type PropertyType = "residential" | "industrial" | "commercial";

export interface PropertyTypeLabels {
  propertyTypeBadge: string;
  // Project intelligence / Product config columns
  bhk2Header: string;
  bhk3Header: string;
  sqftPriceHeader: string;
  carpetAreaHeader: string;
  ratePerCarpetSqftHeader: string;
  floorPlanEfficiencyHeader: string;
  towersFloorsHeader: string;
  reraStatusHeader: string;
  // Extra display helpers
  bhk2Short: string;
  bhk3Short: string;
  ratePerSqftShort: string;
}

export const PROPERTY_TYPE_LABELS: Record<PropertyType, PropertyTypeLabels> = {
  residential: {
    propertyTypeBadge: "Residential",
    bhk2Header: "2 BHK (Carpet+₹)",
    bhk3Header: "3 BHK (Carpet+₹)",
    sqftPriceHeader: "₹/sqft (Carpet)",
    carpetAreaHeader: "Carpet Area",
    ratePerCarpetSqftHeader: "Rate / sqft",
    floorPlanEfficiencyHeader: "Efficiency",
    towersFloorsHeader: "Towers/Floors",
    reraStatusHeader: "RERA",
    bhk2Short: "2 BHK",
    bhk3Short: "3 BHK",
    ratePerSqftShort: "Avg Price/Sqft",
  },
  industrial: {
    propertyTypeBadge: "Industrial",
    bhk2Header: "Small Unit/Plot",
    bhk3Header: "Large Unit/Plot",
    sqftPriceHeader: "Sale ₹/sq.ft.",
    carpetAreaHeader: "Leasable Area",
    ratePerCarpetSqftHeader: "Rate (₹/sq.ft.)",
    floorPlanEfficiencyHeader: "Land-Use Efficiency",
    towersFloorsHeader: "Sheds & Clear Height",
    reraStatusHeader: "Approvals",
    bhk2Short: "Small Unit/Plot",
    bhk3Short: "Large Unit/Plot",
    ratePerSqftShort: "Sale ₹/sq.ft.",
  },
  commercial: {
    propertyTypeBadge: "Commercial",
    bhk2Header: "Small Unit",
    bhk3Header: "Large Floor Plate",
    sqftPriceHeader: "Sale ₹/sq.ft.",
    carpetAreaHeader: "Carpet Area",
    ratePerCarpetSqftHeader: "Rate (₹/sq.ft.)",
    floorPlanEfficiencyHeader: "Efficiency (Loading)",
    towersFloorsHeader: "Towers & Floors",
    reraStatusHeader: "RERA / OC",
    bhk2Short: "Small Unit",
    bhk3Short: "Large Floor Plate",
    ratePerSqftShort: "Sale ₹/sq.ft.",
  },
};

export function getPropertyLabels(propertyType?: PropertyType | string): PropertyTypeLabels {
  if (propertyType === "industrial") return PROPERTY_TYPE_LABELS.industrial;
  if (propertyType === "commercial") return PROPERTY_TYPE_LABELS.commercial;
  return PROPERTY_TYPE_LABELS.residential;
}
