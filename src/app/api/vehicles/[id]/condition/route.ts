import { NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { buildVehicleCondition } from "@/lib/fleet/condition";
import { toPublicVehicleCondition } from "@/lib/fleet/public-surface";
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

    const condition = await buildVehicleCondition(id);
    if (!condition) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }
    return NextResponse.json(toPublicVehicleCondition(condition));
  } catch (error) {
    return prismaErrorResponse(error, "api/vehicles/[id]/condition");
  }
}
