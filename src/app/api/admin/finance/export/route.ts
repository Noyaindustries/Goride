import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  buildAccountingExportCsv,
  buildAdminFinance,
  buildVatExportCsv,
} from "@/lib/admin/finance-data";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const type = request.nextUrl.searchParams.get("type") ?? "accounting";
    const data = await buildAdminFinance();

    if (type === "vat") {
      const body = buildVatExportCsv(data);
      return new NextResponse(body, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="goride-tva-${Date.now()}.csv"`,
        },
      });
    }

    const body = buildAccountingExportCsv(data);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="goride-comptabilite-${Date.now()}.csv"`,
      },
    });
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}
