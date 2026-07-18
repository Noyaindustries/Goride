import { NextRequest, NextResponse } from "next/server";
import { getPublicBranding } from "@/lib/public/branding";
import { faviconMimeFromUrl } from "@/lib/public/favicon";

export const dynamic = "force-dynamic";

async function fetchIcon(url: string): Promise<Response | null> {
  try {
    const res = await fetch(url, { cache: "no-store" });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

/** Sert l’icône d’onglet (admin ou goride-icon.svg) — remplace le favicon.ico Vercel/Next par défaut. */
export async function GET(request: NextRequest) {
  const fallbackUrl = new URL("/goride-icon.svg", request.nextUrl.origin).toString();
  let iconUrl = fallbackUrl;

  try {
    const branding = await getPublicBranding();
    if (branding.faviconUrl?.trim()) {
      iconUrl = branding.faviconUrl.trim();
    }
  } catch {
    /* goride-icon.svg */
  }

  let upstream = await fetchIcon(iconUrl);
  if (!upstream && iconUrl !== fallbackUrl) {
    upstream = await fetchIcon(fallbackUrl);
  }
  if (!upstream) {
    return NextResponse.json({ error: "Favicon introuvable" }, { status: 404 });
  }

  const buffer = await upstream.arrayBuffer();
  const mime = upstream.headers.get("content-type") ?? faviconMimeFromUrl(iconUrl);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": mime,
      "Cache-Control": "public, max-age=3600, must-revalidate",
    },
  });
}
