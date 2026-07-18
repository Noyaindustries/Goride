import type { VehicleListItem } from "@/components/vehicles/VehicleCard";
import type { AgencyPickupRecord, RentalType } from "@/lib/booking-options";
import { normalizeVehicleRentalType } from "@/lib/fleet/vehicle-pricing";

/** Données véhicule préchargées côté serveur pour le parcours réservation. */
export type BookingVehicleSnapshot = {
  id: string;
  brand: string;
  model: string;
  category: string;
  imageUrl: string | null;
  pricePerDay: number;
  defaultRentalType: RentalType;
  currency: string;
  operatesAbidjan?: boolean;
  operatesHorsAbidjan?: boolean;
  agency?: AgencyPickupRecord | null;
};

export function bookingSnapshotFromListItem(vehicle: VehicleListItem): BookingVehicleSnapshot {
  return {
    id: vehicle.id,
    brand: vehicle.brand,
    model: vehicle.model,
    category: vehicle.category,
    imageUrl: vehicle.imageUrl ?? null,
    pricePerDay: vehicle.pricePerDay,
    defaultRentalType: normalizeVehicleRentalType(vehicle.defaultRentalType),
    currency: vehicle.currency,
    operatesAbidjan: vehicle.operatesAbidjan ?? true,
    operatesHorsAbidjan: vehicle.operatesHorsAbidjan ?? false,
    agency: vehicle.agencyCity
      ? {
          id: vehicle.id,
          name: `GoRide — ${vehicle.agencyCity}`,
          city: vehicle.agencyCity,
          address: "",
          latitude: 0,
          longitude: 0,
          phone: null,
        }
      : null,
  };
}
