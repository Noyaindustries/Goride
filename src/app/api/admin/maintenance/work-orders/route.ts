import { NextRequest, NextResponse } from "next/server";
import { MaintenanceReminderType, VehicleStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TYPES = new Set<string>(Object.values(MaintenanceReminderType));

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      vehicleId?: string;
      supplierId?: string;
      title?: string;
      type?: string;
      scheduledAt?: string;
      estimatedCost?: number;
      notes?: string;
      setVehicleMaintenance?: boolean;
    };

    if (!body.vehicleId || !body.title?.trim() || !body.scheduledAt) {
      return NextResponse.json({ error: "Champs requis manquants" }, { status: 400 });
    }

    const type =
      body.type && TYPES.has(body.type)
        ? (body.type as MaintenanceReminderType)
        : MaintenanceReminderType.autre;

    const created = await prisma.maintenanceWorkOrder.create({
      data: {
        vehicleId: body.vehicleId,
        supplierId: body.supplierId || undefined,
        title: body.title.trim(),
        type,
        scheduledAt: new Date(body.scheduledAt),
        estimatedCost: body.estimatedCost,
        notes: body.notes?.trim() || undefined,
      },
    });

    if (body.setVehicleMaintenance) {
      await prisma.vehicle.update({
        where: { id: body.vehicleId },
        data: { status: VehicleStatus.maintenance },
      });
    }

    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Création impossible" }, { status: 400 });
  }
}
