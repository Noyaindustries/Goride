import type { TravelZone } from "@/lib/booking-options";

/** Zones de circulation / tarification côté flotte. */
export const SERVICE_ZONES = ["abidjan", "hors_abidjan"] as const;
export type ServiceZone = (typeof SERVICE_ZONES)[number];

export const SERVICE_ZONE_OPTIONS: { value: ServiceZone; label: string }[] = [
  { value: "abidjan", label: "Abidjan" },
  { value: "hors_abidjan", label: "Hors Abidjan" },
];

export function serviceZoneLabel(zone: ServiceZone): string {
  return SERVICE_ZONE_OPTIONS.find((z) => z.value === zone)?.label ?? zone;
}

export function isServiceZone(value: string): value is ServiceZone {
  return (SERVICE_ZONES as readonly string[]).includes(value);
}

/** Zone tarifaire à partir du choix client à la réservation. */
export function travelZoneToServiceZone(travelZone: TravelZone): ServiceZone {
  if (travelZone === "hors-abidjan") return "hors_abidjan";
  return "abidjan";
}

export function vehicleSupportsTravelZone(
  vehicle: { operatesAbidjan: boolean; operatesHorsAbidjan: boolean },
  travelZone: TravelZone,
): boolean {
  const zone = travelZoneToServiceZone(travelZone);
  if (zone === "hors_abidjan") return vehicle.operatesHorsAbidjan;
  return vehicle.operatesAbidjan;
}
