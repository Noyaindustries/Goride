import type { AdminChartData } from "@/lib/admin-chart-data";
import type {
  AdminDashboardData,
  AdminMaintenanceData,
  AdminOverviewData,
} from "@/lib/admin/types";

function applyReservationTrend(
  base: AdminChartData,
  trend: { label: string; economique: number; premium: number }[] | undefined,
): AdminChartData {
  if (!trend?.length) return base;
  return {
    ...base,
    reservations: {
      labels: trend.map((d) => d.label),
      economique: trend.map((d) => d.economique),
      premium: trend.map((d) => d.premium),
    },
  };
}

export function mergeOpsChartData(
  base: AdminChartData,
  dashboard: AdminDashboardData | null,
  maintenance: AdminMaintenanceData | null,
  overview?: AdminOverviewData | null,
): AdminChartData {
  let next = base;

  if (overview?.reservationTrend.length) {
    next = applyReservationTrend(next, overview.reservationTrend);
  } else if (dashboard?.reservationTrend.length) {
    next = applyReservationTrend(next, dashboard.reservationTrend);
  }

  if (dashboard?.revenueTrend.length) {
    next = {
      ...next,
      revenue: {
        labels: dashboard.revenueTrend.map((d) => d.label),
        data: dashboard.revenueTrend.map((d) => Math.round((d.amount / 1_000_000) * 100) / 100),
      },
    };
  }

  if (maintenance?.costByCategory.length) {
    next = {
      ...next,
      maintenanceByCategory: {
        labels: maintenance.costByCategory.map((c) => c.label),
        data: maintenance.costByCategory.map((c) => c.amount),
      },
    };
  }

  return next;
}
