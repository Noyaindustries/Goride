import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { listHomeBannersAdmin, upsertHomeBanner } from "@/lib/admin/home-banners";

export async function GET() {
  try {
    await requireAdmin();
    const banners = await listHomeBannersAdmin();
    return NextResponse.json({ banners });
  } catch {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as {
      placement?: string;
      title?: string;
      subtitle?: string | null;
      imageUrl?: string | null;
      linkHref?: string | null;
      linkLabel?: string | null;
      isActive?: boolean;
    };

    if (!body.placement) {
      return NextResponse.json({ error: "placement requis." }, { status: 400 });
    }

    const banner = await upsertHomeBanner({
      placement: body.placement,
      title: body.title ?? "",
      subtitle: body.subtitle,
      imageUrl: body.imageUrl,
      linkHref: body.linkHref,
      linkLabel: body.linkLabel,
      isActive: Boolean(body.isActive),
    });

    return NextResponse.json({ ok: true, banner });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Enregistrement impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
