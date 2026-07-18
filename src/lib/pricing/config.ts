/** Mois haute saison (1–12). Côte d'Ivoire : fêtes, vacances scolaires. */
export const HIGH_SEASON_MONTHS = new Set([12, 1, 4, 7, 8]);

/** Mois basse saison. */
export const LOW_SEASON_MONTHS = new Set([9, 10]);

export const PRICING_LIMITS = {
  demandMultiplierMin: 0.92,
  demandMultiplierMax: 1.38,
  seasonHighMultiplier: 1.15,
  seasonLowMultiplier: 0.92,
  seasonNormalMultiplier: 1,
  youngDriverMultiplier: 1.15,
  youngDriverMinAge: 25,
  airportMultiplier: 1.12,
  airportFixedSurcharge: 15_000,
  lastMinuteMultiplier: 1.08,
  lastMinuteHours: 24,
  durationDiscount7Days: 0.92,
  durationDiscount14Days: 0.88,
  durationDiscount30Days: 0.82,
  hourlyPremiumMultiplier: 1.05,
} as const;

const AIRPORT_PATTERN =
  /a[eé]roport|airport|félix|felix|houphou[eë]t|abj|terminal\s*\d|arrivée\s*vol/i;

export function isDynamicPricingEnabled(): boolean {
  const raw = process.env.PRICING_DYNAMIC_ENABLED;
  if (raw == null || raw === "") return false;
  return raw === "1" || raw.toLowerCase() === "true";
}

export function isAirportPickup(
  location?: { label: string; address: string; city: string } | null,
): boolean {
  if (!location) return false;
  const blob = `${location.label} ${location.address} ${location.city}`;
  return AIRPORT_PATTERN.test(blob);
}

export function isYoungDriver(driverAge?: number, youngDriverFlag?: boolean): boolean {
  if (youngDriverFlag) return true;
  if (driverAge == null || !Number.isFinite(driverAge)) return false;
  return driverAge < PRICING_LIMITS.youngDriverMinAge;
}
