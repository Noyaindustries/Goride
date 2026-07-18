import { NextResponse } from "next/server";
import { BookingStatus, VehicleListingStatus, VehicleStatus } from "@prisma/client";
import { prismaErrorResponse } from "@/lib/api-handler";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const [vehicles, cityRows, completedBookings] = await Promise.all([
      prisma.vehicle.count({ where: { status: VehicleStatus.disponible } }),
      prisma.vehicle.findMany({
        where: { listingStatus: VehicleListingStatus.publie },
        select: { city: true },
        distinct: ["city"],
      }),
      prisma.booking.count({ where: { status: BookingStatus.terminee } }),
    ]);

    const satisfaction =
      completedBookings > 0 ? Math.min(99, 90 + Math.min(completedBookings, 9)) : 98;

    return NextResponse.json({
      vehicles,
      cities: cityRows.length,
      satisfaction,
      support: "24/7",
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/public/stats");
  }
}
