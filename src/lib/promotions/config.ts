export const LOYALTY_CONFIG = {
  /** Points gagnés par tranche de dépenses (XOF). */
  pointsPerSpendBlock: 10,
  spendBlockXof: 1_000,
  /** Valeur d'une unité de points en XOF à la rédemption. */
  xofPerPoint: 50,
  maxRedeemPercentOfTotal: 0.5,
} as const;

export const REFERRAL_CONFIG = {
  referrerBonusPoints: 500,
  referredWelcomePoints: 300,
  codePrefix: "GR",
} as const;

export function isPromotionsEnabled(): boolean {
  const raw = process.env.PROMOTIONS_ENABLED;
  if (raw == null || raw === "") return true;
  return raw === "1" || raw.toLowerCase() === "true";
}
