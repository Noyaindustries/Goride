import { NextRequest, NextResponse } from "next/server";
import { VehicleStatus } from "@prisma/client";
import { publicCatalogVehicleWhere } from "@/lib/fleet/listing-status";
import { prismaErrorResponse } from "@/lib/api-handler";
import {
  getOverlappingVehicleIds,
  isVehicleFleetAvailable,
  parseFleetDateRange,
} from "@/lib/fleet/availability";
import { serializeVehicleListItem } from "@/lib/fleet/serialize";
import { publicCorsPreflight, withPublicCors } from "@/lib/http/public-cors";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const category = searchParams.get("category")?.trim() || null;
    const city =
      searchParams.get("city")?.trim() ||
      searchParams.get("agencyId")?.trim() ||
      undefined;
    const maxPrice = searchParams.get("maxPrice");
    const dateRange = parseFleetDateRange(
      searchParams.get("start"),
      searchParams.get("end"),
    );
    const onlyAvailable = searchParams.get("onlyAvailable") === "1";

    const vehicles = await prisma.vehicle.findMany({
      where: publicCatalogVehicleWhere(
        {
          ...(category ? { category } : {}),
          ...(maxPrice ? { pricePerDay: { lte: Number(maxPrice) } } : {}),
          ...(city ? { city } : {}),
        },
        { requireDisponible: onlyAvailable || !dateRange },
      ),
      orderBy: { pricePerDay: "asc" },
    });

    let overlap = new Set<string>();
    if (dateRange) {
      overlap = await getOverlappingVehicleIds(
        vehicles.map((v) => v.id),
        dateRange.start,
        dateRange.end,
      );
    }

    const payload = vehicles
      .map((v) => {
        const availableForDates = dateRange
          ? isVehicleFleetAvailable(v, overlap.has(v.id))
          : v.status === VehicleStatus.disponible;
        return serializeVehicleListItem(v, { availableForDates });
      })
      .filter((v) => (onlyAvailable && dateRange ? v.availableForDates : true));

    return withPublicCors(
      NextResponse.json({
        vehicles: payload,
        meta: {
          total: payload.length,
          filters: { category, city, maxPrice },
          dateRange: dateRange
            ? { start: dateRange.start.toISOString(), end: dateRange.end.toISOString() }
            : null,
          refreshedAt: new Date().toISOString(),
        },
      }),
    );
  } catch (error) {
    return withPublicCors(prismaErrorResponse(error, "api/vehicles"));
  }
}

export function OPTIONS() {
  return publicCorsPreflight();
}
