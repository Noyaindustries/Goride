import { estimateBookingBreakdown } from "@/lib/bookings";
import {
  getDurationMultiplier,
} from "@/lib/pricing/duration";
import {
  demandMultiplierFromMetrics,
  measureDemand,
} from "@/lib/pricing/demand";
import {
  isAirportPickup,
  isDynamicPricingEnabled,
  isYoungDriver,
  PRICING_LIMITS,
} from "@/lib/pricing/config";
import { getSeasonMultiplier } from "@/lib/pricing/season";
import type {
  BookingQuoteInput,
  DynamicPriceBreakdown,
  PriceAdjustment,
} from "@/lib/pricing/types";

function applyMultiplier(
  amount: number,
  multiplier: number,
  kind: PriceAdjustment["kind"],
  code: string,
  label: string,
): { next: number; adjustment: PriceAdjustment } {
  const next = Math.round(amount * multiplier);
  return {
    next,
    adjustment: {
      kind,
      code,
      label,
      multiplier,
      amountImpact: next - amount,
    },
  };
}

export async function computeDynamicBookingQuote(
  input: BookingQuoteInput,
): Promise<DynamicPriceBreakdown> {
  const base = estimateBookingBreakdown({
    rentalType: input.rentalType,
    pricePerDay: input.basePricePerDay,
    durationDays: input.durationDays,
    durationHours: input.durationHours,
  });

  if (!isDynamicPricingEnabled()) {
    return {
      ...base,
      baseHourlyRate: base.hourlyRate,
      adjustedHourlyRate: base.hourlyRate,
      baseRentalSubtotal: base.rentalSubtotal,
      adjustments: [],
      demandScore: 0,
      demandLevel: "low",
      seasonLabel: null,
      dynamicEnabled: false,
    };
  }

  const adjustments: PriceAdjustment[] = [];
  let rentalSubtotal = base.rentalSubtotal;

  const demand = await measureDemand({
    vehicleId: input.vehicleId,
    category: input.category,
    agencyCity: input.agencyCity,
    windowStart: input.start,
    windowEnd: input.end,
  });

  const demandMult = demandMultiplierFromMetrics(demand);
  const demandStep = applyMultiplier(
    rentalSubtotal,
    demandMult,
    "demand",
    "demand",
    `Demande ${demand.demandLevel === "high" ? "élevée" : demand.demandLevel === "medium" ? "modérée" : "faible"} (+${Math.round((demandMult - 1) * 100)} %)`,
  );
  rentalSubtotal = demandStep.next;
  adjustments.push(demandStep.adjustment);

  const season = getSeasonMultiplier(input.start);
  if (season.multiplier !== 1) {
    const seasonStep = applyMultiplier(
      rentalSubtotal,
      season.multiplier,
      "season",
      "season",
      season.label ?? "Saison",
    );
    rentalSubtotal = seasonStep.next;
    adjustments.push(seasonStep.adjustment);
  }

  const duration = getDurationMultiplier(input.rentalType, input.durationDays);
  if (duration.multiplier !== 1) {
    const durationStep = applyMultiplier(
      rentalSubtotal,
      duration.multiplier,
      "duration",
      "duration",
      duration.label ?? "Durée",
    );
    rentalSubtotal = durationStep.next;
    adjustments.push(durationStep.adjustment);
  }

  const hoursUntilStart =
    (input.start.getTime() - Date.now()) / 3_600_000;
  if (hoursUntilStart > 0 && hoursUntilStart < PRICING_LIMITS.lastMinuteHours) {
    const lm = applyMultiplier(
      rentalSubtotal,
      PRICING_LIMITS.lastMinuteMultiplier,
      "last_minute",
      "last_minute",
      "Réservation dernière minute",
    );
    rentalSubtotal = lm.next;
    adjustments.push(lm.adjustment);
  }

  if (isYoungDriver(input.driverAge, input.youngDriver)) {
    const yd = applyMultiplier(
      rentalSubtotal,
      PRICING_LIMITS.youngDriverMultiplier,
      "young_driver",
      "young_driver",
      "Jeune conducteur (< 25 ans)",
    );
    rentalSubtotal = yd.next;
    adjustments.push(yd.adjustment);
  }

  if (isAirportPickup(input.pickupLocation ?? null)) {
    const beforeAirport = rentalSubtotal;
    rentalSubtotal = Math.round(
      rentalSubtotal * PRICING_LIMITS.airportMultiplier +
        PRICING_LIMITS.airportFixedSurcharge,
    );
    adjustments.push({
      kind: "airport",
      code: "airport",
      label: "Prise en charge aéroport",
      multiplier: PRICING_LIMITS.airportMultiplier,
      amountImpact: rentalSubtotal - beforeAirport,
    });
  }

  const fuelPackage = base.fuelPackage;
  const total = rentalSubtotal + fuelPackage;
  const depositAmount = Math.ceil(total * base.depositRate);
  const billableHours = base.billableHours;
  const adjustedHourlyRate =
    billableHours > 0 ? Math.round(rentalSubtotal / billableHours) : base.hourlyRate;

  return {
    ...base,
    unitPrice: adjustedHourlyRate,
    hourlyRate: adjustedHourlyRate,
    pricePerHour: adjustedHourlyRate,
    rentalSubtotal,
    fuelPackage,
    total,
    depositAmount,
    baseHourlyRate: base.hourlyRate,
    adjustedHourlyRate,
    baseRentalSubtotal: base.rentalSubtotal,
    adjustments,
    demandScore: demand.demandScore,
    demandLevel: demand.demandLevel,
    seasonLabel: season.label,
    dynamicEnabled: true,
  };
}
