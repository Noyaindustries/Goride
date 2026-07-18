import { NextRequest, NextResponse } from "next/server";
import { AuditAction } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { fetchSupportThreadMessages } from "@/lib/admin/inbox-data";
import { isSupportThreadStatus } from "@/lib/inbox/support-threads";
import { prisma } from "@/lib/prisma";
import { prismaErrorResponse } from "@/lib/api-handler";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    await requireAdmin();
    const { id } = await params;
    const thread = await prisma.supportThread.findUnique({
      where: { id },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!thread) {
      return NextResponse.json({ error: "Conversation introuvable" }, { status: 404 });
    }
    const messages = await fetchSupportThreadMessages(id);
    return NextResponse.json({
      thread: {
        id: thread.id,
        locale: thread.locale,
        mode: thread.mode,
        status: thread.status,
        userName: thread.user?.name ?? null,
        userEmail: thread.user?.email ?? null,
        createdAt: thread.createdAt.toISOString(),
        updatedAt: thread.updatedAt.toISOString(),
      },
      messages,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    return prismaErrorResponse(error, "api/admin/inbox/support");
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as { status?: string };

    if (body.status != null && !isSupportThreadStatus(body.status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const updated = await prisma.supportThread.update({
      where: { id },
      data: body.status ? { status: body.status } : {},
    });

    await prisma.auditLog.create({
      data: {
        actorEmail: admin.email,
        action: AuditAction.admin_action,
        resource: "support_thread",
        resourceId: id,
        metadata: { status: updated.status },
        success: true,
      },
    });

    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    return prismaErrorResponse(error, "api/admin/inbox/support");
  }
}
