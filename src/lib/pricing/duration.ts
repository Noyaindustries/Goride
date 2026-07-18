import { PRICING_LIMITS } from "@/lib/pricing/config";
import type { RentalType } from "@/lib/booking-options";

export type DurationPricing = {
  label: string | null;
  multiplier: number;
};

export function getDurationMultiplier(
  rentalType: RentalType,
  durationDays: number,
): DurationPricing {
  if (rentalType === "horaire") {
    return {
      label: "Location courte durée",
      multiplier: PRICING_LIMITS.hourlyPremiumMultiplier,
    };
  }

  if (durationDays >= 30) {
    return {
      label: "Tarif longue durée (30+ jours)",
      multiplier: PRICING_LIMITS.durationDiscount30Days,
    };
  }
  if (durationDays >= 14) {
    return {
      label: "Tarif 2 semaines",
      multiplier: PRICING_LIMITS.durationDiscount14Days,
    };
  }
  if (durationDays >= 7) {
    return {
      label: "Tarif semaine",
      multiplier: PRICING_LIMITS.durationDiscount7Days,
    };
  }

  return { label: null, multiplier: 1 };
}
