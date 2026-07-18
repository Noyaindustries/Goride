import type { Booking, Prisma, VehicleHistoryType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function recordVehicleHistory(input: {
  vehicleId: string;
  type: VehicleHistoryType;
  title: string;
  description?: string;
  mileage?: number;
  bookingId?: string;
  metadata?: Record<string, unknown>;
}) {
  return prisma.vehicleHistory.create({
    data: {
      vehicleId: input.vehicleId,
      type: input.type,
      title: input.title,
      description: input.description,
      mileage: input.mileage,
      bookingId: input.bookingId,
      metadata: (input.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });
}

export async function ensureVehicleHistoryFromBookings(vehicleId: string) {
  const count = await prisma.vehicleHistory.count({ where: { vehicleId } });
  if (count > 0) return;

  const vehicle = await prisma.vehicle.findUnique({ where: { id: vehicleId } });
  if (!vehicle) return;

  await recordVehicleHistory({
    vehicleId,
    type: "note",
    title: "Mise en service flotte",
    description: `${vehicle.brand} ${vehicle.model} ajouté à l'inventaire — ${vehicle.city}.`,
    mileage: vehicle.mileage,
  });

  const bookings = await prisma.booking.findMany({
    where: { vehicleId },
    orderBy: { startDate: "asc" },
    take: 50,
  });

  for (const b of bookings) {
    await appendBookingHistoryEvents(b, vehicle.mileage);
  }
}

async function appendBookingHistoryEvents(
  booking: Pick<Booking, "id" | "vehicleId" | "status" | "startDate" | "endDate" | "totalPrice" | "currency">,
  mileage: number,
) {
  const base = {
    vehicleId: booking.vehicleId,
    bookingId: booking.id,
    mileage,
    metadata: { totalPrice: booking.totalPrice, currency: booking.currency },
  };

  await recordVehicleHistory({
    ...base,
    type: "booking_created",
    title: "Réservation créée",
    description: `Du ${booking.startDate.toLocaleDateString("fr-FR")} au ${booking.endDate.toLocaleDateString("fr-FR")}.`,
  });

  if (booking.status === "en_cours" || booking.status === "terminee") {
    await recordVehicleHistory({
      ...base,
      type: "booking_started",
      title: "Location démarrée",
      description: "Prise en charge du véhicule.",
    });
  }

  if (booking.status === "terminee") {
    await recordVehicleHistory({
      ...base,
      type: "booking_completed",
      title: "Location terminée",
      description: "Restitution et clôture de la réservation.",
    });
  }

  if (booking.status === "annulee") {
    await recordVehicleHistory({
      ...base,
      type: "booking_cancelled",
      title: "Réservation annulée",
    });
  }
}

export async function listVehicleHistory(vehicleId: string, limit = 30) {
  await ensureVehicleHistoryFromBookings(vehicleId);
  return prisma.vehicleHistory.findMany({
    where: { vehicleId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
