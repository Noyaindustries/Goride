import { BookingStatus, CalendarBlockSource, VehicleStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

const ACTIVE_BOOKING: BookingStatus[] = [
  BookingStatus.en_attente,
  BookingStatus.confirmee,
  BookingStatus.en_cours,
];

export async function upsertBookingCalendarBlock(params: {
  vehicleId: string;
  bookingId: string;
  startAt: Date;
  endAt: Date;
  label?: string;
}) {
  const existing = await prisma.calendarBlock.findFirst({
    where: { source: CalendarBlockSource.booking, sourceRef: params.bookingId },
  });

  if (existing) {
    return prisma.calendarBlock.update({
      where: { id: existing.id },
      data: {
        vehicleId: params.vehicleId,
        startAt: params.startAt,
        endAt: params.endAt,
        label: params.label ?? "Réservation",
      },
    });
  }

  return prisma.calendarBlock.create({
    data: {
      vehicleId: params.vehicleId,
      startAt: params.startAt,
      endAt: params.endAt,
      source: CalendarBlockSource.booking,
      sourceRef: params.bookingId,
      label: params.label ?? "Réservation",
    },
  });
}

export async function removeBookingCalendarBlock(bookingId: string) {
  await prisma.calendarBlock.deleteMany({
    where: { source: CalendarBlockSource.booking, sourceRef: bookingId },
  });
}

export async function syncVehicleCalendarBlocks(vehicleId: string) {
  const bookings = await prisma.booking.findMany({
    where: { vehicleId, status: { in: ACTIVE_BOOKING } },
    select: { id: true, startDate: true, endDate: true, status: true },
  });

  await prisma.calendarBlock.deleteMany({
    where: { vehicleId, source: CalendarBlockSource.booking },
  });

  if (bookings.length > 0) {
    await prisma.calendarBlock.createMany({
      data: bookings.map((b) => ({
        vehicleId,
        startAt: b.startDate,
        endAt: b.endDate,
        source: CalendarBlockSource.booking,
        sourceRef: b.id,
        label: `Réservation (${b.status})`,
      })),
    });
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
    select: { status: true },
  });

  await prisma.calendarBlock.deleteMany({
    where: { vehicleId, source: CalendarBlockSource.fleet_hold },
  });

  const fullBlockStatuses: VehicleStatus[] = [
    VehicleStatus.maintenance,
    VehicleStatus.hors_service,
  ];
  if (vehicle && fullBlockStatuses.includes(vehicle.status)) {
    const now = new Date();
    const horizon = new Date(now);
    horizon.setMonth(horizon.getMonth() + 12);
    await prisma.calendarBlock.create({
      data: {
        vehicleId,
        startAt: now,
        endAt: horizon,
        source: CalendarBlockSource.fleet_hold,
        label: `Indisponible (${vehicle.status})`,
      },
    });
  }

  const reminders = await prisma.maintenanceReminder.findMany({
    where: {
      vehicleId,
      completedAt: null,
      dueAtDate: { not: null },
    },
  });

  await prisma.calendarBlock.deleteMany({
    where: { vehicleId, source: CalendarBlockSource.maintenance },
  });

  for (const r of reminders) {
    if (!r.dueAtDate) continue;
    const start = new Date(r.dueAtDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    await prisma.calendarBlock.create({
      data: {
        vehicleId,
        startAt: start,
        endAt: end,
        source: CalendarBlockSource.maintenance,
        sourceRef: r.id,
        label: r.title,
      },
    });
  }
}

export async function getCalendarVersion(vehicleId?: string): Promise<string> {
  const [blockAgg, bookingAgg] = await Promise.all([
    prisma.calendarBlock.aggregate({
      where: vehicleId ? { vehicleId } : undefined,
      _max: { updatedAt: true },
      _count: true,
    }),
    prisma.booking.aggregate({
      where: vehicleId
        ? { vehicleId, status: { in: ACTIVE_BOOKING } }
        : { status: { in: ACTIVE_BOOKING } },
      _max: { updatedAt: true },
      _count: true,
    }),
  ]);

  const t1 = blockAgg._max.updatedAt?.getTime() ?? 0;
  const t2 = bookingAgg._max.updatedAt?.getTime() ?? 0;
  const count = (blockAgg._count ?? 0) + (bookingAgg._count ?? 0);
  return `${Math.max(t1, t2)}-${count}`;
}
