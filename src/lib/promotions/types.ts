import type { AdditionalServicesQuote } from "@/lib/additional-services/types";
import type { DynamicPriceBreakdown } from "@/lib/pricing/types";
import type { InsuranceQuote } from "@/lib/insurance/types";
import type { RoadsideAssistanceQuote } from "@/lib/roadside-assistance/types";
import type { VehicleOptionsQuote } from "@/lib/vehicle-options/types";

export type PromotionLine = {
  code: string;
  label: string;
  amount: number;
  kind: "promo" | "loyalty" | "corporate" | "cashback_info";
};

export type PromotionQuoteResult = {
  lines: PromotionLine[];
  totalDiscount: number;
  pointsRedeemed: number;
  pointsDiscount: number;
  cashbackEstimated: number;
  promoCodeApplied: string | null;
  corporateDiscountPercent: number;
};

export type FullBookingQuote = DynamicPriceBreakdown & {
  vehicleOptions: VehicleOptionsQuote;
  additionalServices: AdditionalServicesQuote;
  insurance: InsuranceQuote;
  roadsideAssistance: RoadsideAssistanceQuote;
  subtotalBeforePromotions: number;
  promotions: PromotionQuoteResult;
  finalTotal: number;
  finalDepositAmount: number;
};
