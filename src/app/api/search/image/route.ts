import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { classifySearchImage } from "@/lib/search/image-classify";
import { isSearchImagePublic } from "@/lib/security/production-config";
import { validateSearchImagePayload } from "@/lib/security/search-image-limits";

export async function POST(request: NextRequest) {
  try {
    if (!isSearchImagePublic()) {
      try {
        await requireCurrentUser();
      } catch {
        return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
      }
    }

    const body = await request.json();
    const parsed = validateSearchImagePayload(body);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const result = await classifySearchImage(parsed.image, parsed.mimeType);
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analyse impossible";
    const status = message === "Authentification requise" ? 401 : 500;
    console.error("[api/search/image]", error);
    return NextResponse.json({ error: "Analyse d'image impossible." }, { status });
  }
}
