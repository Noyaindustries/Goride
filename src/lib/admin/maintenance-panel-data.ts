import type { AdminMaintenanceData, MaintenanceWorkOrderRow, RevisionTrackingRow } from "@/lib/admin/types";
import { formatDate } from "@/lib/format";
import { WORK_ORDER_TYPE_LABELS, type WorkOrderType } from "./maintenance-form";

export type WorkOrderStatusFilter = "all" | "planned" | "in_progress" | "completed" | "cancelled";
export type MaintenanceQuickFilter =
  | "all"
  | "urgent"
  | "upcoming"
  | "in_progress"
  | "low_stock"
  | "completed";

export type WorkOrderSortKey = "scheduledAt" | "title" | "vehicle" | "status";

export const WORK_ORDER_STATUS_FILTERS: { id: WorkOrderStatusFilter; label: string }[] = [
  { id: "all", label: "Tous statuts" },
  { id: "planned", label: "Planifiés" },
  { id: "in_progress", label: "En cours" },
  { id: "completed", label: "Terminés" },
  { id: "cancelled", label: "Annulés" },
];

export const WORK_ORDER_STATUS_LABELS: Record<string, string> = {
  planned: "Planifié",
  in_progress: "En cours",
  completed: "Terminé",
  cancelled: "Annulé",
};

export const URGENCY_LABELS: Record<RevisionTrackingRow["urgency"], string> = {
  ok: "À jour",
  soon: "Bientôt",
  overdue: "En retard",
  immobilized: "Immobilisé",
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function countMaintenanceFilters(data: AdminMaintenanceData | null) {
  const workOrders = data?.workOrders ?? [];
  const revisions = data?.revisionRows ?? [];
  const now = Date.now();
  return {
    all: workOrders.length,
    urgent: revisions.filter((r) => r.urgency === "overdue" || r.urgency === "immobilized").length,
    upcoming: data?.upcomingSchedule.length ?? 0,
    in_progress: workOrders.filter((w) => w.status === "in_progress").length,
    planned: workOrders.filter((w) => w.status === "planned").length,
    completed: workOrders.filter((w) => w.status === "completed").length,
    cancelled: workOrders.filter((w) => w.status === "cancelled").length,
    low_stock: data?.lowStockCount ?? 0,
    soon: revisions.filter((r) => r.urgency === "soon").length,
    immobilized: revisions.filter((r) => r.urgency === "immobilized").length,
    week: workOrders.filter((w) => {
      const t = new Date(w.scheduledAt).getTime();
      return t >= now && t <= now + WEEK_MS;
    }).length,
  };
}

export function filterWorkOrdersList(
  workOrders: MaintenanceWorkOrderRow[],
  options: {
    search: string;
    statusFilter: WorkOrderStatusFilter;
    quickFilter: MaintenanceQuickFilter;
    sort: WorkOrderSortKey;
    sortDesc: boolean;
    urgentVehicleIds?: Set<string>;
  },
): MaintenanceWorkOrderRow[] {
  const q = options.search.trim().toLowerCase();
  const now = Date.now();
  let rows = workOrders.filter((w) => {
    if (options.statusFilter !== "all" && w.status !== options.statusFilter) return false;
    if (
      options.quickFilter === "urgent" &&
      options.urgentVehicleIds &&
      !options.urgentVehicleIds.has(w.vehicleId)
    ) {
      return false;
    }
    if (options.quickFilter === "in_progress" && w.status !== "in_progress") return false;
    if (options.quickFilter === "upcoming") {
      const t = new Date(w.scheduledAt).getTime();
      if (w.status === "completed" || w.status === "cancelled" || t < now || t > now + WEEK_MS) {
        return false;
      }
    }
    if (options.quickFilter === "completed" && w.status !== "completed") return false;
    if (!q) return true;
    return (
      w.title.toLowerCase().includes(q) ||
      w.vehicleLabel.toLowerCase().includes(q) ||
      w.licensePlate.toLowerCase().includes(q) ||
      (w.supplierName?.toLowerCase().includes(q) ?? false) ||
      (WORK_ORDER_TYPE_LABELS[w.type as WorkOrderType]?.toLowerCase().includes(q) ?? false)
    );
  });

  const dir = options.sortDesc ? -1 : 1;
  rows = [...rows].sort((a, b) => {
    if (options.sort === "title") return a.title.localeCompare(b.title, "fr") * dir;
    if (options.sort === "vehicle") return a.vehicleLabel.localeCompare(b.vehicleLabel, "fr") * dir;
    if (options.sort === "status") return a.status.localeCompare(b.status, "fr") * dir;
    return (new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()) * dir;
  });

  return rows;
}

export function getUrgentRevisions(rows: RevisionTrackingRow[]): RevisionTrackingRow[] {
  return rows.filter((r) => r.urgency === "overdue" || r.urgency === "immobilized").slice(0, 8);
}

export function getSoonRevisions(rows: RevisionTrackingRow[]): RevisionTrackingRow[] {
  return rows.filter((r) => r.urgency === "soon").slice(0, 8);
}

export function getUpcomingWorkOrders(rows: MaintenanceWorkOrderRow[]): MaintenanceWorkOrderRow[] {
  const now = Date.now();
  return rows
    .filter((w) => {
      const t = new Date(w.scheduledAt).getTime();
      return (
        t >= now &&
        t <= now + WEEK_MS &&
        w.status !== "completed" &&
        w.status !== "cancelled"
      );
    })
    .slice(0, 8);
}

export function getLowStockParts(data: AdminMaintenanceData | null) {
  return (data?.parts ?? []).filter((p) => p.isLow).slice(0, 8);
}

export function buildMaintenanceUrgencyBreakdown(rows: RevisionTrackingRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "immobilized" as const, label: "Immobilisés", color: "#dc2626" },
    { key: "overdue" as const, label: "En retard", color: "#ea580c" },
    { key: "soon" as const, label: "Bientôt", color: "#d97706" },
    { key: "ok" as const, label: "À jour", color: "#16a34a" },
  ];
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => rows.filter((r) => r.urgency === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function buildMaintenanceWorkOrderStatusBreakdown(workOrders: MaintenanceWorkOrderRow[]): {
  labels: string[];
  data: number[];
  colors: string[];
} {
  const items = [
    { key: "planned", label: "Planifiés", color: "#2563eb" },
    { key: "in_progress", label: "En cours", color: "#d97706" },
    { key: "completed", label: "Terminés", color: "#16a34a" },
    { key: "cancelled", label: "Annulés", color: "#6b7280" },
  ] as const;
  return {
    labels: items.map((i) => i.label),
    data: items.map((i) => workOrders.filter((w) => w.status === i.key).length),
    colors: items.map((i) => i.color),
  };
}

export function exportWorkOrdersCsv(rows: MaintenanceWorkOrderRow[]) {
  const header =
    "Intervention;Véhicule;Immat.;Fournisseur;Type;Statut;Planifié le;Coût estimé (FCFA)";
  const body = rows.map((w) =>
    [
      w.title,
      w.vehicleLabel,
      w.licensePlate,
      w.supplierName ?? "",
      WORK_ORDER_TYPE_LABELS[w.type as WorkOrderType] ?? w.type,
      WORK_ORDER_STATUS_LABELS[w.status] ?? w.status,
      formatDate(w.scheduledAt),
      w.estimatedCost != null ? String(Math.round(w.estimatedCost)) : "",
    ].join(";"),
  );
  const blob = new Blob([`\uFEFF${[header, ...body].join("\n")}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `goride-maintenance-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
