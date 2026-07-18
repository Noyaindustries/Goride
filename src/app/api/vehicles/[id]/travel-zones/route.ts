import { NextRequest, NextResponse } from "next/server";
import { VehicleStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import { listTravelZoneOffers } from "@/lib/fleet/travel-zone-offers";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const vehicle = await prisma.vehicle.findUnique({ where: { id } });

    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    const offers = await listTravelZoneOffers(vehicle);

    return NextResponse.json({
      vehicleId: vehicle.id,
      currency: vehicle.currency,
      rentalType: vehicle.defaultRentalType ?? "journaliere",
      published: vehicle.status === VehicleStatus.disponible,
      zones: offers,
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/[id]/travel-zones");
  }
}
