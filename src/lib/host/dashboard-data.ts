import { BookingStatus, VehicleListingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { HOST_COMMISSION_RATE } from "@/lib/host/vehicle-listing";
import type { HostBookingRow, HostDashboardPayload, HostVehicleRow } from "@/lib/host/types";
import { getVehicleImageUrl } from "@/lib/vehicle-images";

function hostEarnings(totalPrice: number): number {
  return Math.round(totalPrice * HOST_COMMISSION_RATE);
}

function mapVehicle(
  v: {
    id: string;
    brand: string;
    model: string;
    year: number;
    category: string;
    licensePlate: string;
    pricePerDay: number;
    status: HostVehicleRow["status"];
    listingStatus: VehicleListingStatus;
    listingNote: string | null;
    imageUrl: string | null;
    submittedAt: Date | null;
    publishedAt: Date | null;
    city: string;
    _count: { bookings: number };
  },
): HostVehicleRow {
  return {
    id: v.id,
    brand: v.brand,
    model: v.model,
    year: v.year,
    category: v.category,
    licensePlate: v.licensePlate,
    pricePerDay: v.pricePerDay,
    status: v.status,
    listingStatus: v.listingStatus,
    listingNote: v.listingNote,
    agencyName: "GoRide",
    agencyCity: v.city,
    imageUrl: v.imageUrl ?? getVehicleImageUrl(v.brand, v.model, v.category as never),
    bookingsCount: v._count.bookings,
    submittedAt: v.submittedAt?.toISOString() ?? null,
    publishedAt: v.publishedAt?.toISOString() ?? null,
  };
}

function mapBooking(
  b: {
    id: string;
    startDate: Date;
    endDate: Date;
    status: string;
    totalPrice: number;
    currency: string;
    user: { name: string };
    vehicle: { brand: string; model: string };
  },
): HostBookingRow {
  return {
    id: b.id,
    vehicleLabel: `${b.vehicle.brand} ${b.vehicle.model}`,
    clientName: b.user.name,
    startDate: b.startDate.toISOString(),
    endDate: b.endDate.toISOString(),
    status: b.status,
    totalPrice: b.totalPrice,
    currency: b.currency,
    hostEarnings: hostEarnings(b.totalPrice),
  };
}

const vehicleInclude = {
  _count: { select: { bookings: true } },
} as const;

export async function fetchHostDashboard(ownerId: string): Promise<HostDashboardPayload> {
  const vehicles = await prisma.vehicle.findMany({
    where: { ownerId },
    include: vehicleInclude,
    orderBy: { updatedAt: "desc" },
  });

  const vehicleIds = vehicles.map((v) => v.id);
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [activeBookings, monthBookings, recentBookings] = await Promise.all([
    vehicleIds.length
      ? prisma.booking.count({
          where: {
            vehicleId: { in: vehicleIds },
            status: { in: [BookingStatus.confirmee, BookingStatus.en_cours] },
          },
        })
      : 0,
    vehicleIds.length
      ? prisma.booking.findMany({
          where: {
            vehicleId: { in: vehicleIds },
            status: BookingStatus.terminee,
            endDate: { gte: startOfMonth },
          },
          select: { totalPrice: true },
        })
      : [],
    vehicleIds.length
      ? prisma.booking.findMany({
          where: { vehicleId: { in: vehicleIds } },
          include: {
            user: { select: { name: true } },
            vehicle: { select: { brand: true, model: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 6,
        })
      : [],
  ]);

  const monthEarnings = monthBookings.reduce((s, b) => s + hostEarnings(b.totalPrice), 0);

  return {
    stats: {
      totalVehicles: vehicles.length,
      onlineVehicles: vehicles.filter((v) => v.listingStatus === VehicleListingStatus.publie).length,
      pendingReview: vehicles.filter((v) => v.listingStatus === VehicleListingStatus.en_attente).length,
      activeBookings,
      monthEarnings,
    },
    recentBookings: recentBookings.map(mapBooking),
    vehicles: vehicles.map(mapVehicle),
  };
}

export async function listHostVehicles(ownerId: string): Promise<HostVehicleRow[]> {
  const vehicles = await prisma.vehicle.findMany({
    where: { ownerId },
    include: vehicleInclude,
    orderBy: { updatedAt: "desc" },
  });
  return vehicles.map(mapVehicle);
}

export async function listHostBookings(ownerId: string): Promise<HostBookingRow[]> {
  const bookings = await prisma.booking.findMany({
    where: { vehicle: { ownerId } },
    include: {
      user: { select: { name: true } },
      vehicle: { select: { brand: true, model: true } },
    },
    orderBy: { startDate: "desc" },
    take: 100,
  });
  return bookings.map(mapBooking);
}

export async function fetchHostEarnings(ownerId: string) {
  const bookings = await prisma.booking.findMany({
    where: { vehicle: { ownerId }, status: BookingStatus.terminee },
    orderBy: { endDate: "desc" },
    take: 200,
    select: { totalPrice: true, endDate: true, id: true },
  });

  const total = bookings.reduce((s, b) => s + hostEarnings(b.totalPrice), 0);
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const month = bookings
    .filter((b) => b.endDate >= startOfMonth)
    .reduce((s, b) => s + hostEarnings(b.totalPrice), 0);

  const byMonth = new Map<string, number>();
  for (const b of bookings) {
    const key = `${b.endDate.getFullYear()}-${String(b.endDate.getMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, (byMonth.get(key) ?? 0) + hostEarnings(b.totalPrice));
  }

  return {
    totalEarnings: total,
    monthEarnings: month,
    completedBookings: bookings.length,
    byMonth: [...byMonth.entries()]
      .sort((a, b) => b[0].localeCompare(a[0]))
      .slice(0, 6)
      .map(([month, amount]) => ({ month, amount })),
  };
}
