import {
  ADMIN_FINANCE_CURRENCY,
  DEFAULT_CURRENCY,
  eurToXof,
  normalizeDisplayCurrency,
} from "@/lib/currency";
import { formatPrice } from "@/lib/format";

/** Montant stocké en base → montant affiché en FCFA (admin finance). */
export function toAdminFinanceAmount(
  amount: number,
  fromCurrency = DEFAULT_CURRENCY,
): number {
  const code = normalizeDisplayCurrency(fromCurrency);
  if (code === ADMIN_FINANCE_CURRENCY) {
    return amount;
  }
  if (code === "EUR") {
    return eurToXof(amount);
  }
  return amount;
}

export function formatAdminFinancePrice(
  amount: number,
  fromCurrency = DEFAULT_CURRENCY,
): string {
  return formatPrice(toAdminFinanceAmount(amount, fromCurrency), ADMIN_FINANCE_CURRENCY);
}

export function sumFinanceAmounts(
  rows: ReadonlyArray<{ amount: number; currency?: string | null }>,
): number {
  return rows.reduce(
    (sum, row) => sum + toAdminFinanceAmount(row.amount, row.currency ?? DEFAULT_CURRENCY),
    0,
  );
}

/** @deprecated Utiliser `sumFinanceAmounts` */
export const sumAmountsToEur = sumFinanceAmounts;

export { ADMIN_FINANCE_CURRENCY };
