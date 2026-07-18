import { NextRequest, NextResponse } from "next/server";
import { CleanlinessLevel } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { buildVehicleCondition } from "@/lib/fleet/condition";
import { recordVehicleHistory } from "@/lib/fleet/history";
import { prisma } from "@/lib/prisma";

const CLEANLINESS: CleanlinessLevel[] = [
  CleanlinessLevel.excellent,
  CleanlinessLevel.bon,
  CleanlinessLevel.moyen,
  CleanlinessLevel.a_revoir,
];

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const condition = await buildVehicleCondition(id);
    if (!condition) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }
    return NextResponse.json(condition);
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as {
      fuelLevel?: number;
      mileage?: number;
      cleanliness?: CleanlinessLevel;
      cleanlinessNote?: string;
      lastServiceKm?: number;
      nextServiceKm?: number;
    };

    const existing = await prisma.vehicle.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }

    if (body.cleanliness && !CLEANLINESS.includes(body.cleanliness)) {
      return NextResponse.json({ error: "Propreté invalide" }, { status: 400 });
    }

    await prisma.vehicle.update({
      where: { id },
      data: {
        ...(typeof body.fuelLevel === "number"
          ? { fuelLevel: Math.min(100, Math.max(0, body.fuelLevel)), fuelUpdatedAt: new Date() }
          : {}),
        ...(typeof body.mileage === "number" ? { mileage: body.mileage } : {}),
        ...(body.cleanliness
          ? {
              cleanliness: body.cleanliness,
              cleanlinessNote: body.cleanlinessNote,
              cleanlinessUpdatedAt: new Date(),
            }
          : {}),
        ...(typeof body.lastServiceKm === "number"
          ? { lastServiceKm: body.lastServiceKm, lastServiceAt: new Date() }
          : {}),
        ...(typeof body.nextServiceKm === "number" ? { nextServiceKm: body.nextServiceKm } : {}),
      },
    });

    if (typeof body.mileage === "number" && body.mileage !== existing.mileage) {
      await recordVehicleHistory({
        vehicleId: id,
        type: "mileage",
        title: "Mise à jour kilométrage (admin)",
        mileage: body.mileage,
      });
    }

    const condition = await buildVehicleCondition(id);
    return NextResponse.json(condition);
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}
