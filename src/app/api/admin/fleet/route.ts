import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listAdminFleetConditions } from "@/lib/fleet/admin-fleet-conditions";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";
import { prisma } from "@/lib/prisma";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";

function fleetListImageUrl(
  brand: string,
  model: string,
  category: string,
  imageUrl: string | null,
): string {
  return resolveVehicleImageUrl(brand, model, category, imageUrl);
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();

    if (request.nextUrl.searchParams.get("view") === "conditions") {
      return withAppCors(request, NextResponse.json(await listAdminFleetConditions()));
    }
    const vehicles = await prisma.vehicle.findMany({
      orderBy: [{ brand: "asc" }, { model: "asc" }],
    });

    return withAppCors(
      request,
      NextResponse.json(
        vehicles.map((v) => ({
          id: v.id,
          agencyId: v.city,
          label: `${v.brand} ${v.model}`,
          brand: v.brand,
          model: v.model,
          imageUrl: fleetListImageUrl(v.brand, v.model, v.category, v.imageUrl),
          category: v.category,
          status: v.status,
          agencyCity: v.city,
          agencyName: "GoRide",
          pricePerDay: v.pricePerDay,
          defaultRentalType: v.defaultRentalType,
          currency: v.currency,
          mileage: v.mileage,
          fuelLevel: v.fuelLevel,
          licensePlate: v.licensePlate,
          ownerId: v.ownerId,
          listingStatus: v.listingStatus,
          listingNote: v.listingNote,
        })),
      ),
    );
  } catch {
    return withAppCors(request, NextResponse.json(null, { status: 403 }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
