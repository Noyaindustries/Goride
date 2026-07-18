import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { fetchHostDashboard } from "@/lib/host/dashboard-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const data = await fetchHostDashboard(user.id);
    return NextResponse.json(data);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Erreur";
    return NextResponse.json({ error: message }, { status: message.includes("Authentification") ? 401 : 500 });
  }
}
