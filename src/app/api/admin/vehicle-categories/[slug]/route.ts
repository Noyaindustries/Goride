import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { deleteFleetCategory, updateFleetCategory } from "@/lib/fleet/categories";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const body = (await request.json()) as { label?: string; sortOrder?: number };
    const result = await updateFleetCategory(decodeURIComponent(slug), {
      label: typeof body.label === "string" ? body.label : undefined,
      sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : undefined,
    });
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ category: result.category });
  } catch {
    return NextResponse.json({ error: "Modification impossible." }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    await requireAdmin();
    const { slug } = await params;
    const result = await deleteFleetCategory(decodeURIComponent(slug));
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Suppression impossible." }, { status: 400 });
  }
}
