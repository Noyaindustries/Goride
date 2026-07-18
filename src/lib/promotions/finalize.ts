import { LoyaltyLedgerReason } from "@prisma/client";
import { validatePromoCode } from "@/lib/promotions/campaigns";
import {
  creditLoyaltyPoints,
  debitLoyaltyPoints,
  xofToEarnedPoints,
} from "@/lib/promotions/loyalty";
import { completeReferralOnFirstPaidBooking } from "@/lib/promotions/referral";
import type { PromotionQuoteResult } from "@/lib/promotions/types";
import { prisma } from "@/lib/prisma";

export async function applyPromotionsOnBookingCreate(params: {
  userId: string;
  bookingId: string;
  promotionSnapshot: PromotionQuoteResult;
}) {
  const { promotionSnapshot, userId, bookingId } = params;

  if (promotionSnapshot.pointsRedeemed > 0) {
    await debitLoyaltyPoints({
      userId,
      points: promotionSnapshot.pointsRedeemed,
      reason: LoyaltyLedgerReason.booking_redeem,
      bookingId,
      note: "Rédemption à la réservation",
    });
  }

  if (promotionSnapshot.promoCodeApplied) {
    const campaign = await prisma.promoCampaign.findFirst({
      where: { code: promotionSnapshot.promoCodeApplied },
    });
    if (campaign) {
      const line = promotionSnapshot.lines.find((l) => l.kind === "promo");
      await prisma.$transaction([
        prisma.promoRedemption.create({
          data: {
            userId,
            campaignId: campaign.id,
            bookingId,
            discountAmount: line?.amount ?? 0,
          },
        }),
        prisma.promoCampaign.update({
          where: { id: campaign.id },
          data: { redemptionCount: { increment: 1 } },
        }),
      ]);
    }
  }
}

export async function applyPromotionsOnPaymentComplete(params: {
  userId: string;
  bookingId: string;
  paidAmount: number;
}) {
  const earned = xofToEarnedPoints(params.paidAmount);
  if (earned > 0) {
    await creditLoyaltyPoints({
      userId: params.userId,
      points: earned,
      reason: LoyaltyLedgerReason.booking_earn,
      bookingId: params.bookingId,
      note: "Points après paiement de l'acompte",
    });
    await prisma.booking.update({
      where: { id: params.bookingId },
      data: { loyaltyPointsEarned: earned },
    });
  }

  await completeReferralOnFirstPaidBooking(params.userId, params.bookingId);
}

export async function revalidatePromoForBooking(
  userId: string,
  subtotal: number,
  promoCode: string,
): Promise<number> {
  const orgMember = await prisma.organizationMember.findFirst({ where: { userId } });
  const promo = await validatePromoCode({
    code: promoCode,
    userId,
    bookingTotal: subtotal,
    organizationId: orgMember?.organizationId,
  });
  return promo.discountAmount;
}
