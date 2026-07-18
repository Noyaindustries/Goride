import { NextResponse } from "next/server";
import { requireAuthUserId } from "@/lib/auth";
import { hashSessionToken } from "@/lib/auth/session-manager";
import { getSessionToken } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const userId = await requireAuthUserId();
    const currentHash = (await getSessionToken()) ? hashSessionToken((await getSessionToken())!) : null;
    const sessions = await prisma.userSession.findMany({
      where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { lastActiveAt: "desc" },
    });
    return NextResponse.json(
      sessions.map((s) => ({
        id: s.id,
        deviceLabel: s.deviceLabel,
        userAgent: s.userAgent,
        ipAddress: s.ipAddress,
        lastActiveAt: s.lastActiveAt.toISOString(),
        createdAt: s.createdAt.toISOString(),
        isCurrent: currentHash === s.tokenHash,
      })),
    );
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }
}
