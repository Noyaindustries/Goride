import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { listHostBookings } from "@/lib/host/dashboard-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const bookings = await listHostBookings(user.id);
    return NextResponse.json({ bookings });
  } catch (e) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }
}
