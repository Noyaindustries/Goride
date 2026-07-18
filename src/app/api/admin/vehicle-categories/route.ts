import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import {
  createFleetCategory,
  listFleetCategories,
} from "@/lib/fleet/categories";

export async function GET() {
  try {
    await requireAdmin();
    const categories = await listFleetCategories();
    return NextResponse.json({ categories });
  } catch {
    return NextResponse.json(null, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as { label?: string };
    const label = typeof body.label === "string" ? body.label : "";
    const result = await createFleetCategory(label);
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ category: result.category }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Création impossible." }, { status: 400 });
  }
}
