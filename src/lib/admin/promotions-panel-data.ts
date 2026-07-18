import type { AdminPromoCampaignRow } from "@/components/admin/admin-types";

export type PromoKindFilter = "all" | "standard" | "flash" | "corporate" | "referral";
export type PromoStatusFilter = "all" | "active" | "inactive";
export type PromoQuickFilter =
  | "all"
  | "active"
  | "inactive"
  | "flash"
  | "expiring"
  | "quota_full";

export type PromoSortKey = "createdAt" | "code" | "redemptions";

export const PROMO_KIND_FILTERS: { id: PromoKindFilter; label: string }[] = [
  { id: "all", label: "Tous types" },
  { id: "standard", label: "Standard" },
  { id: "flash", label: "Flash" },
  { id: "corporate", label: "Corporate" },
  { id: "referral", label: "Parrainage" },
];

export const PROMO_STATUS_FILTERS: { id: PromoStatusFilter; label: string }[] = [
  { id: "all", label: "Tous statuts" },
  { id: "active", label: "Actives" },
  { id: "inactive", label: "Inactives" },
];

export const KIND_LABELS: Record<string, string> = {
  standard: "Standard",
  flash: "Offre flash",
  corporate: "Corporate",
  referral: "Parrainage",
};

export const DISCOUNT_TYPE_LABELS: Record<string, string> = {
  percent: "Pourcentage",
  fixed: "Montant fixe",
};

const EXPIRING_MS = 7 * 24 * 60 * 60 * 1000;

