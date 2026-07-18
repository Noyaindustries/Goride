import { TRAVEL_ZONE_OPTIONS, type TravelZone } from "@/lib/booking-options";
import { HOURS_PER_DAY } from "@/lib/format";
import { vehicleSupportsTravelZone } from "@/lib/fleet/service-zones";
import {
  resolveVehicleHourlyRateForTravelZone,
  type VehicleZonePricingFields,
} from "@/lib/fleet/vehicle-zone-pricing";

export type TravelZoneOffer = {
  value: TravelZone;
  label: string;
  available: boolean;
  hourlyRate: number | null;
  dailyPrice: number | null;
  tariffLabel: string;
};

export async function listTravelZoneOffers(
  vehicle: VehicleZonePricingFields,
): Promise<TravelZoneOffer[]> {
  return Promise.all(
    TRAVEL_ZONE_OPTIONS.map(async (option) => {
      if (!vehicleSupportsTravelZone(vehicle, option.value)) {
        return {
          value: option.value,
          label: option.label,
          available: false,
          hourlyRate: null,
          dailyPrice: null,
          tariffLabel: "Non disponible pour ce véhicule",
        };
      }

      try {
        const resolved = await resolveVehicleHourlyRateForTravelZone(vehicle, option.value);
        return {
          value: option.value,
          label: option.label,
          available: true,
          hourlyRate: resolved.hourlyRate,
          dailyPrice: Math.round(resolved.hourlyRate * HOURS_PER_DAY),
          tariffLabel: resolved.label,
        };
      } catch (error) {
        return {
          value: option.value,
          label: option.label,
          available: false,
          hourlyRate: null,
          dailyPrice: null,
          tariffLabel: error instanceof Error ? error.message : "Indisponible",
        };
      }
    }),
  );
}
