export const INSURANCE_CATEGORIES = {
  coverage: { label: "Formule de couverture", icon: "fa-shield-halved" },
  protection: { label: "Protection complémentaire", icon: "fa-user-shield" },
  cancellation: { label: "Annulation", icon: "fa-calendar-xmark" },
  assistance: { label: "Assistance & franchise", icon: "fa-road" },
} as const;

export type InsuranceCategory = keyof typeof INSURANCE_CATEGORIES;

export type InsurancePackageId = "basic" | "all_risk";

export type InsuranceAddonId =
  | "personal_baggage"
  | "cancellation"
  | "theft_glass"
  | "zero_km_franchise";

export type InsurancePriceType = "included" | "per_day" | "per_rental" | "percent_of_rental";

export type InsurancePackageDefinition = {
  id: InsurancePackageId;
  label: string;
  description: string;
  icon: string;
  price: number;
  priceType: "included" | "per_day";
  currency: string;
  franchiseNote?: string;
};

export type InsuranceAddonDefinition = {
  id: InsuranceAddonId;
  category: Exclude<InsuranceCategory, "coverage">;
  label: string;
  description: string;
  icon: string;
  price: number;
  priceType: Exclude<InsurancePriceType, "included">;
  currency: string;
  /** Pour assurance annulation (% du montant location + options) */
  percentOfRental?: number;
};

export const INSURANCE_PACKAGES: InsurancePackageDefinition[] = [
  {
    id: "basic",
    label: "Assurance de base",
    description:
      "Responsabilité civile et garanties légales incluses. Franchise standard en cas de sinistre responsable.",
    icon: "fa-shield",
    price: 0,
    priceType: "included",
    currency: "XOF",
    franchiseNote: "Franchise standard applicable",
  },
  {
    id: "all_risk",
    label: "Assurance tous risques",
    description:
      "Couverture étendue : dommages au véhicule, vol, incendie, bris de glace (selon conditions générales).",
    icon: "fa-shield-halved",
    price: 8_500,
    priceType: "per_day",
    currency: "XOF",
    franchiseNote: "Franchise réduite",
  },
];

export const INSURANCE_ADDONS: InsuranceAddonDefinition[] = [
  {
    id: "personal_baggage",
    category: "protection",
    label: "Protection personnelle & bagages",
    description: "Accident corporel conducteur/passagers et bagages (plafonds contractuels).",
    icon: "fa-suitcase",
    price: 2_800,
    priceType: "per_day",
    currency: "XOF",
  },
  {
    id: "cancellation",
    category: "cancellation",
    label: "Assurance annulation",
    description: "Remboursement selon motifs couverts (maladie, force majeure…) avant prise en main.",
    icon: "fa-ban",
    price: 0,
    priceType: "percent_of_rental",
    percentOfRental: 8,
    currency: "XOF",
  },
  {
    id: "theft_glass",
    category: "protection",
    label: "Protection vol & bris de glace",
    description: "Renfort vol et vitrages (sans remplacer la formule tous risques si déjà souscrite).",
    icon: "fa-car-burst",
    price: 3_200,
    priceType: "per_day",
    currency: "XOF",
  },
  {
    id: "zero_km_franchise",
    category: "assistance",
    label: "Assistance 0 km & rachat de franchise",
    description: "Dépannage sur place + prise en charge de la franchise en cas de sinistre couvert.",
    icon: "fa-wrench",
    price: 4_500,
    priceType: "per_day",
    currency: "XOF",
  },
];

const PACKAGE_BY_ID = new Map(INSURANCE_PACKAGES.map((p) => [p.id, p]));
const ADDON_BY_ID = new Map(INSURANCE_ADDONS.map((a) => [a.id, a]));

export function getInsurancePackage(id: string): InsurancePackageDefinition | undefined {
  return PACKAGE_BY_ID.get(id as InsurancePackageId);
}

export function getInsuranceAddon(id: string): InsuranceAddonDefinition | undefined {
  return ADDON_BY_ID.get(id as InsuranceAddonId);
}

export function isInsuranceEnabled(): boolean {
  const raw = process.env.INSURANCE_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function defaultInsuranceSelection(): import("@/lib/insurance/types").InsuranceSelection {
  return { packageId: "basic", addons: [] };
}
