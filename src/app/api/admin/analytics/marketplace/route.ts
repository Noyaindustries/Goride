import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getMarketplaceAnalyticsDashboard } from "@/lib/analytics/marketplace";
import { parseAdminPeriod } from "@/lib/admin/period-query";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const period = parseAdminPeriod(request.nextUrl.searchParams.get("period"));
    const data = await getMarketplaceAnalyticsDashboard(period);
    return withAppCors(request, NextResponse.json(data));
  } catch {
    return withAppCors(request, NextResponse.json(null, { status: 403 }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
