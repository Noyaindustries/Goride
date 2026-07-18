import type { AdminUserRow } from "@/components/admin/admin-types";

export type ClientIdentityFilter = "all" | "verifie" | "en_cours" | "non_verifie";
export type ClientRoleFilter = "all" | "admin" | "user" | "chauffeur";
export type ClientQuickFilter =
  | "all"
  | "kyc_pending"
  | "verified"
  | "with_bookings"
  | "unverified_contact"
  | "blocked";

export type ClientSortKey = "name" | "createdAt" | "bookings";

export const CLIENT_IDENTITY_FILTERS: { id: ClientIdentityFilter; label: string }[] = [
  { id: "all", label: "Toutes identités" },
  { id: "verifie", label: "Vérifiées" },
  { id: "en_cours", label: "En revue" },
  { id: "non_verifie", label: "Non vérifiées" },
];

export const CLIENT_ROLE_FILTERS: { id: ClientRoleFilter; label: string }[] = [
  { id: "all", label: "Tous rôles" },
  { id: "user", label: "Clients" },
  { id: "chauffeur", label: "Chauffeurs" },
  { id: "admin", label: "Admins" },
];

export const IDENTITY_STATUS_LABELS: Record<string, string> = {
  verifie: "Vérifié",
  en_cours: "En revue",
  non_verifie: "Non vérifié",
};

export const ACCOUNT_STATUS_LABELS: Record<string, string> = {
  active: "Actif",
  blocked: "Bloqué",
  deleted: "Supprimé",
};

export const ROLE_LABELS: Record<string, string> = {
  admin: "Administrateur",
  user: "Client",
  chauffeur: "Chauffeur",
};

const SIGNUP_DAYS = 30;

export function countClientFilters(users: AdminUserRow[]) {
  return {
    all: users.length,
    kyc_pending: users.filter((u) => u.identityStatus === "en_cours").length,
    verified: users.filter((u) => u.identityStatus === "verifie").length,
    with_bookings: users.filter((u) => u.bookingsCount > 0).length,
    unverified_contact: users.filter((u) => !u.emailVerified || !u.phoneVerified).length,
    blocked: users.filter((u) => u.accountStatus === "blocked").length,
    verifie: users.filter((u) => u.identityStatus === "verifie").length,
    en_cours: users.filter((u) => u.identityStatus === "en_cours").length,
    non_verifie: users.filter((u) => u.identityStatus === "non_verifie").length,
    user: users.filter((u) => u.role === "user").length,
    chauffeur: users.filter((u) => u.role === "chauffeur").length,
    admin: users.filter((u) => u.role === "admin").length,
  };
}

export function filterClientsList(
  users: AdminUserRow[],
  options: {
    search: string;
    identityFilter: ClientIdentityFilter;
    roleFilter: ClientRoleFilter;
    quickFilter: ClientQuickFilter;
    sort: ClientSortKey;
    sortDesc: boolean;
  },
): AdminUserRow[] {
  const q = options.search.trim().toLowerCase();
  let rows = users.filter((u) => {
    if (options.identityFilter !== "all" && u.identityStatus !== options.identityFilter) return false;
    if (options.roleFilter !== "all" && u.role !== options.roleFilter) return false;
    if (options.quickFilter === "kyc_pending" && u.identityStatus !== "en_cours") return false;
    if (options.quickFilter === "verified" && u.identityStatus !== "verifie") return false;
    if (options.quickFilter === "with_bookings" && u.bookingsCount <= 0) return false;
    if (options.quickFilter === "blocked" && u.accountStatus !== "blocked") return false;
    if (
      options.quickFilter === "unverified_contact" &&
      u.emailVerified &&
      u.phoneVerified
    ) {
      return false;
    }
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.profileType.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  rows = [...rows].sort((a, b) => {
    if (options.sort === "bookings") return (a.bookingsCount - b.bookingsCount) * dir;
    if (options.sort === "createdAt") {
      return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir;
    }
    return a.name.localeCompare(b.name, "fr") * dir;
  });

  return rows;
}

export function getPendingKycUsers(users: AdminUserRow[]): AdminUserRow[] {
  return users
    .filter((u) => u.identityStatus === "en_cours")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);
}

export function getRecentSignups(users: AdminUserRow[]): AdminUserRow[] {
  const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
  return users
    .filter((u) => new Date(u.createdAt).getTime() >= since)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);
}

export function getTopBookers(users: AdminUserRow[]): AdminUserRow[] {
  return users
    .filter((u) => u.bookingsCount > 0)
    .sort((a, b) => b.bookingsCount - a.bookingsCount)
    .slice(0, 8);
}

export function buildClientsIdentityBreakdown(users: AdminUserRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "verifie", label: "Vérifiées", color: "#16a34a" },
    { key: "en_cours", label: "En revue", color: "#d97706" },
    { key: "non_verifie", label: "Non vérifiées", color: "#6b7280" },
  ] as const;
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => users.filter((u) => u.identityStatus === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildClientsRoleBreakdown(users: AdminUserRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "user", label: "Clients", color: "#2563eb" },
    { key: "chauffeur", label: "Chauffeurs", color: "#f59e0b" },
    { key: "admin", label: "Admins", color: "#7c3aed" },
  ] as const;
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => users.filter((u) => u.role === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildClientsSignupTrend(users: AdminUserRow[]): {
  labels: string[];
  data: number[];
} {
  const labels: string[] = [];
  const counts = new Map<string, number>();
  const now = new Date();

  for (let i = SIGNUP_DAYS - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const key = d.toISOString().slice(0, 10);
    labels.push(d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }));
    counts.set(key, 0);
  }

  for (const u of users) {
    const key = new Date(u.createdAt).toISOString().slice(0, 10);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return {
    labels,
    data: [...counts.values()],
  };
}

export function exportClientsCsv(rows: AdminUserRow[]) {
  const header = [
    "Nom",
    "Email",
    "Profil",
    "Identité",
    "Email vérifié",
    "Téléphone vérifié",
    "Réservations",
    "Rôle",
    "Statut compte",
    "Inscrit le",
  ];
  const lines = rows.map((u) =>
    [
      u.name,
      u.email,
      u.profileType,
      u.identityStatus,
      u.emailVerified ? "oui" : "non",
      u.phoneVerified ? "oui" : "non",
      u.bookingsCount,
      u.role,
      ACCOUNT_STATUS_LABELS[u.accountStatus] ?? u.accountStatus,
      u.createdAt,
    ].join(";"),
  );
  const blob = new Blob([[header.join(";"), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "clients-goride.csv";
  a.click();
  URL.revokeObjectURL(url);
}
