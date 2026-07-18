import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildAdminDashboard } from "@/lib/admin/dashboard-data";
import type { AdminPeriod } from "@/lib/admin-period";

function parsePeriod(value: string | null): AdminPeriod {
  if (value === "today" || value === "month") return value;
  return "week";
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const period = parsePeriod(request.nextUrl.searchParams.get("period"));
    const data = await buildAdminDashboard(period);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}
