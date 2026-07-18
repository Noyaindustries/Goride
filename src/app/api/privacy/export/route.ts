import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { exportUserData } from "@/lib/security/privacy";

export async function POST() {
  try {
    const user = await requireCurrentUser();
    const data = await exportUserData(user.id);
    if (!data) {
      return NextResponse.json({ error: "Données introuvables." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
