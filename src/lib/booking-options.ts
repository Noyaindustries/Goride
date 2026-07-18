export const RENTAL_TYPE_OPTIONS = [
  { value: "horaire", label: "Par horaire" },
  { value: "journaliere", label: "Journalière" },
] as const;

export const DURATION_HOUR_OPTIONS = [
  { value: 1, label: "1 heure" },
  { value: 2, label: "2 heures" },
  { value: 3, label: "3 heures" },
  { value: 4, label: "4 heures" },
  { value: 6, label: "6 heures" },
  { value: 8, label: "8 heures" },
  { value: 12, label: "12 heures" },
  { value: 24, label: "24 heures" },
] as const;

export const TRAVEL_ZONE_OPTIONS = [
  { value: "abidjan-intra-muros", label: "Intra-Abidjan" },
  { value: "grand-abidjan", label: "Grand-Abidjan" },
  { value: "hors-abidjan", label: "Hors Abidjan" },
] as const;

export const DURATION_OPTIONS = [
  { value: 1, label: "1 jour" },
  { value: 2, label: "2 jours" },
  { value: 3, label: "3 jours" },
  { value: 7, label: "1 semaine" },
  { value: 14, label: "2 semaines" },
  { value: 30, label: "1 mois" },
] as const;

export type RentalType = (typeof RENTAL_TYPE_OPTIONS)[number]["value"];
export type TravelZone = (typeof TRAVEL_ZONE_OPTIONS)[number]["value"];

/** Taux d'acompte à la réservation (30 %). */
export const BOOKING_DEPOSIT_RATE = 0.3;

/** Libellé de la ligne forfait carburant (devis, récap, admin). */
export const FUEL_PACKAGE_LABEL = "Forfait carburant";

/** Forfait carburant par heure de location (XOF). */
export const FUEL_PACKAGE_PER_HOUR = 3_000;

export type AgencyPickupRecord = {
  id: string;
  name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  phone: string | null;
};

export type PickupLocationSource = "agency" | "place";

export function toPickupLocation(agency: AgencyPickupRecord): VehiclePickupLocation {
  return {
    id: agency.id,
    source: "agency",
    label: agency.name,
    city: agency.city,
    address: agency.address,
    latitude: agency.latitude,
    longitude: agency.longitude,
    phone: agency.phone,
  };
}

export function placeToPickupLocation(place: {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
}): VehiclePickupLocation {
  return {
    id: `place:${place.id}`,
    source: "place",
    label: place.name,
    city: place.city,
    address: place.address,
    latitude: place.latitude,
    longitude: place.longitude,
  };
}

export type VehiclePickupLocation = {
  id: string;
  source: PickupLocationSource;
  label: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  phone?: string | null;
};

export function formatPickupLabel(location: VehiclePickupLocation): string {
  const where = location.city
    ? `${location.address}, ${location.city}`
    : location.address;
  return `${location.label} — ${where}`;
}

export function pickupLocationKindLabel(location: VehiclePickupLocation): string {
  return location.source === "agency" ? "Point de retrait" : "Lieu / adresse";
}

export function formatPickupCoordinates(location: VehiclePickupLocation): string {
  return `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}`;
}

export function rentalTypeLabel(value: RentalType): string {
  return RENTAL_TYPE_OPTIONS.find((o) => o.value === value)?.label ?? "—";
}

export function travelZoneLabel(value: TravelZone): string {
  return TRAVEL_ZONE_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

export function durationHoursLabel(hours: number): string {
  return DURATION_HOUR_OPTIONS.find((o) => o.value === hours)?.label ?? `${hours} heure(s)`;
}

export function durationLabel(days: number): string {
  return DURATION_OPTIONS.find((o) => o.value === days)?.label ?? `${days} jour(s)`;
}

export function buildBookingContextNotes(input: {
  pickupLocation: VehiclePickupLocation;
  travelZone: TravelZone;
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  extraNotes?: string;
}): string {
  const durationLine =
    input.rentalType === "horaire"
      ? `Durée : ${durationHoursLabel(input.durationHours)}`
      : `Durée : ${durationLabel(input.durationDays)}`;

  const lines = [
    `Point de départ (${pickupLocationKindLabel(input.pickupLocation)}) : ${formatPickupLabel(input.pickupLocation)}`,
    `Coordonnées GPS : ${formatPickupCoordinates(input.pickupLocation)}`,
    `Zone de déplacement : ${travelZoneLabel(input.travelZone)}`,
    `Type de réservation : ${rentalTypeLabel(input.rentalType)}`,
    durationLine,
  ];
  if (input.extraNotes?.trim()) {
    lines.push("", input.extraNotes.trim());
  }
  return lines.join("\n");
}
