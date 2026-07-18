import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { fetchHostEarnings } from "@/lib/host/dashboard-data";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const data = await fetchHostEarnings(user.id);
    return NextResponse.json(data);
  } catch (e) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }
}
