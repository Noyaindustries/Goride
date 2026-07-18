import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildAdminOverview } from "@/lib/admin/overview-data";
import type { AdminPeriod } from "@/lib/admin-period";

const PERIODS = new Set<AdminPeriod>(["today", "week", "month"]);

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const raw = request.nextUrl.searchParams.get("period") ?? "week";
    const period = PERIODS.has(raw as AdminPeriod) ? (raw as AdminPeriod) : "week";
    return NextResponse.json(await buildAdminOverview(period));
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}
