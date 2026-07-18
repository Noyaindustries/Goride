"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminMaintenanceData } from "@/lib/admin/types";
import {
  buildMaintenanceUrgencyBreakdown,
  buildMaintenanceWorkOrderStatusBreakdown,
} from "@/lib/admin/maintenance-panel-data";

type MaintenanceChartsProps = {
  active: boolean;
  maintenance: AdminMaintenanceData | null;
};

export function MaintenanceCharts({ active, maintenance }: MaintenanceChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active || !maintenance) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const urgency = buildMaintenanceUrgencyBreakdown(maintenance.revisionRows);
    const woStatus = buildMaintenanceWorkOrderStatusBreakdown(maintenance.workOrders);

    const ctxUrgency = document.getElementById("chartMaintUrgency") as HTMLCanvasElement | null;
    if (ctxUrgency && maintenance.revisionRows.length > 0) {
      chartsRef.current.push(
        new Chart(ctxUrgency, {
          type: "doughnut",
          data: {
            labels: urgency.labels,
            datasets: [{ data: urgency.data, backgroundColor: urgency.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const ctxWo = document.getElementById("chartMaintWoStatus") as HTMLCanvasElement | null;
    if (ctxWo && maintenance.workOrders.length > 0) {
      chartsRef.current.push(
        new Chart(ctxWo, {
          type: "doughnut",
          data: {
            labels: woStatus.labels,
            datasets: [{ data: woStatus.data, backgroundColor: woStatus.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [active, maintenance]);

  return null;
}
