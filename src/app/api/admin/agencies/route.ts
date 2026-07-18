import { NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type CityHubRow = {
  id: string;
  name: string;
  city: string;
  address: string;
  phone: string | null;
  isActive: boolean;
  latitude: number;
  longitude: number;
  vehicleCount: number;
  activeBookings: number;
};

async function listCityHubs(): Promise<CityHubRow[]> {
  const vehicles = await prisma.vehicle.findMany({
    select: {
      city: true,
      address: true,
      pickupPhone: true,
      latitude: true,
      longitude: true,
    },
  });

  const activeBookings = await prisma.booking.findMany({
    where: { status: { in: [BookingStatus.en_cours, BookingStatus.confirmee] } },
    select: { id: true, pickupCity: true, vehicle: { select: { city: true } } },
  });

  const hubs = new Map<
    string,
    {
      address: string;
      phone: string | null;
      latitude: number;
      longitude: number;
      vehicleCount: number;
      activeBookings: number;
    }
  >();

  for (const v of vehicles) {
    const entry = hubs.get(v.city) ?? {
      address: v.address,
      phone: v.pickupPhone,
      latitude: v.latitude ?? 0,
      longitude: v.longitude ?? 0,
      vehicleCount: 0,
      activeBookings: 0,
    };
    entry.vehicleCount += 1;
    if (!entry.address && v.address) entry.address = v.address;
    if (!entry.phone && v.pickupPhone) entry.phone = v.pickupPhone;
    if (!entry.latitude && v.latitude != null) entry.latitude = v.latitude;
    if (!entry.longitude && v.longitude != null) entry.longitude = v.longitude;
    hubs.set(v.city, entry);
  }

  for (const b of activeBookings) {
    const city = b.pickupCity ?? b.vehicle.city;
    const entry = hubs.get(city);
    if (entry) entry.activeBookings += 1;
  }

  return [...hubs.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "fr"))
    .map(([city, stats]) => ({
      id: city,
      name: `GoRide — ${city}`,
      city,
      address: stats.address,
      phone: stats.phone,
      isActive: true,
      latitude: stats.latitude,
      longitude: stats.longitude,
      vehicleCount: stats.vehicleCount,
      activeBookings: stats.activeBookings,
    }));
}

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(await listCityHubs());
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}

export async function POST() {
  try {
    await requireAdmin();
    return NextResponse.json(
      {
        error:
          "Les agences ne sont plus gérées séparément. Renseignez ville, adresse et téléphone sur chaque véhicule.",
      },
      { status: 400 },
    );
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}
