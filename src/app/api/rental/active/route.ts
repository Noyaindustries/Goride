import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { buildActiveRentalSession } from "@/lib/rental/session";

export async function GET(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const bookingId = request.nextUrl.searchParams.get("bookingId") ?? undefined;
    const session = await buildActiveRentalSession(user.id, bookingId);
    if (!session) {
      return NextResponse.json({ active: false });
    }
    return NextResponse.json({ active: true, session });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}
