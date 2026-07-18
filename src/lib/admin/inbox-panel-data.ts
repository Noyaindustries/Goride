import type {
  AdminAvailabilityAlertRow,
  AdminContactLeadRow,
  AdminDataRequestRow,
  AdminInboxPayload,
  AdminSupportThreadRow,
} from "@/lib/admin/inbox-data";
import type { AdminPeriod } from "@/lib/admin-period";
import { periodStart } from "@/lib/admin-period";

export type InboxTab = "contact" | "support" | "gdpr" | "alerts";

export type InboxTimelineItem = {
  id: string;
  tab: InboxTab;
  title: string;
  description: string;
  at: string;
  urgent: boolean;
};

const CONTACT_LABELS: Record<string, string> = {
  new: "Nouveau",
  in_progress: "En cours",
  closed: "Clos",
};

const SUPPORT_LABELS: Record<string, string> = {
  open: "Ouvert",
  human_requested: "Humain requis",
  resolved: "Résolu",
};

const GDPR_LABELS: Record<string, string> = {
  pending: "En attente",
  processing: "En traitement",
  completed: "Terminé",
  rejected: "Refusé",
};

const CONTACT_TYPE_LABELS: Record<string, string> = {
  enterprise: "Entreprise",
  general: "Général",
};

export function inboxStatusLabel(kind: InboxTab, status: string): string {
  if (kind === "contact") return CONTACT_LABELS[status] ?? status;
  if (kind === "support") return SUPPORT_LABELS[status] ?? status;
  if (kind === "gdpr") return GDPR_LABELS[status] ?? status;
  return status;
}

export function contactTypeLabel(type: string): string {
  return CONTACT_TYPE_LABELS[type] ?? type;
}

export function inboxStatusBadge(status: string): string {
  if (status === "new" || status === "pending" || status === "human_requested") return "warn";
  if (status === "closed" || status === "resolved" || status === "completed" || status === "notified") {
    return "active";
  }
  if (status === "rejected" || status === "cancelled") return "danger";
  return "info";
}

export function filterInboxByPeriod<T extends { createdAt?: string; updatedAt?: string; requestedAt?: string }>(
  rows: T[],
  period: AdminPeriod,
  dateField: "createdAt" | "updatedAt" | "requestedAt" = "createdAt",
): T[] {
  const since = periodStart(period).getTime();
  return rows.filter((row) => {
    const raw = row[dateField];
    if (!raw) return true;
    return new Date(raw).getTime() >= since;
  });
}

export function buildInboxTimeline(data: AdminInboxPayload): InboxTimelineItem[] {
  const items: InboxTimelineItem[] = [];

  for (const l of data.contactLeads.slice(0, 12)) {
    items.push({
      id: `c-${l.id}`,
      tab: "contact",
      title: `Contact ${contactTypeLabel(l.type)}`,
      description: `${l.name} — ${inboxStatusLabel("contact", l.status)}`,
      at: l.createdAt,
      urgent: l.status === "new",
    });
  }

  for (const t of data.supportThreads.slice(0, 12)) {
    items.push({
      id: `s-${t.id}`,
      tab: "support",
      title: "Conversation support",
      description: `${t.userName ?? "Visiteur"} — ${inboxStatusLabel("support", t.status)}`,
      at: t.updatedAt,
      urgent: t.status === "human_requested" || t.status === "open",
    });
  }

  for (const r of data.dataRequests.slice(0, 12)) {
    items.push({
      id: `g-${r.id}`,
      tab: "gdpr",
      title: r.type === "delete" ? "Suppression RGPD" : "Export RGPD",
      description: `${r.userName} — ${inboxStatusLabel("gdpr", r.status)}`,
      at: r.requestedAt,
      urgent: r.status === "pending",
    });
  }

  for (const a of data.availabilityAlerts.slice(0, 8)) {
    items.push({
      id: `a-${a.id}`,
      tab: "alerts",
      title: "Alerte disponibilité",
      description: `${a.userName} — ${a.city ?? "Ville libre"}`,
      at: a.createdAt,
      urgent: a.status === "active",
    });
  }

  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 14);
}

export type InboxPriorityItem =
  | { kind: "contact"; row: AdminContactLeadRow }
  | { kind: "support"; row: AdminSupportThreadRow }
  | { kind: "gdpr"; row: AdminDataRequestRow };

export function getInboxPriorityQueue(data: AdminInboxPayload): InboxPriorityItem[] {
  const items: InboxPriorityItem[] = [];

  for (const row of data.contactLeads.filter((l) => l.status === "new")) {
    items.push({ kind: "contact", row });
  }
  for (const row of data.supportThreads.filter(
    (t) => t.status === "human_requested" || t.status === "open",
  )) {
    items.push({ kind: "support", row });
  }
  for (const row of data.dataRequests.filter((r) => r.status === "pending")) {
    items.push({ kind: "gdpr", row });
  }

  return items.slice(0, 10);
}

export function filterContactLeads(rows: AdminContactLeadRow[], search: string, status: string): AdminContactLeadRow[] {
  const q = search.trim().toLowerCase();
  return rows.filter((l) => {
    if (status !== "all" && l.status !== status) return false;
    if (!q) return true;
    return (
      l.name.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      (l.company?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function filterSupportThreads(
  rows: AdminSupportThreadRow[],
  search: string,
  status: string,
): AdminSupportThreadRow[] {
  const q = search.trim().toLowerCase();
  return rows.filter((t) => {
    if (status === "attention" && t.status !== "open" && t.status !== "human_requested") return false;
    if (status !== "all" && status !== "attention" && t.status !== status) return false;
    if (!q) return true;
    return (
      (t.userName?.toLowerCase().includes(q) ?? false) ||
      (t.userEmail?.toLowerCase().includes(q) ?? false) ||
      (t.lastMessage?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function filterDataRequests(rows: AdminDataRequestRow[], search: string, status: string): AdminDataRequestRow[] {
  const q = search.trim().toLowerCase();
  return rows.filter((r) => {
    if (status !== "all" && r.status !== status) return false;
    if (!q) return true;
    return (
      r.userName.toLowerCase().includes(q) ||
      r.userEmail.toLowerCase().includes(q)
    );
  });
}

export function filterAvailabilityAlerts(
  rows: AdminAvailabilityAlertRow[],
  search: string,
): AdminAvailabilityAlertRow[] {
  const q = search.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (a) =>
      a.userName.toLowerCase().includes(q) ||
      a.userEmail.toLowerCase().includes(q) ||
      (a.city?.toLowerCase().includes(q) ?? false),
  );
}

export const INBOX_TABS: { id: InboxTab; label: string; icon: string }[] = [
  { id: "contact", label: "Contact", icon: "fa-envelope" },
  { id: "support", label: "Chat support", icon: "fa-comments" },
  { id: "gdpr", label: "RGPD", icon: "fa-user-shield" },
  { id: "alerts", label: "Alertes dispo.", icon: "fa-bell" },
];
