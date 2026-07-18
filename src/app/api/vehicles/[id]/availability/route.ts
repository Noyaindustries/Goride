import { NextRequest, NextResponse } from "next/server";
import { VehicleStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getOverlappingVehicleIds, parseFleetDateRange } from "@/lib/fleet/availability";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const range = parseFleetDateRange(
      request.nextUrl.searchParams.get("start"),
      request.nextUrl.searchParams.get("end"),
    );

    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      select: { id: true, status: true, pricePerDay: true, currency: true },
    });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    if (!range) {
      return NextResponse.json({
        available: vehicle.status === VehicleStatus.disponible,
        reason: vehicle.status !== VehicleStatus.disponible ? "status" : null,
        checkedAt: new Date().toISOString(),
      });
    }

    const overlap = await getOverlappingVehicleIds([id], range.start, range.end);
    const available =
      vehicle.status === VehicleStatus.disponible && !overlap.has(id);

    return NextResponse.json({
      available,
      reason: !available
        ? vehicle.status !== VehicleStatus.disponible
          ? "status"
          : "booking_overlap"
        : null,
      start: range.start.toISOString(),
      end: range.end.toISOString(),
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/[id]/availability");
  }
}
