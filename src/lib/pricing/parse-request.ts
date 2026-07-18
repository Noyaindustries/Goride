import type { RentalType, TravelZone } from "@/lib/booking-options";
import type { BookingQuoteInput } from "@/lib/pricing/types";
import { parseAdditionalServicesFromQuery } from "@/lib/additional-services/parse";
import { parseInsuranceFromQuery } from "@/lib/insurance/parse";
import { parseRoadsideAssistanceFromQuery } from "@/lib/roadside-assistance/parse";
import { parseVehicleOptionsFromQuery } from "@/lib/vehicle-options/parse";
import type { AdditionalServiceSelection } from "@/lib/additional-services/types";
import type { InsuranceSelection } from "@/lib/insurance/types";
import type { RoadsideAssistanceSelection } from "@/lib/roadside-assistance/types";
import type { VehicleOptionSelection } from "@/lib/vehicle-options/types";
import { resolveVehicleHourlyRateForTravelZone } from "@/lib/fleet/vehicle-zone-pricing";
import type { VehicleZonePricingFields } from "@/lib/fleet/vehicle-zone-pricing";

export function parseQuoteQuery(searchParams: URLSearchParams): {
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  youngDriver: boolean;
  driverAge?: number;
  pickupLabel?: string;
  pickupAddress?: string;
  pickupCity?: string;
  travelZone?: TravelZone;
  promoCode?: string;
  pointsToRedeem?: number;
  vehicleOptions: VehicleOptionSelection[];
  additionalServices: AdditionalServiceSelection[];
  insurance: InsuranceSelection;
  roadsideAssistance: RoadsideAssistanceSelection;
} {
  const rentalType = (searchParams.get("rentalType") as RentalType) ?? "journaliere";
  const durationDays = Number(searchParams.get("durationDays") ?? "1");
  const durationHours = Number(searchParams.get("durationHours") ?? "1");
  const youngDriver = searchParams.get("youngDriver") === "1";
  const driverAgeRaw = searchParams.get("driverAge");
  const driverAge =
    driverAgeRaw && Number.isFinite(Number(driverAgeRaw)) ? Number(driverAgeRaw) : undefined;
  const travelZone = searchParams.get("travelZone") as TravelZone | null;

  return {
    rentalType,
    durationDays: Number.isFinite(durationDays) ? durationDays : 1,
    durationHours: Number.isFinite(durationHours) ? durationHours : 1,
    youngDriver,
    driverAge,
    pickupLabel: searchParams.get("pickupLabel") ?? undefined,
    pickupAddress: searchParams.get("pickupAddress") ?? undefined,
    pickupCity: searchParams.get("pickupCity") ?? undefined,
    travelZone: travelZone ?? undefined,
    promoCode: searchParams.get("promoCode") ?? undefined,
    pointsToRedeem: Number(searchParams.get("pointsToRedeem") ?? "0") || undefined,
    vehicleOptions: parseVehicleOptionsFromQuery(searchParams),
    additionalServices: parseAdditionalServicesFromQuery(searchParams),
    insurance: parseInsuranceFromQuery(searchParams),
    roadsideAssistance: parseRoadsideAssistanceFromQuery(searchParams),
  };
}

export async function buildQuoteInput(
  vehicle: VehicleZonePricingFields & {
    id: string;
    category: string;
    currency: string;
    city: string;
  },
  start: Date,
  end: Date,
  options: ReturnType<typeof parseQuoteQuery>,
): Promise<BookingQuoteInput> {
  const pickup =
    options.pickupLabel || options.pickupAddress || options.pickupCity
      ? {
          label: options.pickupLabel ?? "",
          address: options.pickupAddress ?? "",
          city: options.pickupCity ?? "",
        }
      : null;

  const basePricePerDay = options.travelZone
    ? (await resolveVehicleHourlyRateForTravelZone(vehicle, options.travelZone)).hourlyRate
    : vehicle.pricePerDay;

  return {
    vehicleId: vehicle.id,
    category: vehicle.category,
    basePricePerDay,
    currency: vehicle.currency,
    agencyCity: vehicle.city,
    rentalType: options.rentalType,
    durationDays: options.durationDays,
    durationHours: options.durationHours,
    start,
    end,
    travelZone: options.travelZone,
    pickupLocation: pickup,
    youngDriver: options.youngDriver,
    driverAge: options.driverAge,
    vehicleOptions: options.vehicleOptions,
    additionalServices: options.additionalServices,
    insurance: options.insurance,
    roadsideAssistance: options.roadsideAssistance,
  };
}
