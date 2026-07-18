export type RoadsideAssistancePackageId = "none" | "roadside_24_7";

export type RoadsideAssistIncidentType =
  | "sos_24_7"
  | "breakdown_towing"
  | "replacement_vehicle"
  | "emergency_medical";

export type RoadsideAssistancePackageDefinition = {
  id: RoadsideAssistancePackageId;
  label: string;
  description: string;
  icon: string;
  price: number;
  priceType: "included" | "per_day";
  currency: string;
};

export const ROADSIDE_BENEFITS = [
  {
    id: "sos_24_7" as const,
    label: "Assistance 24/7 avec géolocalisation",
    icon: "fa-location-crosshairs",
  },
  {
    id: "breakdown_towing" as const,
    label: "Dépannage et remorquage",
    icon: "fa-truck-pickup",
  },
  {
    id: "replacement_vehicle" as const,
    label: "Véhicule de remplacement",
    icon: "fa-car-side",
  },
  {
    id: "emergency_medical" as const,
    label: "Assistance médicale d'urgence",
    icon: "fa-kit-medical",
  },
] as const;

export const ROADSIDE_ASSISTANCE_PACKAGES: RoadsideAssistancePackageDefinition[] = [
  {
    id: "none",
    label: "Sans assistance routière payante",
    description: "Contactez l'agence en cas d'incident (numéro sur votre confirmation).",
    icon: "fa-phone",
    price: 0,
    priceType: "included",
    currency: "XOF",
  },
  {
    id: "roadside_24_7",
    label: "Assistance routière 24/7",
    description:
      "Intervention géolocalisée, dépannage, remorquage, véhicule de remplacement et aide médicale d'urgence.",
    icon: "fa-road-circle-exclamation",
    price: 7_500,
    priceType: "per_day",
    currency: "XOF",
  },
];

export const ROADSIDE_INCIDENT_OPTIONS: {
  id: RoadsideAssistIncidentType;
  label: string;
  description: string;
  icon: string;
}[] = [
  {
    id: "sos_24_7",
    label: "SOS 24/7",
    description: "Alerte immédiate avec partage de votre position GPS.",
    icon: "fa-satellite-dish",
  },
  {
    id: "breakdown_towing",
    label: "Dépannage / remorquage",
    description: "Panne, batterie, crevaison ou véhicule immobilisé.",
    icon: "fa-truck-pickup",
  },
  {
    id: "replacement_vehicle",
    label: "Véhicule de remplacement",
    description: "Mobilité de continuité si votre véhicule est indisponible.",
    icon: "fa-car-side",
  },
  {
    id: "emergency_medical",
    label: "Urgence médicale",
    description: "Orientation et coordination avec les secours.",
    icon: "fa-kit-medical",
  },
];

const PACKAGE_BY_ID = new Map(ROADSIDE_ASSISTANCE_PACKAGES.map((p) => [p.id, p]));

export function getRoadsidePackage(id: string): RoadsideAssistancePackageDefinition | undefined {
  return PACKAGE_BY_ID.get(id as RoadsideAssistancePackageId);
}

export function isRoadsideAssistanceEnabled(): boolean {
  const raw = process.env.ROADSIDE_ASSISTANCE_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function defaultRoadsideAssistanceSelection(): import("@/lib/roadside-assistance/types").RoadsideAssistanceSelection {
  return { packageId: "none" };
}

export function isRoadsidePackageSubscribed(
  selection: import("@/lib/roadside-assistance/types").RoadsideAssistanceSelection | null | undefined,
): boolean {
  return selection?.packageId === "roadside_24_7";
}
