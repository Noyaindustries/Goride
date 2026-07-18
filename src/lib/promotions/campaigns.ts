import { PromoCampaignKind, PromoDiscountType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type ValidatedPromo = {
  campaignId: string;
  code: string;
  title: string;
  discountType: PromoDiscountType;
  discountAmount: number;
  label: string;
};

export async function findActiveFlashOffers(limit = 6) {
  const now = new Date();
  return prisma.promoCampaign.findMany({
    where: {
      isActive: true,
      kind: PromoCampaignKind.flash,
      OR: [{ flashEndsAt: null }, { flashEndsAt: { gt: now } }],
      AND: [
        { OR: [{ validFrom: null }, { validFrom: { lte: now } }] },
        { OR: [{ validUntil: null }, { validUntil: { gte: now } }] },
      ],
    },
    orderBy: { flashEndsAt: "asc" },
    take: limit,
  });
}

export async function validatePromoCode(params: {
  code: string;
  userId?: string;
  bookingTotal: number;
  organizationId?: string | null;
}): Promise<ValidatedPromo> {
  const normalized = params.code.trim().toUpperCase();
  const now = new Date();

  const campaign = await prisma.promoCampaign.findFirst({
    where: {
      code: normalized,
      isActive: true,
    },
  });

  if (!campaign) {
    throw new Error("Code promo invalide ou expiré.");
  }

  if (campaign.validFrom && campaign.validFrom > now) {
    throw new Error("Cette offre n'est pas encore active.");
  }
  if (campaign.validUntil && campaign.validUntil < now) {
    throw new Error("Cette offre a expiré.");
  }
  if (campaign.flashEndsAt && campaign.flashEndsAt < now) {
    throw new Error("L'offre flash est terminée.");
  }
  if (campaign.maxRedemptions != null && campaign.redemptionCount >= campaign.maxRedemptions) {
    throw new Error("Ce code a atteint sa limite d'utilisation.");
  }
  if (campaign.minBookingAmount != null && params.bookingTotal < campaign.minBookingAmount) {
    throw new Error(
      `Montant minimum : ${campaign.minBookingAmount.toLocaleString("fr-FR")} FCFA.`,
    );
  }

  if (campaign.organizationId) {
    if (!params.organizationId || campaign.organizationId !== params.organizationId) {
      throw new Error("Ce code est réservé à votre entreprise.");
    }
  }

  if (params.userId) {
    const prior = await prisma.promoRedemption.count({
      where: { userId: params.userId, campaignId: campaign.id },
    });
    if (prior > 0 && campaign.kind === PromoCampaignKind.referral) {
      throw new Error("Vous avez déjà utilisé ce code de parrainage.");
    }
  }

  let discountAmount = 0;
  if (campaign.discountType === PromoDiscountType.percent) {
    discountAmount = Math.round(params.bookingTotal * (campaign.discountValue / 100));
    if (campaign.maxDiscount != null) {
      discountAmount = Math.min(discountAmount, campaign.maxDiscount);
    }
  } else {
    discountAmount = Math.round(campaign.discountValue);
  }

  discountAmount = Math.min(discountAmount, params.bookingTotal);

  return {
    campaignId: campaign.id,
    code: campaign.code,
    title: campaign.title,
    discountType: campaign.discountType,
    discountAmount,
    label:
      campaign.discountType === PromoDiscountType.percent
        ? `${campaign.title} (−${campaign.discountValue} %)`
        : `${campaign.title} (−${discountAmount.toLocaleString("fr-FR")} FCFA)`,
  };
}
