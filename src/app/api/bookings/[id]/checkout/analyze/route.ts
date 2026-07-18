import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { runDamageAnalysis } from "@/lib/checkout/service";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const result = await runDamageAnalysis(id, user.id);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analyse impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
