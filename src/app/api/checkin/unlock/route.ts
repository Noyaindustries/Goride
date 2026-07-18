import { NextRequest, NextResponse } from "next/server";
import { unlockByToken } from "@/lib/checkin/service";
import { secureJson } from "@/lib/security/api-response";
import { writeAuditLog } from "@/lib/security/audit";
import { securityContextFromRequest } from "@/lib/security/request-context";

async function handleUnlock(request: NextRequest, token: string) {
  const sec = securityContextFromRequest(request);
  const normalized = token.trim();

  if (!normalized || normalized.length < 16 || normalized.length > 128) {
    await writeAuditLog({
      action: "admin_action",
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      success: false,
      metadata: { kind: "checkin_unlock_invalid_token" },
    });
    return secureJson({ error: "Demande invalide." }, { status: 400 });
  }

  const result = await unlockByToken(normalized);
  if (!result.ok) {
    await writeAuditLog({
      action: "admin_action",
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      success: false,
      metadata: { kind: "checkin_unlock_failed" },
    });
    return secureJson({ error: "Demande invalide." }, { status: 400 });
  }

  return secureJson({
    ok: true,
    message: "Véhicule déverrouillé. Bon voyage avec GoRide !",
    bookingId: result.bookingId,
  });
}

/** Déverrouillage QR — POST uniquement (évite les tokens dans les logs GET). */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { token?: string };
    return handleUnlock(request, body.token ?? "");
  } catch {
    return secureJson({ error: "Corps de requête invalide." }, { status: 400 });
  }
}

/** @deprecated Utiliser POST ou la page /checkin/deverrouiller */
export async function GET() {
  return secureJson(
    {
      error:
        "Méthode non autorisée. Scannez le QR vers /checkin/deverrouiller ou utilisez POST.",
    },
    { status: 405 },
  );
}
