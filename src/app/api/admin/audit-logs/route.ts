import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listAuditLogs } from "@/lib/security/audit";

export async function GET() {
  try {
    await requireAdmin();
    const logs = await listAuditLogs({ limit: 200 });
    return NextResponse.json(
      logs.map((l) => ({
        id: l.id,
        userId: l.userId,
        userName: l.user?.name,
        userEmail: l.user?.email ?? l.actorEmail,
        action: l.action,
        resource: l.resource,
        resourceId: l.resourceId,
        ipAddress: l.ipAddress,
        success: l.success,
        createdAt: l.createdAt.toISOString(),
        metadata: l.metadata,
      })),
    );
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}
