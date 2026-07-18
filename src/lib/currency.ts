/** Franc CFA BCEAO — Côte d'Ivoire (code ISO XOF). */
export const DEFAULT_CURRENCY = "XOF";

/** Libellé affiché côté utilisateur (FCFA = XOF BCEAO). */
export const CURRENCY_DISPLAY_LABEL = "FCFA";

/** Code ISO utilisé pour le formatage (montants stockés en FCFA). */
export function normalizeDisplayCurrency(currency?: string | null): string {
  const code = (currency ?? DEFAULT_CURRENCY).trim().toUpperCase();
  if (code === "XOF" || code === "XAF") return DEFAULT_CURRENCY;
  // Anciennes données : montants déjà en FCFA malgré le code EUR.
  if (code === "EUR") return DEFAULT_CURRENCY;
  return code || DEFAULT_CURRENCY;
}

/** Devise d'affichage du module admin « Gestion financière ». */
export const ADMIN_FINANCE_CURRENCY = DEFAULT_CURRENCY;

/** Taux fixe EUR → XOF (parité CFA). */
export const EUR_TO_XOF = 655.957;

export function eurToXof(eur: number): number {
  return Math.round((eur * EUR_TO_XOF) / 1000) * 1000;
}

/** Convertit un montant XOF en EUR (2 décimales). */
export function xofToEur(xof: number): number {
  return Math.round((xof / EUR_TO_XOF) * 100) / 100;
}
