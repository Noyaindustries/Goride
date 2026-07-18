import { isPromotionsEnabled } from "@/lib/promotions/config";
import { validatePromoCode } from "@/lib/promotions/campaigns";
import {
  maxRedeemablePoints,
  pointsValueInXof,
} from "@/lib/promotions/loyalty";
import type { PromotionQuoteResult } from "@/lib/promotions/types";
import { prisma } from "@/lib/prisma";

export type ApplyPromotionsInput = {
  userId?: string;
  subtotal: number;
  promoCode?: string | null;
  pointsToRedeem?: number;
};

export async function computePromotionDiscounts(
  input: ApplyPromotionsInput,
): Promise<PromotionQuoteResult> {
  const lines: PromotionQuoteResult["lines"] = [];
  let remaining = input.subtotal;
  let totalDiscount = 0;
  let pointsRedeemed = 0;
  let pointsDiscount = 0;
  let promoCodeApplied: string | null = null;
  const corporateDiscountPercent = 0;
  let cashbackEstimated = 0;

  if (!isPromotionsEnabled() || input.subtotal <= 0) {
    return {
      lines,
      totalDiscount: 0,
      pointsRedeemed: 0,
      pointsDiscount: 0,
      cashbackEstimated: 0,
      promoCodeApplied: null,
      corporateDiscountPercent: 0,
    };
  }

  if (input.userId) {
    const membership = await prisma.organizationMember.findFirst({
      where: { userId: input.userId },
      include: { organization: true },
    });
    if (membership?.organization.cashbackPercent) {
      if (membership.organization.cashbackPercent > 0) {
        cashbackEstimated = Math.round(
          (input.subtotal - totalDiscount) * (membership.organization.cashbackPercent / 100),
        );
        lines.push({
          code: "cashback",
          label: `Cashback estimé (+${membership.organization.cashbackPercent} %)`,
          amount: cashbackEstimated,
          kind: "cashback_info",
        });
      }
    }
  }

  if (input.promoCode?.trim()) {
    const orgMember = input.userId
      ? await prisma.organizationMember.findFirst({ where: { userId: input.userId } })
      : null;
    const promo = await validatePromoCode({
      code: input.promoCode,
      userId: input.userId,
      bookingTotal: remaining,
      organizationId: orgMember?.organizationId,
    });
    lines.push({
      code: promo.code,
      label: promo.label,
      amount: promo.discountAmount,
      kind: "promo",
    });
    remaining -= promo.discountAmount;
    totalDiscount += promo.discountAmount;
    promoCodeApplied = promo.code;
  }

  if (input.userId && input.pointsToRedeem && input.pointsToRedeem > 0) {
    const user = await prisma.user.findUnique({
      where: { id: input.userId },
      select: { loyaltyPoints: true },
    });
    const maxPts = maxRedeemablePoints(user?.loyaltyPoints ?? 0, remaining);
    pointsRedeemed = Math.min(input.pointsToRedeem, maxPts);
    pointsDiscount = pointsValueInXof(pointsRedeemed);
    if (pointsDiscount > 0) {
      lines.push({
        code: "loyalty",
        label: `Points fidélité (−${pointsRedeemed} pts)`,
        amount: pointsDiscount,
        kind: "loyalty",
      });
      totalDiscount += pointsDiscount;
    }
  }

  return {
    lines,
    totalDiscount,
    pointsRedeemed,
    pointsDiscount,
    cashbackEstimated,
    promoCodeApplied,
    corporateDiscountPercent,
  };
}
