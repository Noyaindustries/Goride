import { VehicleStatus } from "@prisma/client";
import { hasBookingOverlap } from "@/lib/bookings";
import { computeFullBookingQuote } from "@/lib/pricing/full-quote";
import { resolveVehicleHourlyRateForTravelZone } from "@/lib/fleet/vehicle-zone-pricing";
import { vehicleSupportsTravelZone } from "@/lib/fleet/service-zones";
import type { RentalType } from "@/lib/booking-options";
import type { AdditionalServiceSelection } from "@/lib/additional-services/types";
import type { InsuranceSelection } from "@/lib/insurance/types";
import type { RoadsideAssistanceSelection } from "@/lib/roadside-assistance/types";
import type { VehicleOptionSelection } from "@/lib/vehicle-options/types";
import { prisma } from "@/lib/prisma";

export type BatchAvailabilityInput = {
  vehicleIds: string[];
  start: Date;
  end: Date;
  rentalType: RentalType;
  durationDays: number;
  durationHours: number;
  youngDriver?: boolean;
  driverAge?: number;
  travelZone?: import("@/lib/booking-options").TravelZone;
  pickupLocation?: { label: string; address: string; city: string } | null;
  userId?: string;
  promoCode?: string;
  pointsToRedeem?: number;
  vehicleOptions?: VehicleOptionSelection[];
  additionalServices?: AdditionalServiceSelection[];
  insurance?: InsuranceSelection;
  roadsideAssistance?: RoadsideAssistanceSelection;
};

export type BatchAvailabilityVehicle = {
  vehicleId: string;
  label: string;
  available: boolean;
  estimatedPrice: number;
  currency: string;
};

export type BatchAvailabilityResult = {
  available: boolean;
  vehicles: BatchAvailabilityVehicle[];
  totalEstimatedPrice: number;
  currency: string;
};

export async function checkBatchAvailability(
  input: BatchAvailabilityInput,
): Promise<BatchAvailabilityResult> {
  const uniqueIds = [...new Set(input.vehicleIds.map((id) => id.trim()).filter(Boolean))];
  const vehicles = await prisma.vehicle.findMany({
    where: { id: { in: uniqueIds } },
  });

  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const results: BatchAvailabilityVehicle[] = [];
  let totalEstimatedPrice = 0;
  let currency = "XOF";

  for (const vehicleId of uniqueIds) {
    const vehicle = vehicleMap.get(vehicleId);
    if (!vehicle || vehicle.status !== VehicleStatus.disponible) {
      results.push({
        vehicleId,
        label: vehicle ? `${vehicle.brand} ${vehicle.model}` : vehicleId,
        available: false,
        estimatedPrice: 0,
        currency: vehicle?.currency ?? "XOF",
      });
      continue;
    }

    const overlap = await hasBookingOverlap(vehicleId, input.start, input.end);
    if (overlap) {
      results.push({
        vehicleId,
        label: `${vehicle.brand} ${vehicle.model}`,
        available: false,
        estimatedPrice: 0,
        currency: vehicle.currency,
      });
      continue;
    }

    if (input.travelZone && !vehicleSupportsTravelZone(vehicle, input.travelZone)) {
      results.push({
        vehicleId,
        label: `${vehicle.brand} ${vehicle.model}`,
        available: false,
        estimatedPrice: 0,
        currency: vehicle.currency,
      });
      continue;
    }

    const hourlyRate = input.travelZone
      ? (await resolveVehicleHourlyRateForTravelZone(vehicle, input.travelZone)).hourlyRate
      : vehicle.pricePerDay;

    const quote = await computeFullBookingQuote(
      {
        vehicleId: vehicle.id,
        category: vehicle.category,
        basePricePerDay: hourlyRate,
        currency: vehicle.currency,
        agencyCity: vehicle.city,
        rentalType: input.rentalType,
        durationDays: input.durationDays,
        durationHours: input.durationHours,
        start: input.start,
        end: input.end,
        travelZone: input.travelZone,
        pickupLocation: input.pickupLocation ?? null,
        youngDriver: input.youngDriver,
        driverAge: input.driverAge,
        vehicleOptions: input.vehicleOptions,
        additionalServices: input.additionalServices,
        insurance: input.insurance,
        roadsideAssistance: input.roadsideAssistance,
      },
      {
        userId: input.userId,
        promoCode: input.promoCode,
        pointsToRedeem: input.pointsToRedeem,
      },
    );

    results.push({
      vehicleId,
      label: `${vehicle.brand} ${vehicle.model}`,
      available: true,
      estimatedPrice: quote.finalTotal,
      currency: vehicle.currency,
    });
    totalEstimatedPrice += quote.finalTotal;
    currency = vehicle.currency;
  }

  return {
    available: results.every((r) => r.available),
    vehicles: results,
    totalEstimatedPrice,
    currency,
  };
}
