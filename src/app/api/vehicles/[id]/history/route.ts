import { NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { listVehicleHistory } from "@/lib/fleet/history";
import { isPublicCatalogVehicle } from "@/lib/security/public-catalog-vehicle";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!(await isPublicCatalogVehicle(id))) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    const events = await listVehicleHistory(id, 20);
    return NextResponse.json({
      vehicleId: id,
      events: events.map((e) => ({
        id: e.id,
        type: e.type,
        title: e.title,
        description: e.description ? e.description.slice(0, 300) : null,
        mileage: e.mileage,
        createdAt: e.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/[id]/history");
  }
}
