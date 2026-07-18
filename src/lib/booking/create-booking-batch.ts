import type { User } from "@prisma/client";
import { VehicleStatus } from "@prisma/client";
import { newObjectIdString } from "@/lib/db/object-id";
import { createSingleBooking, type CreatedBookingResult } from "@/lib/booking/create-booking";
import type { CreateBookingParams } from "@/lib/booking/reservation-rules";
import { prisma } from "@/lib/prisma";

const MAX_VEHICLES_PER_BATCH = 8;

export type BatchBookingVehicleResult = CreatedBookingResult & {
  vehicleId: string;
  vehicleLabel: string;
};

export type CreateBookingBatchResult = {
  bookingGroupId: string;
  bookings: BatchBookingVehicleResult[];
  totalPrice: number;
  currency: string;
};

export async function createBookingBatch(
  user: User,
  vehicleIds: string[],
  shared: Omit<CreateBookingParams, "vehicleId" | "userId" | "bookingGroupId" | "skipPromotions">,
): Promise<CreateBookingBatchResult> {
  const uniqueIds = [...new Set(vehicleIds.map((id) => id.trim()).filter(Boolean))];
  if (uniqueIds.length < 2) {
    throw new Error("Sélectionnez au moins 2 véhicules pour une réservation groupée.");
  }
  if (uniqueIds.length > MAX_VEHICLES_PER_BATCH) {
    throw new Error(`Maximum ${MAX_VEHICLES_PER_BATCH} véhicules par réservation.`);
  }

  const vehicles = await prisma.vehicle.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      brand: true,
      model: true,
      status: true,
      currency: true,
    },
  });

  if (vehicles.length !== uniqueIds.length) {
    throw new Error("Un ou plusieurs véhicules sont introuvables.");
  }

  const unavailable = vehicles.filter((v) => v.status !== VehicleStatus.disponible);
  if (unavailable.length > 0) {
    const labels = unavailable.map((v) => `${v.brand} ${v.model}`).join(", ");
    throw new Error(`Véhicule(s) indisponible(s) : ${labels}.`);
  }

  const bookingGroupId = newObjectIdString();
  const bookings: BatchBookingVehicleResult[] = [];
  let totalPrice = 0;
  let currency = vehicles[0]?.currency ?? "XOF";

  for (let i = 0; i < uniqueIds.length; i += 1) {
    const vehicleId = uniqueIds[i];
    const vehicle = vehicles.find((v) => v.id === vehicleId)!;
    const result = await createSingleBooking(user, {
      ...shared,
      userId: user.id,
      vehicleId,
      bookingGroupId,
      skipPromotions: i > 0,
    });
    bookings.push({
      ...result,
      vehicleId,
      vehicleLabel: `${vehicle.brand} ${vehicle.model}`,
    });
    totalPrice += result.totalPrice;
    currency = vehicle.currency;
  }

  return { bookingGroupId, bookings, totalPrice, currency };
}
