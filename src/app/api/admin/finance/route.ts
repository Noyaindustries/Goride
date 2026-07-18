import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildAdminFinance } from "@/lib/admin/finance-data";
import { recordVatPeriodValidation } from "@/lib/admin/finance-vat";

export async function GET() {
  try {
    await requireAdmin();
    const data = await buildAdminFinance();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = (await request.json()) as { action?: string };
    if (body.action !== "validate_vat_period") {
      return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
    }
    const period = await recordVatPeriodValidation(admin.email, admin.id);
    const data = await buildAdminFinance();
    return NextResponse.json({ ok: true, period, finance: data });
  } catch {
    return NextResponse.json({ error: "Validation impossible" }, { status: 400 });
  }
}
