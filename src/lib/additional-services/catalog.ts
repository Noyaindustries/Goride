export const ADDITIONAL_SERVICE_CATEGORIES = {
  logistics: { label: "Livraison", icon: "fa-truck" },
  premium: { label: "Premium", icon: "fa-concierge-bell" },
  chauffeur: { label: "Chauffeur GoRide", icon: "fa-user-tie" },
  driver: { label: "Location autonome", icon: "fa-id-card" },
  fuel: { label: "Carburant", icon: "fa-gas-pump" },
} as const;

export type AdditionalServiceCategory = keyof typeof ADDITIONAL_SERVICE_CATEGORIES;

export type AdditionalServiceId =
  | "home_delivery_pickup"
  | "premium_concierge"
  | "professional_chauffeur"
  | "additional_driver"
  | "prepaid_fuel";

export type AdditionalServicePriceType = "per_day" | "per_rental" | "chauffeur_dynamic";

export type AdditionalServiceDefinition = {
  id: AdditionalServiceId;
  category: AdditionalServiceCategory;
  label: string;
  description: string;
  icon: string;
  price: number;
  priceType: AdditionalServicePriceType;
  currency: string;
};

export const ADDITIONAL_SERVICES_CATALOG: AdditionalServiceDefinition[] = [
  {
    id: "home_delivery_pickup",
    category: "logistics",
    label: "Livraison et récupération à domicile",
    description:
      "Prise en charge et restitution du véhicule à l'adresse indiquée (zone couverte, créneau à confirmer).",
    icon: "fa-house-chimney",
    price: 18_000,
    priceType: "per_rental",
    currency: "XOF",
  },
  {
    id: "premium_concierge",
    category: "premium",
    label: "Service conciergerie premium",
    description:
      "Accompagnement dédié : réservations, itinéraires, assistance 7j/7 pendant la location.",
    icon: "fa-bell-concierge",
    price: 12_000,
    priceType: "per_day",
    currency: "XOF",
  },
  {
    id: "professional_chauffeur",
    category: "chauffeur",
    label: "Chauffeur professionnel GoRide",
    description:
      "GoRide affecte un chauffeur salarié/partenaire certifié : vous êtes passager, pas conducteur. Assignation confirmée par nos équipes RH avant le départ.",
    icon: "fa-user-tie",
    price: 0,
    priceType: "chauffeur_dynamic",
    currency: "XOF",
  },
  {
    id: "additional_driver",
    category: "driver",
    label: "Second conducteur (location autonome)",
    description:
      "Un autre conducteur autorisé en plus de vous, si vous louez sans chauffeur GoRide (permis et pièce d'identité requis).",
    icon: "fa-id-card",
    price: 5_000,
    priceType: "per_day",
    currency: "XOF",
  },
  {
    id: "prepaid_fuel",
    category: "fuel",
    label: "Plein de carburant pré-payé",
    description:
      "Restitution sans obligation de faire le plein (selon niveau à la prise en main).",
    icon: "fa-gas-pump",
    price: 28_000,
    priceType: "per_rental",
    currency: "XOF",
  },
];

const CATALOG_BY_ID = new Map(ADDITIONAL_SERVICES_CATALOG.map((s) => [s.id, s]));

export function getAdditionalService(id: string): AdditionalServiceDefinition | undefined {
  return CATALOG_BY_ID.get(id as AdditionalServiceId);
}

export function catalogByCategory(): Record<
  AdditionalServiceCategory,
  AdditionalServiceDefinition[]
> {
  const out = {} as Record<AdditionalServiceCategory, AdditionalServiceDefinition[]>;
  for (const key of Object.keys(ADDITIONAL_SERVICE_CATEGORIES) as AdditionalServiceCategory[]) {
    out[key] = [];
  }
  for (const item of ADDITIONAL_SERVICES_CATALOG) {
    out[item.category].push(item);
  }
  return out;
}

export function isAdditionalServicesEnabled(): boolean {
  const raw = process.env.ADDITIONAL_SERVICES_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}
