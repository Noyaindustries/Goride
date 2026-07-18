import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { resolveAgencyCoordinates } from "@/lib/admin/agency-coords";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

/** id = nom de ville ; met à jour les véhicules de cette ville. */
export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id: city } = await context.params;
    const body = (await request.json()) as {
      address?: string;
      phone?: string | null;
      latitude?: number;
      longitude?: number;
    };

    const sample = await prisma.vehicle.findFirst({ where: { city } });
    if (!sample) {
      return NextResponse.json({ error: "Ville introuvable dans la flotte." }, { status: 404 });
    }

    const coords = resolveAgencyCoordinates(
      city,
      body.latitude ?? sample.latitude ?? undefined,
      body.longitude ?? sample.longitude ?? undefined,
    );

    await prisma.vehicle.updateMany({
      where: { city },
      data: {
        ...(body.address != null ? { address: body.address.trim() } : {}),
        ...(body.phone !== undefined ? { pickupPhone: body.phone?.trim() || null } : {}),
        latitude: coords.latitude,
        longitude: coords.longitude,
      },
    });

    const vehicles = await prisma.vehicle.findMany({
      where: { city },
      select: { address: true, pickupPhone: true, latitude: true, longitude: true },
    });

    const first = vehicles[0];
    return NextResponse.json({
      id: city,
      name: `GoRide — ${city}`,
      city,
      address: first?.address ?? "",
      phone: first?.pickupPhone ?? null,
      isActive: true,
      latitude: first?.latitude ?? coords.latitude,
      longitude: first?.longitude ?? coords.longitude,
      vehicleCount: vehicles.length,
      activeBookings: 0,
    });
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}
