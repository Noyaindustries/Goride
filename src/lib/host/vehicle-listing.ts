import { FuelType, Transmission, VehicleListingStatus, VehicleStatus } from "@prisma/client";
import { ADMIN_FUEL_TYPES, ADMIN_TRANSMISSIONS } from "@/lib/admin/admin-vehicle-options";

import { isGorideCity } from "@/lib/platform/cities";

export type HostVehicleInput = {
  city: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: Transmission;
  fuelType: FuelType;
  seats: number;
  doors: number;
  pricePerDay: number;
  mileage: number;
  fuelLevel: number;
  licensePlate: string;
  description?: string | null;
  color?: string | null;
};

function isEnumValue<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

function readString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function readInt(value: unknown, min: number, max: number): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  const n = Math.round(value);
  if (n < min || n > max) return undefined;
  return n;
}

export function parseHostVehicleInput(body: unknown): HostVehicleInput | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête invalide." };
  }
  const b = body as Record<string, unknown>;

  const city = readString(b.city);
  const brand = readString(b.brand);
  const model = readString(b.model);
  const licensePlate = readString(b.licensePlate)?.toUpperCase();
  const year = readInt(b.year, 1995, new Date().getFullYear() + 1);
  const seats = readInt(b.seats, 1, 12) ?? 5;
  const doors = readInt(b.doors, 2, 6) ?? 5;
  const mileage = readInt(b.mileage, 0, 2_000_000) ?? 0;
  const fuelLevel = readInt(b.fuelLevel, 0, 100) ?? 100;
  const pricePerDay = readInt(b.pricePerDay, 5000, 10_000_000);

  if (!city || !isGorideCity(city) || !brand || !model || !licensePlate || year === undefined || pricePerDay === undefined) {
    return { error: "Renseignez marque, modèle, immatriculation, ville et tarif horaire." };
  }
  const category = readString(b.category);
  if (!category) {
    return { error: "Catégorie invalide." };
  }
  if (!isEnumValue(b.transmission, ADMIN_TRANSMISSIONS)) {
    return { error: "Transmission invalide." };
  }
  if (!isEnumValue(b.fuelType, ADMIN_FUEL_TYPES)) {
    return { error: "Carburant invalide." };
  }

  return {
    city,
    brand,
    model,
    year,
    category,
    transmission: b.transmission,
    fuelType: b.fuelType,
    seats,
    doors,
    pricePerDay,
    mileage,
    fuelLevel,
    licensePlate,
    description: readString(b.description) ?? null,
    color: readString(b.color) ?? null,
  };
}

export const LISTING_STATUS_LABELS: Record<VehicleListingStatus, string> = {
  brouillon: "Brouillon",
  en_attente: "En validation",
  publie: "En ligne",
  refuse: "Refusé",
  retire: "Retiré",
};

export function canHostEditListing(status: VehicleListingStatus): boolean {
  return status === VehicleListingStatus.brouillon || status === VehicleListingStatus.refuse;
}

export function canHostSubmitListing(status: VehicleListingStatus): boolean {
  return status === VehicleListingStatus.brouillon || status === VehicleListingStatus.refuse;
}

export function canHostRetireListing(status: VehicleListingStatus): boolean {
  return status === VehicleListingStatus.publie || status === VehicleListingStatus.en_attente;
}

/** Commission hôte sur le prix location (hors chauffeur). */
export const HOST_COMMISSION_RATE = 0.75;

export const HOST_DEFAULT_VEHICLE_STATUS = VehicleStatus.hors_service;
