import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildAdminMaintenance } from "@/lib/admin/maintenance-data";

export async function GET() {
  try {
    await requireAdmin();
    const data = await buildAdminMaintenance();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}
