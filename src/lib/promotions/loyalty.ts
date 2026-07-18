import { LoyaltyLedgerReason } from "@prisma/client";
import { LOYALTY_CONFIG } from "@/lib/promotions/config";
import { prisma } from "@/lib/prisma";

export function pointsValueInXof(points: number): number {
  return points * LOYALTY_CONFIG.xofPerPoint;
}

export function xofToEarnedPoints(amountXof: number): number {
  if (amountXof <= 0) return 0;
  return (
    Math.floor(amountXof / LOYALTY_CONFIG.spendBlockXof) * LOYALTY_CONFIG.pointsPerSpendBlock
  );
}

export function maxRedeemablePoints(userBalance: number, totalXof: number): number {
  const capByTotal = Math.floor(
    (totalXof * LOYALTY_CONFIG.maxRedeemPercentOfTotal) / LOYALTY_CONFIG.xofPerPoint,
  );
  return Math.max(0, Math.min(userBalance, capByTotal));
}

export async function creditLoyaltyPoints(params: {
  userId: string;
  points: number;
  reason: LoyaltyLedgerReason;
  bookingId?: string;
  note?: string;
}) {
  if (params.points <= 0) return;

  const user = await prisma.user.update({
    where: { id: params.userId },
    data: { loyaltyPoints: { increment: params.points } },
  });
  await prisma.loyaltyLedger.create({
    data: {
      userId: params.userId,
      delta: params.points,
      balanceAfter: user.loyaltyPoints,
      reason: params.reason,
      bookingId: params.bookingId,
      note: params.note,
    },
  });
}

export async function debitLoyaltyPoints(params: {
  userId: string;
  points: number;
  reason: LoyaltyLedgerReason;
  bookingId?: string;
  note?: string;
}) {
  if (params.points <= 0) return;

  await prisma.$transaction(async (tx) => {
    const current = await tx.user.findUnique({
      where: { id: params.userId },
      select: { loyaltyPoints: true },
    });
    if (!current || current.loyaltyPoints < params.points) {
      throw new Error("Solde de points insuffisant.");
    }
    const user = await tx.user.update({
      where: { id: params.userId },
      data: { loyaltyPoints: { decrement: params.points } },
    });
    await tx.loyaltyLedger.create({
      data: {
        userId: params.userId,
        delta: -params.points,
        balanceAfter: user.loyaltyPoints,
        reason: params.reason,
        bookingId: params.bookingId,
        note: params.note,
      },
    });
  });
}
