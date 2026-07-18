import "server-only";

import { FuelType, Transmission, VehicleStatus } from "@prisma/client";
import {
  ADMIN_FUEL_TYPES,
  ADMIN_TRANSMISSIONS,
  ADMIN_VEHICLE_STATUSES,
} from "@/lib/admin/admin-vehicle-options";
import { parseVehicleImageUrls } from "@/lib/admin/vehicle-gallery";
import { isGorideCity } from "@/lib/platform/cities";
import type { RentalType } from "@/lib/booking-options";
import { isValidFleetCategorySlug } from "@/lib/fleet/categories";
import { isRentalType, storedHourlyRateFromFormPrice } from "@/lib/fleet/vehicle-pricing";
import { buildVehicleZonePersistData } from "@/lib/fleet/vehicle-zone-pricing";

export {
  ADMIN_FUEL_TYPES,
  ADMIN_TRANSMISSIONS,
  ADMIN_VEHICLE_STATUSES,
} from "@/lib/admin/admin-vehicle-options";

export type AdminVehicleWriteInput = {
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
  status?: VehicleStatus;
  description?: string | null;
  imageUrls?: string[];
  isFeatured?: boolean;
  defaultRentalType: RentalType;
  operatesAbidjan: boolean;
  operatesHorsAbidjan: boolean;
  abidjanTariffId: string | null;
  horsAbidjanTariffId: string | null;
  pricePerDayAbidjan: number | null;
  pricePerDayHorsAbidjan: number | null;
};

export type AdminVehiclePatchInput = Partial<AdminVehicleWriteInput>;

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

function readDefaultRentalType(value: unknown): RentalType | undefined {
  if (typeof value !== "string" || !isRentalType(value)) return undefined;
  return value;
}

function readBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function readTariffId(value: unknown): string | null {
  if (value === null || value === "") return null;
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseVehicleZoneFields(
  b: Record<string, unknown>,
  pricePerDay: number,
  defaultRentalType: RentalType,
): Pick<
  AdminVehicleWriteInput,
  | "operatesAbidjan"
  | "operatesHorsAbidjan"
  | "abidjanTariffId"
  | "horsAbidjanTariffId"
  | "pricePerDayAbidjan"
  | "pricePerDayHorsAbidjan"
  | "pricePerDay"
> {
  const operatesAbidjan = readBool(b.operatesAbidjan, true);
  const operatesHorsAbidjan = readBool(b.operatesHorsAbidjan, false);
  const useCustomAbidjanPrice = readBool(b.useCustomAbidjanPrice, false);
  const useCustomHorsAbidjanPrice = readBool(b.useCustomHorsAbidjanPrice, false);

  const customAbidjanRaw =
    b.customAbidjanPrice ??
    b.pricePerDayAbidjan ??
    (useCustomAbidjanPrice ? pricePerDay : null);
  const customHorsRaw =
    b.customHorsAbidjanPrice ??
    b.pricePerDayHorsAbidjan ??
    (useCustomHorsAbidjanPrice ? pricePerDay : null);

  const customAbidjanPrice =
    useCustomAbidjanPrice && customAbidjanRaw != null
      ? readInt(customAbidjanRaw, 1000, 10_000_000) ?? null
      : null;
  const customHorsAbidjanPrice =
    useCustomHorsAbidjanPrice && customHorsRaw != null
      ? readInt(customHorsRaw, 1000, 10_000_000) ?? null
      : null;

  const hourlyFallback = storedHourlyRateFromFormPrice(pricePerDay, defaultRentalType);

  try {
    return buildVehicleZonePersistData({
      operatesAbidjan,
      operatesHorsAbidjan,
      abidjanTariffId: readTariffId(b.abidjanTariffId),
      horsAbidjanTariffId: readTariffId(b.horsAbidjanTariffId),
      useCustomAbidjanPrice,
      useCustomHorsAbidjanPrice,
      customAbidjanPrice: customAbidjanPrice
        ? storedHourlyRateFromFormPrice(customAbidjanPrice, defaultRentalType)
        : null,
      customHorsAbidjanPrice: customHorsAbidjanPrice
        ? storedHourlyRateFromFormPrice(customHorsAbidjanPrice, defaultRentalType)
        : null,
      defaultRentalType,
      fallbackPricePerDay: hourlyFallback,
    });
  } catch (err) {
    throw err instanceof Error ? err : new Error("Zones de circulation invalides.");
  }
}

export function parseAdminVehicleCreate(body: unknown): AdminVehicleWriteInput | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête invalide." };
  }
  const b = body as Record<string, unknown>;

  const city = readString(b.city);
  const brand = readString(b.brand);
  const model = readString(b.model);
  const licensePlate = readString(b.licensePlate);
  const year = readInt(b.year, 1995, new Date().getFullYear() + 1);
  const seats = readInt(b.seats, 1, 12) ?? 5;
  const doors = readInt(b.doors, 2, 6) ?? 5;
  const mileage = readInt(b.mileage, 0, 2_000_000) ?? 0;
  const fuelLevel = readInt(b.fuelLevel, 0, 100) ?? 100;
  const pricePerDay = readInt(b.pricePerDay, 1, 10_000_000);

  if (!city || !isGorideCity(city) || !brand || !model || !licensePlate || year === undefined || pricePerDay === undefined) {
    return { error: "Champs obligatoires manquants ou invalides." };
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

  const status =
    b.status !== undefined && isEnumValue(b.status, ADMIN_VEHICLE_STATUSES)
      ? b.status
      : VehicleStatus.disponible;

  const description =
    b.description === null || b.description === undefined
      ? undefined
      : typeof b.description === "string"
        ? b.description.trim() || null
        : undefined;

  const imageUrlsParsed = parseVehicleImageUrls(b.imageUrls);
  if (imageUrlsParsed && "error" in imageUrlsParsed) {
    return { error: imageUrlsParsed.error };
  }

  const isFeatured = typeof b.isFeatured === "boolean" ? b.isFeatured : false;
  const defaultRentalType = readDefaultRentalType(b.defaultRentalType) ?? "horaire";

  let zoneFields: ReturnType<typeof parseVehicleZoneFields>;
  try {
    zoneFields = parseVehicleZoneFields(b, pricePerDay, defaultRentalType);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Zones de circulation invalides.",
    };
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
    pricePerDay: zoneFields.pricePerDay,
    mileage,
    fuelLevel,
    licensePlate: licensePlate.toUpperCase(),
    status,
    description,
    imageUrls: imageUrlsParsed,
    isFeatured,
    defaultRentalType,
    operatesAbidjan: zoneFields.operatesAbidjan,
    operatesHorsAbidjan: zoneFields.operatesHorsAbidjan,
    abidjanTariffId: zoneFields.abidjanTariffId,
    horsAbidjanTariffId: zoneFields.horsAbidjanTariffId,
    pricePerDayAbidjan: zoneFields.pricePerDayAbidjan,
    pricePerDayHorsAbidjan: zoneFields.pricePerDayHorsAbidjan,
  };
}

function draftLicensePlate(explicit?: string): string {
  const plate = explicit?.trim().toUpperCase();
  if (plate && plate.length >= 3) return plate;
  return `BR-${Date.now().toString(36).slice(-8).toUpperCase()}`;
}

