import { NextRequest, NextResponse } from "next/server";
import { MaintenanceReminderType } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const TYPES: MaintenanceReminderType[] = [
  MaintenanceReminderType.revision,
  MaintenanceReminderType.constructeur,
  MaintenanceReminderType.pneus,
  MaintenanceReminderType.freins,
  MaintenanceReminderType.batterie,
  MaintenanceReminderType.autre,
];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id: vehicleId } = await params;
    const body = (await request.json()) as {
      type?: MaintenanceReminderType;
      title?: string;
      description?: string;
      manufacturerCode?: string;
      dueAtKm?: number;
      dueAtDate?: string;
    };

    if (!body.title?.trim() || !body.type || !TYPES.includes(body.type)) {
      return NextResponse.json({ error: "Champs invalides" }, { status: 400 });
    }

    const reminder = await prisma.maintenanceReminder.create({
      data: {
        vehicleId,
        type: body.type,
        title: body.title.trim(),
        description: body.description,
        manufacturerCode: body.manufacturerCode,
        dueAtKm: body.dueAtKm,
        dueAtDate: body.dueAtDate ? new Date(body.dueAtDate) : undefined,
      },
    });

    return NextResponse.json({ id: reminder.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Création impossible" }, { status: 400 });
  }
}
