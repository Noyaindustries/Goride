import { NextRequest, NextResponse } from "next/server";
import { MaintenanceWorkOrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STATUSES = new Set<string>(Object.values(MaintenanceWorkOrderStatus));

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: string;
      scheduledAt?: string;
      estimatedCost?: number;
      notes?: string;
    };

    if (body.status && !STATUSES.has(body.status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const updated = await prisma.maintenanceWorkOrder.update({
      where: { id },
      data: {
        ...(body.status
          ? { status: body.status as MaintenanceWorkOrderStatus }
          : {}),
        ...(body.scheduledAt ? { scheduledAt: new Date(body.scheduledAt) } : {}),
        ...(body.estimatedCost != null ? { estimatedCost: body.estimatedCost } : {}),
        ...(body.notes !== undefined ? { notes: body.notes.trim() || null } : {}),
        ...(body.status === "completed" ? { completedAt: new Date() } : {}),
      },
    });

    return NextResponse.json({ id: updated.id, status: updated.status });
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}
