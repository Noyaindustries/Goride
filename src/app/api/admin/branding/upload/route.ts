import { NextRequest, NextResponse } from "next/server";
import {
  MAX_BRANDING_FAVICON_BYTES,
  MAX_BRANDING_LOGO_BYTES,
  saveBrandingFavicon,
  saveBrandingLogo,
} from "@/lib/admin/branding-asset-storage";
import { authErrorResponse } from "@/lib/api-auth-errors";
import { requireAdmin } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { isPhotoStorageConfigError } from "@/lib/uploads/photo-storage-errors";

const RATE_MAX = 20;
const RATE_WINDOW_MS = 15 * 60 * 1000;

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    const { getAdminPhotoStorageStatus } = await import("@/lib/uploads/photo-storage-status");
    return NextResponse.json(getAdminPhotoStorageStatus());
  } catch (error) {
    const auth = authErrorResponse(error);
    if (auth) return auth;
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();

    const rate = checkRateLimit(`admin-branding-upload:${admin.id}`, RATE_MAX, RATE_WINDOW_MS);
    if (!rate.ok) {
      return NextResponse.json(
        { error: "Trop de téléversements. Réessayez dans quelques minutes." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSec) },
        },
      );
    }

    const formData = await request.formData();
    const kind = formData.get("kind");
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json({ error: "Fichier manquant ou vide." }, { status: 400 });
    }

    const kindValue = typeof kind === "string" ? kind.trim().toLowerCase() : "";

    if (kindValue === "favicon") {
      if (file.size > MAX_BRANDING_FAVICON_BYTES) {
        return NextResponse.json({ error: "Favicon trop volumineux (max 512 Ko)." }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const url = await saveBrandingFavicon(buffer, file.type || undefined);
      return NextResponse.json({ url, kind: "favicon" });
    }

    if (kindValue === "logo") {
      if (file.size > MAX_BRANDING_LOGO_BYTES) {
        return NextResponse.json({ error: "Logo trop volumineux (max 2 Mo)." }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      const url = await saveBrandingLogo(buffer, file.type || undefined);
      return NextResponse.json({ url, kind: "logo" });
    }

    return NextResponse.json({ error: "Type d'envoi invalide (favicon ou logo)." }, { status: 400 });
  } catch (error) {
    const auth = authErrorResponse(error);
    if (auth) return auth;

    if (isPhotoStorageConfigError(error)) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message = error instanceof Error ? error.message : "Téléversement impossible.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
