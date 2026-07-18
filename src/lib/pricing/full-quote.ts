import { getChauffeurRates } from "@/lib/admin/platform-config";
import { BOOKING_DEPOSIT_RATE } from "@/lib/booking-options";
import { computePromotionDiscounts } from "@/lib/promotions/apply";
import type { BookingQuoteInput } from "@/lib/pricing/types";
import { computeDynamicBookingQuote } from "@/lib/pricing/quote";
import type { FullBookingQuote } from "@/lib/promotions/types";
import { computeAdditionalServicesQuote } from "@/lib/additional-services/pricing";
import { computeInsuranceQuote } from "@/lib/insurance/pricing";
import { defaultInsuranceSelection } from "@/lib/insurance/catalog";
import { computeRoadsideAssistanceQuote } from "@/lib/roadside-assistance/pricing";
import { defaultRoadsideAssistanceSelection } from "@/lib/roadside-assistance/catalog";
import { computeVehicleOptionsQuote } from "@/lib/vehicle-options/pricing";

export type FullQuoteOptions = {
  userId?: string;
  promoCode?: string | null;
  pointsToRedeem?: number;
};

export async function computeFullBookingQuote(
  input: BookingQuoteInput,
  options?: FullQuoteOptions,
): Promise<FullBookingQuote> {
  const [pricing, chauffeurRates] = await Promise.all([
    computeDynamicBookingQuote(input),
    getChauffeurRates(),
  ]);
  const vehicleOptions = computeVehicleOptionsQuote({
    selections: input.vehicleOptions ?? [],
    rentalType: input.rentalType,
    durationDays: input.durationDays,
    durationHours: input.durationHours,
  });
  const additionalServices = computeAdditionalServicesQuote({
    selections: input.additionalServices ?? [],
    rentalType: input.rentalType,
    durationDays: input.durationDays,
    durationHours: input.durationHours,
    chauffeurRates,
  });
  const insurableSubtotal =
    pricing.total + vehicleOptions.subtotal + additionalServices.subtotal;
  const insurance = computeInsuranceQuote({
    selection: input.insurance ?? defaultInsuranceSelection(),
    rentalType: input.rentalType,
    durationDays: input.durationDays,
    durationHours: input.durationHours,
    insurableSubtotal,
  });
  const roadsideAssistance = computeRoadsideAssistanceQuote({
    selection: input.roadsideAssistance ?? defaultRoadsideAssistanceSelection(),
    rentalType: input.rentalType,
    durationDays: input.durationDays,
    durationHours: input.durationHours,
  });
  const subtotalBeforePromotions =
    insurableSubtotal + insurance.subtotal + roadsideAssistance.subtotal;

  const promotions = await computePromotionDiscounts({
    userId: options?.userId,
    subtotal: subtotalBeforePromotions,
    promoCode: options?.promoCode,
    pointsToRedeem: options?.pointsToRedeem,
  });

  const finalTotal = Math.max(0, subtotalBeforePromotions - promotions.totalDiscount);
  const finalDepositAmount = Math.ceil(finalTotal * BOOKING_DEPOSIT_RATE);

  return {
    ...pricing,
    vehicleOptions,
    additionalServices,
    insurance,
    roadsideAssistance,
    total: finalTotal,
    depositAmount: finalDepositAmount,
    subtotalBeforePromotions,
    promotions,
    finalTotal,
    finalDepositAmount,
  };
}
