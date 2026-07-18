import { NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { buildVehicleCondition } from "@/lib/fleet/condition";
import { toPublicVehicleTelemetry } from "@/lib/fleet/public-surface";
import { isPublicCatalogVehicle } from "@/lib/security/public-catalog-vehicle";

/** Télémétrie légère pour rafraîchissement en direct (carburant, km, propreté). */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    if (!(await isPublicCatalogVehicle(id))) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    const condition = await buildVehicleCondition(id);
    if (!condition) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }
    return NextResponse.json(toPublicVehicleTelemetry(condition));
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/[id]/telemetry");
  }
}
