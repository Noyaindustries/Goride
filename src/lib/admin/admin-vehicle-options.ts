import type { FuelType, Transmission, VehicleStatus } from "@prisma/client";

/** @deprecated Préférer la liste dynamique via /api/admin/vehicle-categories */
export const LEGACY_VEHICLE_CATEGORY_SLUGS = [
  "economique",
  "compacte",
  "suv",
  "premium",
  "luxe",
  "electrique",
] as const;

export const ADMIN_VEHICLE_STATUSES = [
  "disponible",
  "reserve",
  "en_location",
  "maintenance",
  "hors_service",
] as const satisfies readonly VehicleStatus[];

export const ADMIN_TRANSMISSIONS = ["manuelle", "automatique"] as const satisfies readonly Transmission[];

export const ADMIN_FUEL_TYPES = [
  "essence",
  "diesel",
  "hybride",
  "electrique",
] as const satisfies readonly FuelType[];

export const ADMIN_VEHICLE_RENTAL_TYPES = [
  { value: "horaire", label: "À l'heure" },
  { value: "journaliere", label: "À la journée" },
] as const;
