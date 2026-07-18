import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const body = (await request.json()) as { quantity?: number; minQuantity?: number };

    if (body.quantity == null && body.minQuantity == null) {
      return NextResponse.json({ error: "Aucune modification" }, { status: 400 });
    }

    const updated = await prisma.partsInventoryItem.update({
      where: { id },
      data: {
        ...(body.quantity != null ? { quantity: Math.max(0, Math.round(body.quantity)) } : {}),
        ...(body.minQuantity != null
          ? { minQuantity: Math.max(0, Math.round(body.minQuantity)) }
          : {}),
      },
    });

    return NextResponse.json({
      id: updated.id,
      quantity: updated.quantity,
      minQuantity: updated.minQuantity,
    });
  } catch {
    return NextResponse.json({ error: "Mise à jour impossible" }, { status: 400 });
  }
}
