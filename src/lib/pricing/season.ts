import {
  HIGH_SEASON_MONTHS,
  LOW_SEASON_MONTHS,
  PRICING_LIMITS,
} from "@/lib/pricing/config";

export type SeasonInfo = {
  label: string | null;
  multiplier: number;
};

export function getSeasonMultiplier(start: Date): SeasonInfo {
  const month = start.getMonth() + 1;

  if (HIGH_SEASON_MONTHS.has(month)) {
    return {
      label: "Haute saison",
      multiplier: PRICING_LIMITS.seasonHighMultiplier,
    };
  }
  if (LOW_SEASON_MONTHS.has(month)) {
    return {
      label: "Basse saison",
      multiplier: PRICING_LIMITS.seasonLowMultiplier,
    };
  }
  return {
    label: null,
    multiplier: PRICING_LIMITS.seasonNormalMultiplier,
  };
}
