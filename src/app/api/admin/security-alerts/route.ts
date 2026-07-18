import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();
    const alerts = await prisma.securityAlert.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: { user: { select: { name: true, email: true } } },
    });
    return NextResponse.json(
      alerts.map((a) => ({
        id: a.id,
        userId: a.userId,
        userName: a.user?.name,
        userEmail: a.user?.email,
        type: a.type,
        severity: a.severity,
        title: a.title,
        message: a.message,
        acknowledged: a.acknowledged,
        createdAt: a.createdAt.toISOString(),
      })),
    );
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as { id?: string; acknowledged?: boolean };
    if (!body.id) {
      return NextResponse.json({ error: "id requis" }, { status: 400 });
    }
    await prisma.securityAlert.update({
      where: { id: body.id },
      data: { acknowledged: body.acknowledged ?? true },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}
