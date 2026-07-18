import { NextResponse } from "next/server";
import { VehicleListingStatus, VehicleStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import { prisma } from "@/lib/prisma";

/** Points de retrait par ville (compat. filtre catalogue). */
export async function GET() {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { listingStatus: VehicleListingStatus.publie },
      select: { city: true, category: true, status: true },
    });

    const byCity = new Map<
      string,
      { availableVehicles: number; categories: Set<string> }
    >();

    for (const v of vehicles) {
      const entry = byCity.get(v.city) ?? {
        availableVehicles: 0,
        categories: new Set<string>(),
      };
      if (v.status === VehicleStatus.disponible) {
        entry.availableVehicles += 1;
      }
      entry.categories.add(v.category);
      byCity.set(v.city, entry);
    }

    return NextResponse.json(
      [...byCity.entries()]
        .sort(([a], [b]) => a.localeCompare(b, "fr"))
        .map(([city, stats]) => ({
          id: city,
          name: `GoRide — ${city}`,
          city,
          address: "",
          latitude: 0,
          longitude: 0,
          phone: null,
          availableVehicles: stats.availableVehicles,
          categories: [...stats.categories],
        })),
    );
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/agencies");
  }
}
