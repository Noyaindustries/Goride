import type {
  AdminAlert,
  AdminDashboardData,
  AdminTimelineItem,
  AgencyPerformanceRow,
  FleetStatusBreakdown,
} from "@/lib/admin/types";

export function getPriorityAlerts(alerts: AdminAlert[], limit = 4): AdminAlert[] {
  const order = { danger: 0, warning: 1, info: 2, success: 3 };
  return [...alerts]
    .sort((a, b) => order[a.severity] - order[b.severity])
    .slice(0, limit);
}

export function getRecentTimeline(
  items: AdminTimelineItem[],
  limit = 5,
): AdminTimelineItem[] {
  return [...items]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, limit);
}

export function getTopAgenciesByRevenue(
  agencies: AgencyPerformanceRow[],
  limit = 4,
): AgencyPerformanceRow[] {
  return [...agencies].sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export function buildDashboardFleetChart(fleet: FleetStatusBreakdown): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "disponible" as const, label: "Disponibles", color: "#16a34a" },
    { key: "reserve" as const, label: "Réservés", color: "#f59e0b" },
    { key: "en_location" as const, label: "En location", color: "#2563eb" },
    { key: "maintenance" as const, label: "Maintenance", color: "#d97706" },
    { key: "hors_service" as const, label: "Hors service", color: "#dc2626" },
  ];

  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => fleet[i.key]),
    colors: items.map((i) => i.color),
  };
}

export function buildAlertSeverityChart(alerts: AdminAlert[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const counts = { danger: 0, warning: 0, info: 0, success: 0 };
  for (const a of alerts) counts[a.severity] += 1;

  return {
    labels: ["Critiques", "Attention", "Info", "OK"],
    data: [counts.danger, counts.warning, counts.info, counts.success],
    colors: ["#dc2626", "#d97706", "#2563eb", "#16a34a"],
  };
}

export function operationalHealth(
  data: AdminDashboardData | null,
  inboxAttention: number,
  hrPending: number,
): { label: string; tone: "ok" | "warn" | "danger" } {
  const alerts = data?.alerts.length ?? 0;
  const pending = data?.operations.pendingBookings ?? 0;
  const maintenance = data?.operations.maintenanceVehicles ?? 0;
  const score =
    alerts * 3 + pending * 2 + maintenance * 2 + inboxAttention + hrPending;

  if (score >= 8) return { label: "Charge opérationnelle élevée", tone: "danger" };
  if (score >= 3) return { label: "Surveillance active", tone: "warn" };
  return { label: "Opérations stables", tone: "ok" };
}

export function alertSeverityBadge(severity: AdminAlert["severity"]): string {
  switch (severity) {
    case "danger":
      return "danger";
    case "warning":
      return "pending";
    case "success":
      return "active";
    default:
      return "inactive";
  }
}
