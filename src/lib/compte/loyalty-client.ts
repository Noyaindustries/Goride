import { LOYALTY_CONFIG } from "@/lib/promotions/config";

export type LoyaltyLedgerEntry = {
  id: string;
  delta: number;
  balanceAfter: number;
  reason: string;
  note: string | null;
  createdAt: string;
};

export type LoyaltyPayload = {
  balance: number;
  pointsValueXof: number;
  earnRate: string;
  xofPerPoint?: number;
  ledger: LoyaltyLedgerEntry[];
};

export type ReferralItem = {
  id: string;
  name: string;
  completed: boolean;
  createdAt: string;
};

export type ReferralPayload = {
  code: string;
  link: string;
  referrerBonus: number;
  welcomeBonus: number;
  referrals: ReferralItem[];
};

export type LedgerFilter = "all" | "earned" | "spent";

export const LEDGER_REASON_LABELS: Record<string, string> = {
  booking_earn: "Points gagnés (location)",
  booking_redeem: "Points utilisés",
  referral_bonus: "Bonus parrain",
  referral_welcome: "Bonus bienvenue filleul",
  cashback: "Cashback",
  admin_adjust: "Ajustement compte",
  promo_bonus: "Bonus promotion",
};

export const LOYALTY_BENEFITS = [
  {
    icon: "fa-car",
    title: "Gagnez en louant",
    desc: `${LOYALTY_CONFIG.pointsPerSpendBlock} points tous les ${LOYALTY_CONFIG.spendBlockXof.toLocaleString("fr-FR")} FCFA dépensés.`,
  },
  {
    icon: "fa-tags",
    title: "Réduisez vos factures",
    desc: `1 point = ${LOYALTY_CONFIG.xofPerPoint} FCFA, jusqu'à ${LOYALTY_CONFIG.maxRedeemPercentOfTotal * 100}% du montant.`,
  },
  {
    icon: "fa-user-plus",
    title: "Parrainez vos proches",
    desc: "Bonus pour vous et points de bienvenue pour vos filleuls.",
  },
];

export async function fetchLoyaltyData(): Promise<LoyaltyPayload | null> {
  const res = await fetch("/api/promotions/loyalty");
  if (!res.ok) return null;
  return (await res.json()) as LoyaltyPayload;
}

export async function fetchReferralData(): Promise<ReferralPayload | null> {
  const res = await fetch("/api/promotions/referral");
  if (!res.ok) return null;
  return (await res.json()) as ReferralPayload;
}

export function filterLedger(ledger: LoyaltyLedgerEntry[], filter: LedgerFilter): LoyaltyLedgerEntry[] {
  if (filter === "earned") return ledger.filter((e) => e.delta > 0);
  if (filter === "spent") return ledger.filter((e) => e.delta < 0);
  return ledger;
}

export function loyaltyStats(loyalty: LoyaltyPayload | null, referral: ReferralPayload | null) {
  const ledger = loyalty?.ledger ?? [];
  const earned = ledger.filter((e) => e.delta > 0).reduce((s, e) => s + e.delta, 0);
  const spent = ledger.filter((e) => e.delta < 0).reduce((s, e) => s + Math.abs(e.delta), 0);
  const refs = referral?.referrals ?? [];
  return {
    balance: loyalty?.balance ?? 0,
    valueXof: loyalty?.pointsValueXof ?? 0,
    earned,
    spent,
    referralTotal: refs.length,
    referralCompleted: refs.filter((r) => r.completed).length,
    referralPending: refs.filter((r) => !r.completed).length,
  };
}

export function formatLedgerDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
