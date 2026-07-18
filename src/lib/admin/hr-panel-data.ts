import type {
  AdminHrChauffeurRow,
  AdminHrMissionRow,
  AdminHrPayload,
  AdminHrPendingBooking,
} from "@/lib/admin/hr-data";
import type { AdminPeriod } from "@/lib/admin-period";
import { periodStart } from "@/lib/admin-period";

export type HrTab = "pending" | "chauffeurs" | "missions";

export const MISSION_TYPE_LABELS: Record<string, string> = {
  transfer: "Transfert",
  disposal: "Mise à disposition",
  event: "Événement",
  airport: "Aéroport",
  business: "Business",
};

export const MISSION_STATUS_LABELS: Record<string, string> = {
  assigned: "Assignée",
  en_route: "En route",
  en_service: "En service",
  terminee: "Terminée",
  annulee: "Annulée",
};

export const CHAUFFEUR_STATUS_LABELS: Record<string, string> = {
  available: "Disponible",
  busy: "Occupé",
  break: "Pause",
  offline: "Hors ligne",
};

export const HR_TABS: { id: HrTab; label: string; icon: string }[] = [
  { id: "pending", label: "À assigner", icon: "fa-clock" },
  { id: "chauffeurs", label: "Équipe", icon: "fa-user-tie" },
  { id: "missions", label: "Missions", icon: "fa-route" },
];

export function missionStatusBadge(status: string): string {
  if (status === "terminee") return "active";
  if (status === "annulee") return "danger";
  if (status === "en_service" || status === "en_route") return "info";
  return "warn";
}

export function filterMissionsByPeriod(
  missions: AdminHrMissionRow[],
  period: AdminPeriod,
): AdminHrMissionRow[] {
  const since = periodStart(period).getTime();
  return missions.filter((m) => new Date(m.scheduledStart).getTime() >= since);
}

export function filterChauffeurs(
  chauffeurs: AdminHrChauffeurRow[],
  search: string,
  status: string,
): AdminHrChauffeurRow[] {
  const q = search.trim().toLowerCase();
  return chauffeurs.filter((c) => {
    if (status !== "all" && c.onlineStatus !== status) return false;
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.serviceZones.some((z) => z.toLowerCase().includes(q)) ||
      c.languages.some((l) => l.toLowerCase().includes(q))
    );
  });
}

export function filterMissions(
  missions: AdminHrMissionRow[],
  search: string,
  status: string,
): AdminHrMissionRow[] {
  const q = search.trim().toLowerCase();
  return missions.filter((m) => {
    if (status !== "all" && m.status !== status) return false;
    if (!q) return true;
    return (
      m.chauffeurName.toLowerCase().includes(q) ||
      m.clientName.toLowerCase().includes(q) ||
      m.vehicleLabel.toLowerCase().includes(q) ||
      (m.pickupLabel?.toLowerCase().includes(q) ?? false) ||
      (m.destinationLabel?.toLowerCase().includes(q) ?? false)
    );
  });
}

export function filterPending(
  rows: AdminHrPendingBooking[],
  search: string,
): AdminHrPendingBooking[] {
  const q = search.trim().toLowerCase();
  if (!q) return rows;
  return rows.filter(
    (r) =>
      r.clientName.toLowerCase().includes(q) ||
      r.clientEmail.toLowerCase().includes(q) ||
      r.vehicleLabel.toLowerCase().includes(q) ||
      r.agencyName.toLowerCase().includes(q),
  );
}

export function buildHrMissionBreakdown(missions: AdminHrMissionRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const keys = ["assigned", "en_route", "en_service", "terminee", "annulee"] as const;
  const colors = ["#f59e0b", "#2563eb", "#fbbf24", "#6b7280", "#dc2626"];
  return {
    labels: keys.map((k) => MISSION_STATUS_LABELS[k]),
    data: keys.map((k) => missions.filter((m) => m.status === k).length),
    colors: [...colors],
  };
}

export function buildHrTimeline(data: AdminHrPayload): {
  id: string;
  tab: HrTab;
  title: string;
  description: string;
  at: string;
  urgent: boolean;
}[] {
  const items: {
    id: string;
    tab: HrTab;
    title: string;
    description: string;
    at: string;
    urgent: boolean;
  }[] = [];

  for (const p of data.pendingAssignments.slice(0, 6)) {
    items.push({
      id: `p-${p.id}`,
      tab: "pending",
      title: "Course à assigner",
      description: `${p.clientName} — ${p.vehicleLabel}`,
      at: p.startDate,
      urgent: true,
    });
  }

  for (const m of data.missions.slice(0, 10)) {
    items.push({
      id: `m-${m.id}`,
      tab: "missions",
      title: `Mission ${MISSION_STATUS_LABELS[m.status] ?? m.status}`,
      description: `${m.chauffeurName} · ${m.clientName}`,
      at: m.scheduledStart,
      urgent: m.status === "assigned" || m.status === "en_route",
    });
  }

  return items
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 12);
}

export function suggestChauffeurId(
  chauffeurs: AdminHrChauffeurRow[],
  row: AdminHrPendingBooking,
): string | null {
  const available = chauffeurs.filter((c) => c.onlineStatus === "available" && c.activeMissions === 0);
  if (available.length === 1) return available[0]!.id;
  const zones = row.chauffeurRequest?.pickupDetail?.toLowerCase() ?? row.agencyName.toLowerCase();
  const match = available.find((c) =>
    c.serviceZones.some((z) => zones.includes(z.toLowerCase())),
  );
  return match?.id ?? available[0]?.id ?? null;
}
