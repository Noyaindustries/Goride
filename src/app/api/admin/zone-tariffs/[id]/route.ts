import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteZoneTariff, updateZoneTariff } from "@/lib/fleet/zone-tariffs";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as {
      label?: string;
      pricePerDay?: number;
      defaultRentalType?: string;
      category?: string | null;
      sortOrder?: number;
    };
    const result = await updateZoneTariff(id, body);
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ tariff: result.tariff });
  } catch {
    return NextResponse.json({ error: "Modification impossible." }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const result = await deleteZoneTariff(id);
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Suppression impossible." }, { status: 400 });
  }
}