/** Création brouillon admin (auto-sauvegarde) — champs partiels acceptés. */
export function parseAdminVehicleDraft(body: unknown): AdminVehicleWriteInput | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête invalide." };
  }
  const b = body as Record<string, unknown>;

  const city = readString(b.city) ?? "Abidjan";
  if (!isGorideCity(city)) {
    return { error: "Ville invalide." };
  }

  const brand = readString(b.brand);
  const model = readString(b.model);
  if (!brand || !model) {
    return { error: "Marque et modèle requis pour enregistrer le brouillon." };
  }

  const year = readInt(b.year, 1995, new Date().getFullYear() + 1) ?? new Date().getFullYear();
  const seats = readInt(b.seats, 1, 12) ?? 5;
  const doors = readInt(b.doors, 2, 6) ?? 5;
  const mileage = readInt(b.mileage, 0, 2_000_000) ?? 0;
  const fuelLevel = readInt(b.fuelLevel, 0, 100) ?? 100;
  const pricePerDay = readInt(b.pricePerDay, 1000, 10_000_000) ?? 35_000;

  const category = readString(b.category) ?? "economique";
  const transmission = isEnumValue(b.transmission, ADMIN_TRANSMISSIONS)
    ? b.transmission
    : Transmission.automatique;
  const fuelType = isEnumValue(b.fuelType, ADMIN_FUEL_TYPES) ? b.fuelType : FuelType.essence;

  const status = VehicleStatus.maintenance;

  const description =
    b.description === null || b.description === undefined
      ? null
      : typeof b.description === "string"
        ? b.description.trim() || null
        : null;

  const imageUrlsParsed = parseVehicleImageUrls(b.imageUrls);
  if (imageUrlsParsed && "error" in imageUrlsParsed) {
    return { error: imageUrlsParsed.error };
  }

  const isFeatured = typeof b.isFeatured === "boolean" ? b.isFeatured : false;
  const defaultRentalType = readDefaultRentalType(b.defaultRentalType) ?? "horaire";

  let zoneFields: ReturnType<typeof parseVehicleZoneFields>;
  try {
    zoneFields = parseVehicleZoneFields(b, pricePerDay, defaultRentalType);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Zones de circulation invalides.",
    };
  }

  return {
    city,
    brand,
    model,
    year,
    category,
    transmission,
    fuelType,
    seats,
    doors,
    pricePerDay: zoneFields.pricePerDay,
    mileage,
    fuelLevel,
    licensePlate: draftLicensePlate(readString(b.licensePlate)),
    status,
    description,
    imageUrls: imageUrlsParsed,
    isFeatured,
    defaultRentalType,
    operatesAbidjan: zoneFields.operatesAbidjan,
    operatesHorsAbidjan: zoneFields.operatesHorsAbidjan,
    abidjanTariffId: zoneFields.abidjanTariffId,
    horsAbidjanTariffId: zoneFields.horsAbidjanTariffId,
    pricePerDayAbidjan: zoneFields.pricePerDayAbidjan,
    pricePerDayHorsAbidjan: zoneFields.pricePerDayHorsAbidjan,
  };
}

