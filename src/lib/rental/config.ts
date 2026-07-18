export const RENTAL_ASSIST_CONFIG = {
  fuelWarningPercent: 25,
  fuelCriticalPercent: 12,
  telemetryMinIntervalMs: 8_000,
  routeRefreshMaxAgeMs: 120_000,
} as const;

export function isRentalAssistEnabled(): boolean {
  const raw = process.env.RENTAL_ASSIST_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}
