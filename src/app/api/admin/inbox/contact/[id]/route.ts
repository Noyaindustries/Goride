import { NextRequest, NextResponse } from "next/server";
import { AuditAction } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { isContactLeadStatus } from "@/lib/inbox/contact-leads";
import { prisma } from "@/lib/prisma";
import { prismaErrorResponse } from "@/lib/api-handler";

type RouteParams = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as { status?: string; adminNotes?: string };

    if (body.status != null && !isContactLeadStatus(body.status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const closed =
      body.status === "closed" || body.status === "in_progress" ? body.status : undefined;

    const updated = await prisma.contactLead.update({
      where: { id },
      data: {
        ...(body.status ? { status: body.status } : {}),
        ...(body.adminNotes !== undefined ? { adminNotes: body.adminNotes.trim() || null } : {}),
        ...(closed
          ? { handledAt: new Date(), handledByEmail: admin.email }
          : body.status === "new"
            ? { handledAt: null, handledByEmail: null }
            : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorEmail: admin.email,
        action: AuditAction.admin_action,
        resource: "contact_lead",
        resourceId: id,
        metadata: { status: updated.status },
        success: true,
      },
    });

    return NextResponse.json({
      ok: true,
      lead: {
        id: updated.id,
        status: updated.status,
        adminNotes: updated.adminNotes,
        handledAt: updated.handledAt?.toISOString() ?? null,
        handledByEmail: updated.handledByEmail,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes("Accès")) {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }
    return prismaErrorResponse(error, "api/admin/inbox/contact");
  }
}