export function parseAdminVehiclePatch(body: unknown): AdminVehiclePatchInput | { error: string } {
  if (!body || typeof body !== "object") {
    return { error: "Corps de requête invalide." };
  }
  const b = body as Record<string, unknown>;
  const patch: AdminVehiclePatchInput = {};

  const city = readString(b.city);
  if (b.city !== undefined && (!city || !isGorideCity(city))) return { error: "Ville invalide." };
  if (city) patch.city = city;

  const brand = readString(b.brand);
  if (b.brand !== undefined && !brand) return { error: "Marque invalide." };
  if (brand) patch.brand = brand;

  const model = readString(b.model);
  if (b.model !== undefined && !model) return { error: "Modèle invalide." };
  if (model) patch.model = model;

  const licensePlate = readString(b.licensePlate);
  if (b.licensePlate !== undefined && !licensePlate) return { error: "Immatriculation invalide." };
  if (licensePlate) patch.licensePlate = licensePlate.toUpperCase();

  if (b.year !== undefined) {
    const year = readInt(b.year, 1995, new Date().getFullYear() + 1);
    if (year === undefined) return { error: "Année invalide." };
    patch.year = year;
  }

  if (b.seats !== undefined) {
    const seats = readInt(b.seats, 1, 12);
    if (seats === undefined) return { error: "Nombre de places invalide." };
    patch.seats = seats;
  }

  if (b.doors !== undefined) {
    const doors = readInt(b.doors, 2, 6);
    if (doors === undefined) return { error: "Nombre de portes invalide." };
    patch.doors = doors;
  }

  if (b.mileage !== undefined) {
    const mileage = readInt(b.mileage, 0, 2_000_000);
    if (mileage === undefined) return { error: "Kilométrage invalide." };
    patch.mileage = mileage;
  }

  if (b.fuelLevel !== undefined) {
    const fuelLevel = readInt(b.fuelLevel, 0, 100);
    if (fuelLevel === undefined) return { error: "Niveau carburant invalide." };
    patch.fuelLevel = fuelLevel;
  }

  if (b.pricePerDay !== undefined) {
    const pricePerDay = readInt(b.pricePerDay, 1, 10_000_000);
    if (pricePerDay === undefined) return { error: "Tarif invalide." };
    patch.pricePerDay = pricePerDay;
  }

  if (b.defaultRentalType !== undefined) {
    const defaultRentalType = readDefaultRentalType(b.defaultRentalType);
    if (!defaultRentalType) return { error: "Créneau de location invalide." };
    patch.defaultRentalType = defaultRentalType;
  }

  if (b.category !== undefined) {
    const category = readString(b.category);
    if (!category) return { error: "Catégorie invalide." };
    patch.category = category;
  }

  if (b.transmission !== undefined) {
    if (!isEnumValue(b.transmission, ADMIN_TRANSMISSIONS)) {
      return { error: "Transmission invalide." };
    }
    patch.transmission = b.transmission;
  }

  if (b.fuelType !== undefined) {
    if (!isEnumValue(b.fuelType, ADMIN_FUEL_TYPES)) return { error: "Carburant invalide." };
    patch.fuelType = b.fuelType;
  }

  if (b.status !== undefined) {
    if (!isEnumValue(b.status, ADMIN_VEHICLE_STATUSES)) return { error: "Statut invalide." };
    patch.status = b.status;
  }

  if (b.description !== undefined) {
    patch.description =
      b.description === null ? null : typeof b.description === "string" ? b.description.trim() || null : undefined;
    if (patch.description === undefined) return { error: "Description invalide." };
  }

  if (b.imageUrls !== undefined) {
    const imageUrlsParsed = parseVehicleImageUrls(b.imageUrls);
    if (imageUrlsParsed && "error" in imageUrlsParsed) {
      return { error: imageUrlsParsed.error };
    }
    patch.imageUrls = imageUrlsParsed ?? [];
  }

  if (b.isFeatured !== undefined) {
    if (typeof b.isFeatured !== "boolean") return { error: "Favori invalide." };
    patch.isFeatured = b.isFeatured;
  }

  if (
    b.operatesAbidjan !== undefined ||
    b.operatesHorsAbidjan !== undefined ||
    b.abidjanTariffId !== undefined ||
    b.horsAbidjanTariffId !== undefined ||
    b.useCustomAbidjanPrice !== undefined ||
    b.useCustomHorsAbidjanPrice !== undefined ||
    b.customAbidjanPrice !== undefined ||
    b.customHorsAbidjanPrice !== undefined
  ) {
    const priceForZone =
      patch.pricePerDay ??
      readInt(b.pricePerDay, 1, 10_000_000) ??
      35_000;
    const rentalType =
      patch.defaultRentalType ?? readDefaultRentalType(b.defaultRentalType) ?? "horaire";
    try {
      const zoneFields = parseVehicleZoneFields(b, priceForZone, rentalType);
      patch.operatesAbidjan = zoneFields.operatesAbidjan;
      patch.operatesHorsAbidjan = zoneFields.operatesHorsAbidjan;
      patch.abidjanTariffId = zoneFields.abidjanTariffId;
      patch.horsAbidjanTariffId = zoneFields.horsAbidjanTariffId;
      patch.pricePerDayAbidjan = zoneFields.pricePerDayAbidjan;
      patch.pricePerDayHorsAbidjan = zoneFields.pricePerDayHorsAbidjan;
      patch.pricePerDay = zoneFields.pricePerDay;
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : "Zones de circulation invalides.",
      };
    }
  }

  if (Object.keys(patch).length === 0) {
    return { error: "Aucune modification fournie." };
  }

  return patch;
}

export async function validateAdminVehicleCategory(
  slug: string,
): Promise<{ ok: true } | { error: string }> {
  if (!(await isValidFleetCategorySlug(slug))) {
    return { error: "Catégorie introuvable ou invalide." };
  }
  return { ok: true };
}
