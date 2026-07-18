import { get } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse } from "@/lib/api-auth-errors";
import { requireCurrentUser } from "@/lib/auth";
import { blobAuthOptions } from "@/lib/uploads/blob-put";
import {
  isPrivateBlobStorageUrl,
  isVercelBlobStorageUrl,
} from "@/lib/uploads/blob-url";

export const runtime = "nodejs";

/** Sert les blobs privés (401 en accès direct navigateur). */
export async function GET(request: NextRequest) {
  try {
    await requireCurrentUser();

    const raw = request.nextUrl.searchParams.get("u");
    if (!raw?.trim() || !isVercelBlobStorageUrl(raw)) {
      return NextResponse.json({ error: "URL invalide" }, { status: 400 });
    }

    const url = raw.trim();
    const access = isPrivateBlobStorageUrl(url) ? "private" : "public";
    const result = await get(url, {
      access,
      ...blobAuthOptions(),
    });

    if (!result) {
      return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
    }

    if (result.statusCode === 304) {
      return new NextResponse(null, { status: 304 });
    }

    if (!result.stream) {
      return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
    }

    const headers: Record<string, string> = {
      "Content-Type": result.blob.contentType ?? "application/octet-stream",
      "Cache-Control": access === "private" ? "private, max-age=3600" : "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    };
    if (result.blob.etag) {
      headers.ETag = result.blob.etag;
    }

    return new NextResponse(result.stream, { headers });
  } catch (error) {
    const auth = authErrorResponse(error);
    if (auth) return auth;

    return NextResponse.json({ error: "Fichier introuvable" }, { status: 404 });
  }
}
