import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { requestAccountDeletion } from "@/lib/security/privacy";

export async function POST() {
  try {
    const user = await requireCurrentUser();
    const req = await requestAccountDeletion(user.id);
    return NextResponse.json({
      id: req.id,
      status: req.status,
      message:
        "Demande enregistrée. Suppression sous 30 jours (RGPD Art. 17 / CCPA Right to Delete), sauf obligations légales.",
    });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
