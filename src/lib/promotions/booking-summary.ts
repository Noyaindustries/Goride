import type { PromotionQuoteResult } from "@/lib/promotions/types";

export type BookingPromotionSummary = {
  discountAmount: number;
  promoCode: string | null;
  loyaltyPointsUsed: number;
  loyaltyPointsEarned: number;
  cashbackAmount: number;
  labels: string[];
  hasDiscount: boolean;
};

function parseSnapshot(raw: unknown): PromotionQuoteResult | null {
  if (!raw || typeof raw !== "object") return null;
  const snap = raw as PromotionQuoteResult;
  if (!Array.isArray(snap.lines)) return null;
  return snap;
}

export function summarizeBookingPromotions(booking: {
  discountAmount: number;
  promoCode?: string | null;
  loyaltyPointsUsed: number;
  loyaltyPointsEarned: number;
  cashbackAmount: number;
  promotionSnapshot?: unknown;
}): BookingPromotionSummary {
  const snapshot = parseSnapshot(booking.promotionSnapshot);
  const labels: string[] = [];

  if (snapshot?.lines?.length) {
    for (const line of snapshot.lines) {
      if (line.kind === "cashback_info") {
        labels.push(line.label);
      } else if (line.amount > 0) {
        labels.push(line.label);
      }
    }
  } else {
    if (booking.promoCode) labels.push(`Code ${booking.promoCode}`);
    if (booking.loyaltyPointsUsed > 0) {
      labels.push(`Points fidélité (−${booking.loyaltyPointsUsed} pts)`);
    }
    if (booking.discountAmount > 0 && labels.length === 0) {
      labels.push("Réduction appliquée");
    }
    if (booking.cashbackAmount > 0) {
      labels.push(`Cashback estimé (+${booking.cashbackAmount.toLocaleString("fr-FR")} FCFA)`);
    }
  }

  if (booking.loyaltyPointsEarned > 0 && !labels.some((l) => l.includes("pts gagnés"))) {
    labels.push(`+${booking.loyaltyPointsEarned} pts gagnés`);
  }

  const discountAmount = booking.discountAmount > 0
    ? booking.discountAmount
    : snapshot?.totalDiscount ?? 0;

  return {
    discountAmount,
    promoCode: booking.promoCode ?? snapshot?.promoCodeApplied ?? null,
    loyaltyPointsUsed: booking.loyaltyPointsUsed,
    loyaltyPointsEarned: booking.loyaltyPointsEarned,
    cashbackAmount: booking.cashbackAmount || snapshot?.cashbackEstimated || 0,
    labels,
    hasDiscount: discountAmount > 0 || labels.length > 0,
  };
}
