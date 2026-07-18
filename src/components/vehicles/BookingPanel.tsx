"use client";

import { BookingWizard } from "@/components/bookings/BookingWizard";
import type { BookingVehicleSnapshot } from "@/lib/booking/vehicle-snapshot";
import type { RentalType, VehiclePickupLocation } from "@/lib/booking-options";

type BookingPanelProps = {
  vehicleId: string;
  initialStartDate?: string;
  initialEndDate?: string;
  initialPickupCity?: string;
  initialRentalType?: RentalType;
  initialVehicle?: BookingVehicleSnapshot | null;
  initialPickupLocations?: VehiclePickupLocation[];
  disabled?: boolean;
};

export function BookingPanel({
  vehicleId,
  initialStartDate,
  initialEndDate,
  initialPickupCity,
  initialRentalType,
  initialVehicle,
  initialPickupLocations,
  disabled = false,
}: BookingPanelProps) {
  return (
    <BookingWizard
      vehicleId={vehicleId}
      initialStartDate={initialStartDate}
      initialEndDate={initialEndDate}
      initialPickupCity={initialPickupCity}
      initialRentalType={initialRentalType}
      initialVehicle={initialVehicle}
      initialPickupLocations={initialPickupLocations}
      disabled={disabled}
      layout="card"
    />
  );
}
