import { NextResponse } from "next/server";
import { VehicleListingStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const rows = await prisma.vehicle.findMany({
      where: { listingStatus: VehicleListingStatus.publie },
      select: { city: true },
      distinct: ["city"],
      orderBy: { city: "asc" },
    });

    return NextResponse.json(rows.map((r) => r.city));
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/cities");
  }
}
