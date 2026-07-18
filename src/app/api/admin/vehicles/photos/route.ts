import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse, isAccessDeniedError } from "@/lib/api-auth-errors";
import { requireAdmin } from "@/lib/auth";
import { MAX_VEHICLE_PHOTO_BYTES, saveAdminVehiclePhoto } from "@/lib/fleet/vehicle-photo-storage";
import { checkRateLimit } from "@/lib/rate-limit";
import { isPhotoStorageConfigError } from "@/lib/uploads/photo-storage-errors";
import { getAdminPhotoStorageStatus } from "@/lib/uploads/photo-storage-status";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireAdmin();
    return NextResponse.json(getAdminPhotoStorageStatus());
  } catch (error) {
    const auth = authErrorResponse(error);
    if (auth) return auth;
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}

const MAX_FILES = 8;
const RATE_MAX = 40;
const RATE_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();

    const rate = checkRateLimit(`admin-vehicle-photos:${admin.id}`, RATE_MAX, RATE_WINDOW_MS);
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
    const files = formData.getAll("photos").filter((v): v is File => v instanceof File);

    if (files.length === 0) {
      return NextResponse.json({ error: "Aucune photo fournie." }, { status: 400 });
    }
    if (files.length > MAX_FILES) {
      return NextResponse.json({ error: `Maximum ${MAX_FILES} photos par envoi.` }, { status: 400 });
    }

    const urls: string[] = [];
    for (const file of files) {
      if (file.size > MAX_VEHICLE_PHOTO_BYTES) {
        return NextResponse.json({ error: "Chaque photo doit faire moins de 6 Mo." }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      urls.push(await saveAdminVehiclePhoto(buffer, file.type || undefined));
    }

    return NextResponse.json({ urls });
  } catch (error) {
    const auth = authErrorResponse(error);
    if (auth) return auth;

    if (isPhotoStorageConfigError(error)) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    const message = error instanceof Error ? error.message : "Téléversement impossible.";
    const status = isAccessDeniedError(error) ? 403 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
