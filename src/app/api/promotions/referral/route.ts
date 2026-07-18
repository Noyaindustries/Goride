import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { REFERRAL_CONFIG } from "@/lib/promotions/config";
import { ensureUserReferralCode } from "@/lib/promotions/referral";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const code = await ensureUserReferralCode(user.id, user.name);
    const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
    const link = `${siteUrl}/sign-up?ref=${encodeURIComponent(code)}`;

    const referrals = await prisma.referral.findMany({
      where: { referrerId: user.id },
      include: { referred: { select: { name: true, createdAt: true } } },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      code,
      link,
      referrerBonus: REFERRAL_CONFIG.referrerBonusPoints,
      welcomeBonus: REFERRAL_CONFIG.referredWelcomePoints,
      referrals: referrals.map((r) => ({
        id: r.id,
        name: r.referred.name,
        completed: Boolean(r.completedAt),
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}
