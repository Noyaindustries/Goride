import { NextRequest, NextResponse } from "next/server";
import { AuditAction, DataRequestStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { prismaErrorResponse } from "@/lib/api-handler";

type RouteParams = { params: Promise<{ id: string }> };

function isDataRequestStatus(v: string): v is DataRequestStatus {
  return v === "pending" || v === "processing" || v === "completed" || v === "rejected";
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as { status?: string };

    if (body.status != null && !isDataRequestStatus(body.status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const updated = await prisma.dataSubjectRequest.update({
      where: { id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.status === "completed" || body.status === "rejected"
          ? { completedAt: new Date() }
          : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorEmail: admin.email,
        action: AuditAction.admin_action,
        resource: "data_subject_request",
        resourceId: id,
        metadata: { status: updated.status },
        success: true,
      },
    });

    return NextResponse.json({
      ok: true,
      status: updated.status,
      completedAt: updated.completedAt?.toISOString() ?? null,
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    return prismaErrorResponse(error, "api/admin/inbox/gdpr");
  }
}
