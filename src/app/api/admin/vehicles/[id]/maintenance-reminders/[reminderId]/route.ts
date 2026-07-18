import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reminderId: string }> },
) {
  try {
    await requireAdmin();
    const { id: vehicleId, reminderId } = await params;
    const body = (await request.json()) as { completed?: boolean };

    const reminder = await prisma.maintenanceReminder.findFirst({
      where: { id: reminderId, vehicleId },
    });
    if (!reminder) {
      return NextResponse.json({ error: "Introuvable" }, { status: 404 });
    }

    await prisma.maintenanceReminder.update({
      where: { id: reminderId },
      data: {
        completedAt: body.completed ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}
