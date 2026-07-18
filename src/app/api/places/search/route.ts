import { NextRequest, NextResponse } from "next/server";
import { searchPlaces } from "@/lib/places";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) {
    return NextResponse.json([]);
  }
  if (q.length > 120) {
    return NextResponse.json({ error: "Requête trop longue." }, { status: 400 });
  }

  try {
    const results = await searchPlaces(q);
    return NextResponse.json(results);
  } catch {
    return NextResponse.json([], { status: 200 });
  }
}
