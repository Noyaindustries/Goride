import { NextResponse } from "next/server";
import { prismaErrorResponse } from "@/lib/api-handler";
import { getCachedPublicBranding } from "@/lib/cache/public-data";

/** Branding (logo, favicon) : pas de cache CDN — doit se mettre à jour tout de suite après l’admin. */
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json(await getCachedPublicBranding(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/public/branding");
  }
}
