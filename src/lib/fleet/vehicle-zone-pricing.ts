import type { TravelZone } from "@/lib/booking-options";
import type { RentalType } from "@/lib/booking-options";
import { getZoneTariffById } from "@/lib/fleet/zone-tariffs";
import {
  serviceZoneLabel,
  travelZoneToServiceZone,
  type ServiceZone,
} from "@/lib/fleet/service-zones";

export type VehicleZonePricingFields = {
  pricePerDay: number;
  operatesAbidjan: boolean;
  operatesHorsAbidjan: boolean;
  abidjanTariffId: string | null;
  horsAbidjanTariffId: string | null;
  pricePerDayAbidjan: number | null;
  pricePerDayHorsAbidjan: number | null;
};

export type ResolvedVehicleZonePrice = {
  serviceZone: ServiceZone;
  hourlyRate: number;
  label: string;
};

export async function resolveVehicleHourlyRateForTravelZone(
  vehicle: VehicleZonePricingFields,
  travelZone: TravelZone,
): Promise<ResolvedVehicleZonePrice> {
  const serviceZone = travelZoneToServiceZone(travelZone);

  if (serviceZone === "abidjan" && !vehicle.operatesAbidjan) {
    throw new Error("Ce véhicule n'est pas proposé à Abidjan.");
  }
  if (serviceZone === "hors_abidjan" && !vehicle.operatesHorsAbidjan) {
    throw new Error("Ce véhicule n'est pas proposé hors Abidjan.");
  }

  const resolved = await resolveVehicleHourlyRateForServiceZone(vehicle, serviceZone);
  return {
    serviceZone,
    hourlyRate: resolved.hourlyRate,
    label: `${serviceZoneLabel(serviceZone)} — ${resolved.label}`,
  };
}

export async function resolveVehicleHourlyRateForServiceZone(
  vehicle: VehicleZonePricingFields,
  zone: ServiceZone,
): Promise<{ hourlyRate: number; label: string }> {
  if (zone === "hors_abidjan") {
    if (vehicle.pricePerDayHorsAbidjan != null) {
      return { hourlyRate: vehicle.pricePerDayHorsAbidjan, label: "Tarif personnalisé" };
    }
    if (vehicle.horsAbidjanTariffId) {
      const tariff = await getZoneTariffById(vehicle.horsAbidjanTariffId);
      if (tariff) {
        return { hourlyRate: tariff.pricePerDay, label: tariff.label };
      }
    }
    if (!vehicle.operatesHorsAbidjan) {
      throw new Error("Hors Abidjan non disponible pour ce véhicule.");
    }
  }

  if (zone === "abidjan") {
    if (vehicle.pricePerDayAbidjan != null) {
      return { hourlyRate: vehicle.pricePerDayAbidjan, label: "Tarif personnalisé" };
    }
    if (vehicle.abidjanTariffId) {
      const tariff = await getZoneTariffById(vehicle.abidjanTariffId);
      if (tariff) {
        return { hourlyRate: tariff.pricePerDay, label: tariff.label };
      }
    }
  }

  return { hourlyRate: vehicle.pricePerDay, label: "Tarif catalogue" };
}

/** Tarif horaire catalogue par défaut (Abidjan ou tarif principal). */
export async function resolveVehicleCatalogHourlyRate(
  vehicle: VehicleZonePricingFields,
): Promise<number> {
  const abidjan = await resolveVehicleHourlyRateForServiceZone(vehicle, "abidjan");
  return abidjan.hourlyRate;
}

export function serializeVehicleZoneFields(vehicle: VehicleZonePricingFields & {
  defaultRentalType?: string;
}) {
  return {
    operatesAbidjan: vehicle.operatesAbidjan,
    operatesHorsAbidjan: vehicle.operatesHorsAbidjan,
    abidjanTariffId: vehicle.abidjanTariffId,
    horsAbidjanTariffId: vehicle.horsAbidjanTariffId,
    pricePerDayAbidjan: vehicle.pricePerDayAbidjan,
    pricePerDayHorsAbidjan: vehicle.pricePerDayHorsAbidjan,
  };
}

export type VehicleZoneFormInput = {
  operatesAbidjan: boolean;
  operatesHorsAbidjan: boolean;
  abidjanTariffId: string | null;
  horsAbidjanTariffId: string | null;
  useCustomAbidjanPrice: boolean;
  useCustomHorsAbidjanPrice: boolean;
  customAbidjanPrice: number | null;
  customHorsAbidjanPrice: number | null;
  defaultRentalType: RentalType;
  fallbackPricePerDay: number;
};

export function buildVehicleZonePersistData(
  input: VehicleZoneFormInput,
): Pick<
  VehicleZonePricingFields,
  | "operatesAbidjan"
  | "operatesHorsAbidjan"
  | "abidjanTariffId"
  | "horsAbidjanTariffId"
  | "pricePerDayAbidjan"
  | "pricePerDayHorsAbidjan"
  | "pricePerDay"
> {
  if (!input.operatesAbidjan && !input.operatesHorsAbidjan) {
    throw new Error("Sélectionnez au moins une zone de circulation.");
  }
  if (
    input.operatesAbidjan &&
    !input.useCustomAbidjanPrice &&
    !input.abidjanTariffId
  ) {
    throw new Error("Choisissez une grille tarifaire Abidjan ou un tarif personnalisé.");
  }
  if (
    input.operatesHorsAbidjan &&
    !input.useCustomHorsAbidjanPrice &&
    !input.horsAbidjanTariffId
  ) {
    throw new Error("Choisissez une grille tarifaire hors Abidjan ou un tarif personnalisé.");
  }
  if (input.useCustomAbidjanPrice && (input.customAbidjanPrice == null || input.customAbidjanPrice < 1000)) {
    throw new Error("Tarif Abidjan personnalisé invalide.");
  }
  if (
    input.useCustomHorsAbidjanPrice &&
    (input.customHorsAbidjanPrice == null || input.customHorsAbidjanPrice < 1000)
  ) {
    throw new Error("Tarif hors Abidjan personnalisé invalide.");
  }

  const pricePerDayAbidjan = input.operatesAbidjan
    ? input.useCustomAbidjanPrice
      ? input.customAbidjanPrice
      : null
    : null;

  const pricePerDayHorsAbidjan = input.operatesHorsAbidjan
    ? input.useCustomHorsAbidjanPrice
      ? input.customHorsAbidjanPrice
      : null
    : null;

  const abidjanTariffId =
    input.operatesAbidjan && !input.useCustomAbidjanPrice && input.abidjanTariffId
      ? input.abidjanTariffId
      : null;

  const horsAbidjanTariffId =
    input.operatesHorsAbidjan && !input.useCustomHorsAbidjanPrice && input.horsAbidjanTariffId
      ? input.horsAbidjanTariffId
      : null;

  return {
    operatesAbidjan: input.operatesAbidjan,
    operatesHorsAbidjan: input.operatesHorsAbidjan,
    abidjanTariffId,
    horsAbidjanTariffId,
    pricePerDayAbidjan,
    pricePerDayHorsAbidjan,
    pricePerDay: pricePerDayAbidjan ?? input.fallbackPricePerDay,
  };
}
