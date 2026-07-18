import { NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { LOYALTY_CONFIG } from "@/lib/promotions/config";
import { maxRedeemablePoints, pointsValueInXof } from "@/lib/promotions/loyalty";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const ledger = await prisma.loyaltyLedger.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json({
      balance: user.loyaltyPoints,
      xofPerPoint: LOYALTY_CONFIG.xofPerPoint,
      pointsValueXof: pointsValueInXof(user.loyaltyPoints),
      earnRate: `${LOYALTY_CONFIG.pointsPerSpendBlock} pts / ${LOYALTY_CONFIG.spendBlockXof.toLocaleString("fr-FR")} FCFA`,
      ledger: ledger.map((e) => ({
        id: e.id,
        delta: e.delta,
        balanceAfter: e.balanceAfter,
        reason: e.reason,
        note: e.note,
        createdAt: e.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireCurrentUser();
    const { bookingTotal } = (await request.json()) as { bookingTotal?: number };
    const total = bookingTotal ?? 0;
    const maxPoints = maxRedeemablePoints(user.loyaltyPoints, total);

    return NextResponse.json({
      balance: user.loyaltyPoints,
      maxRedeemable: maxPoints,
      maxDiscountXof: pointsValueInXof(maxPoints),
    });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}
