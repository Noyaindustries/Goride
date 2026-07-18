import { formatDate } from "@/lib/format";

export type AdminIdentityRow = {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  documentType: string;
  status: string;
  overallScore: number | null;
  livenessScore: number | null;
  faceMatchScore: number | null;
  creditScore: number | null;
  creditScoreBand: string | null;
  addressVerified: boolean | null;
  documentValid: boolean | null;
  licenseValid: boolean | null;
  ocrConfidence: number | null;
  addressLine: string | null;
  addressCity: string | null;
  addressCountry: string | null;
  rejectionReason: string | null;
  reviewedByAdmin: boolean;
  submittedAt: string;
  verifiedAt: string | null;
};

export type IdentityStatusFilter = "all" | "en_cours" | "verifie" | "rejete";
export type IdentityDocFilter = "all" | "permis" | "carte_identite" | "passeport";
export type IdentityQuickFilter =
  | "all"
  | "pending"
  | "verified"
  | "rejected"
  | "low_score"
  | "manual_review"
  | "week";

export type IdentitySortKey = "submittedAt" | "overallScore" | "userName" | "creditScore";

export const IDENTITY_STATUS_FILTERS: { id: IdentityStatusFilter; label: string }[] = [
  { id: "all", label: "Tous statuts" },
  { id: "en_cours", label: "En revue" },
  { id: "verifie", label: "Vérifiés" },
  { id: "rejete", label: "Refusés" },
];

export const IDENTITY_DOC_FILTERS: { id: IdentityDocFilter; label: string }[] = [
  { id: "all", label: "Tous documents" },
  { id: "permis", label: "Permis" },
  { id: "carte_identite", label: "CNI" },
  { id: "passeport", label: "Passeport" },
];

export const IDENTITY_STATUS_LABELS: Record<string, string> = {
  en_cours: "En revue",
  verifie: "Vérifié",
  rejete: "Refusé",
  non_verifie: "Non vérifié",
};

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  permis: "Permis de conduire",
  carte_identite: "Carte d'identité",
  passeport: "Passeport",
};