export function campaignEndDate(c: AdminPromoCampaignRow): Date | null {
  const raw = c.kind === "flash" && c.flashEndsAt ? c.flashEndsAt : c.validUntil;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isCampaignExpiringSoon(c: AdminPromoCampaignRow, now = Date.now()): boolean {
  if (!c.isActive) return false;
  const end = campaignEndDate(c);
  if (!end) return false;
  const t = end.getTime();
  return t >= now && t <= now + EXPIRING_MS;
}

export function isCampaignExpired(c: AdminPromoCampaignRow, now = Date.now()): boolean {
  const end = campaignEndDate(c);
  if (!end) return false;
  return end.getTime() < now;
}

export function isCampaignQuotaFull(c: AdminPromoCampaignRow): boolean {
  return c.maxRedemptions != null && c.redemptionCount >= c.maxRedemptions;
}

export function formatCampaignDiscount(c: AdminPromoCampaignRow): string {
  return c.discountType === "percent"
    ? `−${c.discountValue} %`
    : `−${c.discountValue.toLocaleString("fr-FR")} XOF`;
}

export function countPromoFilters(campaigns: AdminPromoCampaignRow[]) {
  return {
    all: campaigns.length,
    active: campaigns.filter((c) => c.isActive && !isCampaignExpired(c)).length,
    inactive: campaigns.filter((c) => !c.isActive || isCampaignExpired(c)).length,
    flash: campaigns.filter((c) => c.kind === "flash").length,
    corporate: campaigns.filter((c) => c.kind === "corporate").length,
    referral: campaigns.filter((c) => c.kind === "referral").length,
    standard: campaigns.filter((c) => c.kind === "standard").length,
    expiring: campaigns.filter((c) => isCampaignExpiringSoon(c)).length,
    quota_full: campaigns.filter((c) => isCampaignQuotaFull(c)).length,
  };
}

export function filterPromotionsList(
  campaigns: AdminPromoCampaignRow[],
  options: {
    search: string;
    kindFilter: PromoKindFilter;
    statusFilter: PromoStatusFilter;
    quickFilter: PromoQuickFilter;
    sort: PromoSortKey;
    sortDesc: boolean;
  },
): AdminPromoCampaignRow[] {
  const q = options.search.trim().toLowerCase();
  let rows = campaigns.filter((c) => {
    if (options.kindFilter !== "all" && c.kind !== options.kindFilter) return false;
    if (options.statusFilter === "active" && (!c.isActive || isCampaignExpired(c))) return false;
    if (options.statusFilter === "inactive" && c.isActive && !isCampaignExpired(c)) return false;
    if (options.quickFilter === "active" && (!c.isActive || isCampaignExpired(c))) return false;
    if (options.quickFilter === "inactive" && c.isActive && !isCampaignExpired(c)) return false;
    if (options.quickFilter === "flash" && c.kind !== "flash") return false;
    if (options.quickFilter === "expiring" && !isCampaignExpiringSoon(c)) return false;
    if (options.quickFilter === "quota_full" && !isCampaignQuotaFull(c)) return false;
    if (!q) return true;
    return (
      c.code.toLowerCase().includes(q) ||
      c.title.toLowerCase().includes(q) ||
      (c.description?.toLowerCase().includes(q) ?? false) ||
      (c.organizationName?.toLowerCase().includes(q) ?? false)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  rows = [...rows].sort((a, b) => {
    if (options.sort === "redemptions") return (a.redemptionCount - b.redemptionCount) * dir;
    if (options.sort === "code") return a.code.localeCompare(b.code, "fr") * dir;
    return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
  });

  return rows;
}

export function getExpiringCampaigns(campaigns: AdminPromoCampaignRow[]): AdminPromoCampaignRow[] {
  return campaigns
    .filter((c) => isCampaignExpiringSoon(c))
    .sort((a, b) => {
      const ea = campaignEndDate(a)?.getTime() ?? 0;
      const eb = campaignEndDate(b)?.getTime() ?? 0;
      return ea - eb;
    })
    .slice(0, 8);
}

export function getTopRedeemedCampaigns(campaigns: AdminPromoCampaignRow[]): AdminPromoCampaignRow[] {
  return [...campaigns]
    .filter((c) => c.redemptionCount > 0)
    .sort((a, b) => b.redemptionCount - a.redemptionCount)
    .slice(0, 8);
}

export function getQuotaFullCampaigns(campaigns: AdminPromoCampaignRow[]): AdminPromoCampaignRow[] {
  return campaigns.filter((c) => isCampaignQuotaFull(c)).slice(0, 8);
}

export function buildPromoKindBreakdown(campaigns: AdminPromoCampaignRow[]) {
  const kinds = ["standard", "flash", "corporate", "referral"] as const;
  return {
    labels: kinds.map((k) => KIND_LABELS[k] ?? k),
    data: kinds.map((k) => campaigns.filter((c) => c.kind === k).length),
    colors: [
      "rgba(245, 158, 11, 0.85)",
      "rgba(245, 158, 11, 0.85)",
      "rgba(124, 58, 237, 0.75)",
      "rgba(59, 130, 246, 0.75)",
    ],
  };
}

export function buildPromoStatusBreakdown(campaigns: AdminPromoCampaignRow[]) {
  const active = campaigns.filter((c) => c.isActive && !isCampaignExpired(c)).length;
  const inactive = campaigns.length - active;
  return {
    labels: ["Actives", "Inactives / expirées"],
    data: [active, inactive],
    colors: ["rgba(76, 175, 80, 0.85)", "rgba(148, 163, 184, 0.75)"],
  };
}

export function buildPromoTopRedemptions(campaigns: AdminPromoCampaignRow[]) {
  const top = getTopRedeemedCampaigns(campaigns).slice(0, 6);
  return {
    labels: top.map((c) => c.code),
    data: top.map((c) => c.redemptionCount),
  };
}

export function exportPromotionsCsv(rows: AdminPromoCampaignRow[]) {
  const header = [
    "Code",
    "Type",
    "Titre",
    "Remise",
    "Utilisations",
    "Max utilisations",
    "Active",
    "Fin validité",
    "Organisation",
    "Créée le",
  ];
  const lines = rows.map((c) =>
    [
      c.code,
      KIND_LABELS[c.kind] ?? c.kind,
      c.title,
      formatCampaignDiscount(c),
      c.redemptionCount,
      c.maxRedemptions ?? "",
      c.isActive ? "oui" : "non",
      campaignEndDate(c)?.toISOString() ?? "",
      c.organizationName ?? "",
      c.createdAt,
    ].join(";"),
  );
  const blob = new Blob([[header.join(";"), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "promotions-goride.csv";
  a.click();
  URL.revokeObjectURL(url);
}
