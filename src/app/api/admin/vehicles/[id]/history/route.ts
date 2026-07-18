import { NextRequest, NextResponse } from "next/server";
import { VehicleHistoryType } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { listVehicleHistory, recordVehicleHistory } from "@/lib/fleet/history";
import { prisma } from "@/lib/prisma";

const MANUAL_TYPES: VehicleHistoryType[] = [
  VehicleHistoryType.maintenance,
  VehicleHistoryType.inspection,
  VehicleHistoryType.damage,
  VehicleHistoryType.fuel,
  VehicleHistoryType.note,
];

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const events = await listVehicleHistory(id, 80);
    return NextResponse.json({ events });
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as {
      type?: VehicleHistoryType;
      title?: string;
      description?: string;
      mileage?: number;
    };

    if (!body.type || !MANUAL_TYPES.includes(body.type) || !body.title?.trim()) {
      return NextResponse.json({ error: "Type ou titre invalide." }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({ where: { id } });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable" }, { status: 404 });
    }

    const event = await recordVehicleHistory({
      vehicleId: id,
      type: body.type,
      title: body.title.trim(),
      description: body.description,
      mileage: body.mileage ?? vehicle.mileage,
    });

    return NextResponse.json({ id: event.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Enregistrement impossible" }, { status: 400 });
  }
}
