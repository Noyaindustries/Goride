import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { listSecurityAlerts } from "@/lib/security/alerts";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const alerts = await listSecurityAlerts(user.id, 30);
    return NextResponse.json(
      alerts.map((a) => ({
        id: a.id,
        type: a.type,
        severity: a.severity,
        title: a.title,
        message: a.message,
        acknowledged: a.acknowledged,
        createdAt: a.createdAt.toISOString(),
      })),
    );
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