export const CREDIT_BAND_LABELS: Record<string, string> = {
  excellent: "Excellent",
  good: "Bon",
  fair: "Moyen",
  poor: "Faible",
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const LOW_SCORE_THRESHOLD = 0.65;

export function documentTypeLabel(type: string): string {
  return DOCUMENT_TYPE_LABELS[type] ?? type.replace(/_/g, " ");
}

export function statusLabel(status: string): string {
  return IDENTITY_STATUS_LABELS[status] ?? status;
}

export function formatScorePercent(score: number | null | undefined): string {
  if (score == null || Number.isNaN(score)) return "—";
  return `${Math.round(score * 100)}%`;
}

export function isLowConfidence(row: AdminIdentityRow): boolean {
  if (row.overallScore == null) return false;
  return row.overallScore < LOW_SCORE_THRESHOLD;
}

export function countIdentityFilters(rows: AdminIdentityRow[]) {
  const now = Date.now();
  return {
    all: rows.length,
    en_cours: rows.filter((r) => r.status === "en_cours").length,
    verifie: rows.filter((r) => r.status === "verifie").length,
    rejete: rows.filter((r) => r.status === "rejete").length,
    pending: rows.filter((r) => r.status === "en_cours").length,
    verified: rows.filter((r) => r.status === "verifie").length,
    rejected: rows.filter((r) => r.status === "rejete").length,
    low_score: rows.filter((r) => r.status === "en_cours" && isLowConfidence(r)).length,
    manual_review: rows.filter((r) => r.status === "en_cours" && !r.reviewedByAdmin).length,
    week: rows.filter((r) => now - new Date(r.submittedAt).getTime() <= WEEK_MS).length,
    permis: rows.filter((r) => r.documentType === "permis").length,
    carte_identite: rows.filter((r) => r.documentType === "carte_identite").length,
    passeport: rows.filter((r) => r.documentType === "passeport").length,
  };
}

export function filterIdentityList(
  rows: AdminIdentityRow[],
  options: {
    search: string;
    statusFilter: IdentityStatusFilter;
    docFilter: IdentityDocFilter;
    quickFilter: IdentityQuickFilter;
    sort: IdentitySortKey;
    sortDesc: boolean;
  },
): AdminIdentityRow[] {
  const q = options.search.trim().toLowerCase();
  const now = Date.now();
  let list = rows.filter((r) => {
    if (options.statusFilter !== "all" && r.status !== options.statusFilter) return false;
    if (options.docFilter !== "all" && r.documentType !== options.docFilter) return false;
    if (options.quickFilter === "pending" && r.status !== "en_cours") return false;
    if (options.quickFilter === "verified" && r.status !== "verifie") return false;
    if (options.quickFilter === "rejected" && r.status !== "rejete") return false;
    if (options.quickFilter === "low_score" && !(r.status === "en_cours" && isLowConfidence(r))) {
      return false;
    }
    if (options.quickFilter === "manual_review" && !(r.status === "en_cours" && !r.reviewedByAdmin)) {
      return false;
    }
    if (options.quickFilter === "week" && now - new Date(r.submittedAt).getTime() > WEEK_MS) {
      return false;
    }
    if (!q) return true;
    return (
      r.userName.toLowerCase().includes(q) ||
      r.userEmail.toLowerCase().includes(q) ||
      documentTypeLabel(r.documentType).toLowerCase().includes(q) ||
      statusLabel(r.status).toLowerCase().includes(q)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  list = [...list].sort((a, b) => {
    if (options.sort === "userName") return a.userName.localeCompare(b.userName, "fr") * dir;
    if (options.sort === "overallScore") {
      return ((a.overallScore ?? -1) - (b.overallScore ?? -1)) * dir;
    }
    if (options.sort === "creditScore") {
      return ((a.creditScore ?? -1) - (b.creditScore ?? -1)) * dir;
    }
    return (new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime()) * dir;
  });

  return list;
}

export function getPendingIdentity(rows: AdminIdentityRow[]): AdminIdentityRow[] {
  return rows
    .filter((r) => r.status === "en_cours")
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 8);
}

export function getLowScorePending(rows: AdminIdentityRow[]): AdminIdentityRow[] {
  return rows
    .filter((r) => r.status === "en_cours" && isLowConfidence(r))
    .sort((a, b) => (a.overallScore ?? 0) - (b.overallScore ?? 0))
    .slice(0, 8);
}

export function getRecentVerified(rows: AdminIdentityRow[]): AdminIdentityRow[] {
  return rows
    .filter((r) => r.status === "verifie" && r.verifiedAt)
    .sort((a, b) => new Date(b.verifiedAt!).getTime() - new Date(a.verifiedAt!).getTime())
    .slice(0, 8);
}

export function getRecentRejected(rows: AdminIdentityRow[]): AdminIdentityRow[] {
  return rows
    .filter((r) => r.status === "rejete")
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 8);
}

export function buildIdentityStatusBreakdown(rows: AdminIdentityRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "en_cours", label: "En revue", color: "#d97706" },
    { key: "verifie", label: "Vérifiés", color: "#16a34a" },
    { key: "rejete", label: "Refusés", color: "#dc2626" },
  ] as const;
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => rows.filter((r) => r.status === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildIdentityDocBreakdown(rows: AdminIdentityRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "permis", label: "Permis", color: "#2563eb" },
    { key: "carte_identite", label: "CNI", color: "#f59e0b" },
    { key: "passeport", label: "Passeport", color: "#7c3aed" },
  ] as const;
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => rows.filter((r) => r.documentType === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildIdentityScoreTrend(rows: AdminIdentityRow[]): {
  labels: string[];
  data: number[];
} {
  const keys: string[] = [];
  const labels: string[] = [];
  const counts = new Map<string, number>();
  const now = new Date();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    keys.push(key);
    labels.push(d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }));
    counts.set(key, 0);
  }
  for (const r of rows) {
    const key = r.submittedAt.slice(0, 10);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return { labels, data: keys.map((k) => counts.get(k) ?? 0) };
}

export function exportIdentityCsv(rows: AdminIdentityRow[]) {
  const header =
    "Client;Email;Document;Statut;Score global;Liveness;Face match;Crédit;Adresse vérifiée;Soumis le;Vérifié le";
  const body = rows.map((r) =>
    [
      r.userName,
      r.userEmail,
      documentTypeLabel(r.documentType),
      statusLabel(r.status),
      formatScorePercent(r.overallScore),
      formatScorePercent(r.livenessScore),
      formatScorePercent(r.faceMatchScore),
      r.creditScore != null ? String(r.creditScore) : "",
      r.addressVerified ? "Oui" : "Non",
      formatDate(r.submittedAt),
      r.verifiedAt ? formatDate(r.verifiedAt) : "",
    ].join(";"),
  );
  const blob = new Blob([`\uFEFF${[header, ...body].join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `goride-kyc-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function identityStatusBadgeClass(status: string): string {
  if (status === "verifie") return "active";
  if (status === "rejete") return "danger";
  if (status === "en_cours") return "pending";
  return "inactive";
}
