import { NextRequest, NextResponse } from "next/server";
import { VehicleStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import {
  getOverlappingVehicleIds,
  isVehicleFleetAvailable,
  parseFleetDateRange,
} from "@/lib/fleet/availability";
import { serializeVehicleDetail, serializeVehicleListItem } from "@/lib/fleet/serialize";
import { maskLicensePlate } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const dateRange = parseFleetDateRange(
      request.nextUrl.searchParams.get("start"),
      request.nextUrl.searchParams.get("end"),
    );

    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
    });

    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    let availableForDates = vehicle.status === VehicleStatus.disponible;
    if (dateRange) {
      const overlap = await getOverlappingVehicleIds([id], dateRange.start, dateRange.end);
      availableForDates = isVehicleFleetAvailable(vehicle, overlap.has(id));
    }

    const similarRaw = await prisma.vehicle.findMany({
      where: {
        id: { not: id },
        status: VehicleStatus.disponible,
        OR: [{ category: vehicle.category }, { city: vehicle.city }],
      },
      orderBy: { pricePerDay: "asc" },
      take: 3,
    });

    const detail = serializeVehicleDetail(vehicle);

    return NextResponse.json({
      ...detail,
      licensePlateMasked: maskLicensePlate(vehicle.licensePlate),
      availableForDates,
      dateRange: dateRange
        ? { start: dateRange.start.toISOString(), end: dateRange.end.toISOString() }
        : null,
      similar: similarRaw.map((v) => serializeVehicleListItem(v)),
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/[id]");
  }
}
