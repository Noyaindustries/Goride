import { NextRequest, NextResponse } from "next/server";
import path from "path";
import { requireAdmin } from "@/lib/auth";
import { serveLocalFile } from "@/lib/http/serve-local-file";
import {
  contentTypeForIdentityMedia,
  resolveIdentityMediaPath,
  type IdentityMediaKind,
} from "@/lib/identity/storage";
import { prisma } from "@/lib/prisma";

const KINDS: IdentityMediaKind[] = ["front", "back", "selfie"];

const PATH_BY_KIND = {
  front: "documentFrontPath",
  back: "documentBackPath",
  selfie: "selfiePath",
} as const;

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    await requireAdmin();
    const { id } = await context.params;
    const kind = request.nextUrl.searchParams.get("kind") as IdentityMediaKind | null;

    if (!kind || !KINDS.includes(kind)) {
      return NextResponse.json(
        { error: "Paramètre kind requis : front, back ou selfie." },
        { status: 400 },
      );
    }

    const row = await prisma.identityVerification.findUnique({
      where: { id },
      select: {
        documentFrontPath: true,
        documentBackPath: true,
        selfiePath: true,
      },
    });

    if (!row) {
      return NextResponse.json({ error: "Dossier introuvable." }, { status: 404 });
    }

    const stored = row[PATH_BY_KIND[kind]];
    if (!stored) {
      return NextResponse.json({ error: "Fichier non disponible." }, { status: 404 });
    }

    const full = resolveIdentityMediaPath(stored);
    if (!full) {
      return NextResponse.json({ error: "Chemin invalide." }, { status: 400 });
    }

    const download = request.nextUrl.searchParams.get("download") === "1";
    const filename = `${kind}-${id}${path.extname(full) || ".jpg"}`;

    return serveLocalFile({
      fullPath: full,
      contentType: contentTypeForIdentityMedia(stored),
      download,
      downloadFilename: filename,
      cacheControl: "private, max-age=300",
    });
  } catch {
    return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  }
}
