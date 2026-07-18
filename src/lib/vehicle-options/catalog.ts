export const VEHICLE_OPTION_CATEGORIES = {
  connectivity: { label: "Connectivité", icon: "fa-wifi" },
  child: { label: "Sièges enfant", icon: "fa-baby" },
  transport: { label: "Transport & équipement", icon: "fa-bicycle" },
  safety: { label: "Sécurité & confort", icon: "fa-shield-alt" },
} as const;

export type VehicleOptionCategory = keyof typeof VEHICLE_OPTION_CATEGORIES;

export type VehicleOptionId =
  | "gps_external"
  | "wifi_hotspot"
  | "child_seat_baby"
  | "child_seat_toddler"
  | "child_seat_booster"
  | "bike_rack"
  | "roof_box"
  | "snow_chains"
  | "dashcam"
  | "handsfree_kit";

export type VehicleOptionPriceType = "per_day" | "per_rental";

export type VehicleOptionDefinition = {
  id: VehicleOptionId;
  category: VehicleOptionCategory;
  label: string;
  description: string;
  icon: string;
  price: number;
  priceType: VehicleOptionPriceType;
  currency: string;
  maxQuantity: number;
  /** Âge / taille indicatif pour les sièges enfant */
  hint?: string;
};

export const VEHICLE_OPTIONS_CATALOG: VehicleOptionDefinition[] = [
  {
    id: "gps_external",
    category: "connectivity",
    label: "GPS externe",
    description: "Navigation dédiée avec cartes hors-ligne et trafic.",
    icon: "fa-location-dot",
    price: 3_500,
    priceType: "per_day",
    currency: "XOF",
    maxQuantity: 1,
  },
  {
    id: "wifi_hotspot",
    category: "connectivity",
    label: "Wi-Fi embarqué",
    description: "Hotspot 4G partagé (fair use 5 Go/jour).",
    icon: "fa-wifi",
    price: 4_000,
    priceType: "per_day",
    currency: "XOF",
    maxQuantity: 1,
  },
  {
    id: "child_seat_baby",
    category: "child",
    label: "Siège bébé",
    description: "Groupe 0+ — dos à la route, 0 à 13 kg.",
    icon: "fa-baby",
    price: 2_500,
    priceType: "per_day",
    currency: "XOF",
    maxQuantity: 2,
    hint: "0-13 kg",
  },
  {
    id: "child_seat_toddler",
    category: "child",
    label: "Siège auto enfant",
    description: "Groupe 1 — 9 à 18 kg.",
    icon: "fa-child",
    price: 2_500,
    priceType: "per_day",
    currency: "XOF",
    maxQuantity: 2,
    hint: "9-18 kg",
  },
  {
    id: "child_seat_booster",
    category: "child",
    label: "Rehausseur",
    description: "Groupe 2/3 — 15 à 36 kg.",
    icon: "fa-chair",
    price: 1_800,
    priceType: "per_day",
    currency: "XOF",
    maxQuantity: 2,
    hint: "15-36 kg",
  },
  {
    id: "bike_rack",
    category: "transport",
    label: "Porte-vélos",
    description: "Porte-vélos arrière — 2 vélos max.",
    icon: "fa-bicycle",
    price: 5_500,
    priceType: "per_rental",
    currency: "XOF",
    maxQuantity: 1,
  },
  {
    id: "roof_box",
    category: "transport",
    label: "Coffre de toit",
    description: "Coffre rigide ~400 L (barres incluses si compatibles).",
    icon: "fa-box",
    price: 7_500,
    priceType: "per_rental",
    currency: "XOF",
    maxQuantity: 1,
  },
  {
    id: "snow_chains",
    category: "transport",
    label: "Chaînes à neige",
    description: "Paire homologuée — montage par l'agence sur demande.",
    icon: "fa-snowflake",
    price: 4_500,
    priceType: "per_rental",
    currency: "XOF",
    maxQuantity: 1,
  },
  {
    id: "dashcam",
    category: "safety",
    label: "Dashcam",
    description: "Enregistrement avant/arrière, carte SD incluse.",
    icon: "fa-video",
    price: 2_000,
    priceType: "per_day",
    currency: "XOF",
    maxQuantity: 1,
  },
  {
    id: "handsfree_kit",
    category: "safety",
    label: "Kit mains-libres",
    description: "Support smartphone + Bluetooth FM pour appels légaux.",
    icon: "fa-mobile-screen",
    price: 1_500,
    priceType: "per_rental",
    currency: "XOF",
    maxQuantity: 1,
  },
];

const CATALOG_BY_ID = new Map(VEHICLE_OPTIONS_CATALOG.map((o) => [o.id, o]));

export function getVehicleOption(id: string): VehicleOptionDefinition | undefined {
  return CATALOG_BY_ID.get(id as VehicleOptionId);
}

export function isVehicleOptionsEnabled(): boolean {
  const raw = process.env.VEHICLE_OPTIONS_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function catalogByCategory(): Record<
  VehicleOptionCategory,
  VehicleOptionDefinition[]
> {
  const grouped = {} as Record<VehicleOptionCategory, VehicleOptionDefinition[]>;
  for (const key of Object.keys(VEHICLE_OPTION_CATEGORIES) as VehicleOptionCategory[]) {
    grouped[key] = [];
  }
  for (const opt of VEHICLE_OPTIONS_CATALOG) {
    grouped[opt.category].push(opt);
  }
  return grouped;
}
