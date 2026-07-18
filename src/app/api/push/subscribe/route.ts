import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { isPushConfigured, savePushSubscription } from "@/lib/security/web-push";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(request: NextRequest) {
  try {
    if (!isPushConfigured()) {
      return NextResponse.json(
        { error: "Notifications push non configurées sur le serveur." },
        { status: 503 },
      );
    }

    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      endpoint?: string;
      keys?: { p256dh?: string; auth?: string };
    };

    if (!body.endpoint || !body.keys?.p256dh || !body.keys?.auth) {
      return NextResponse.json({ error: "Subscription invalide." }, { status: 400 });
    }

    await savePushSubscription(
      user.id,
      { endpoint: body.endpoint, keys: { p256dh: body.keys.p256dh, auth: body.keys.auth } },
      request.headers.get("user-agent") ?? undefined,
    );

    await writeAuditLog({
      userId: user.id,
      action: "consent_updated",
      resource: "push_subscription",
      metadata: { enabled: true },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as { endpoint?: string };
    if (!body.endpoint) {
      return NextResponse.json({ error: "endpoint requis." }, { status: 400 });
    }
    const { removePushSubscription } = await import("@/lib/security/web-push");
    await removePushSubscription(body.endpoint, user.id);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
