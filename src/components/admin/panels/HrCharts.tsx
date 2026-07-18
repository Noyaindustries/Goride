"use client";

import { useEffect, useRef } from "react";
import type { AdminHrPayload } from "@/lib/admin/hr-data";
import type { AdminPeriod } from "@/lib/admin-period";
import {
  buildHrMissionBreakdown,
  filterMissionsByPeriod,
} from "@/lib/admin/hr-panel-data";

type HrChartsProps = {
  active: boolean;
  data: AdminHrPayload;
  period: AdminPeriod;
};

type ChartInstance = { destroy: () => void };

export function HrCharts({ active, data, period }: HrChartsProps) {
  const chartsRef = useRef<ChartInstance[]>([]);

  useEffect(() => {
    if (!active) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    void import("chart.js/auto").then(({ default: Chart }) => {
      Chart.defaults.color = "#6b7280";
      Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
      Chart.defaults.font.family = "'DM Sans', sans-serif";
      Chart.defaults.font.size = 11;

      const missions = filterMissionsByPeriod(data.missions, period);
      const breakdown = buildHrMissionBreakdown(missions);

      const ctxStatus = document.getElementById("chartHrMissions") as HTMLCanvasElement | null;
      if (ctxStatus && breakdown.data.some((n) => n > 0)) {
        chartsRef.current.push(
          new Chart(ctxStatus, {
            type: "doughnut",
            data: {
              labels: breakdown.labels,
              datasets: [
                {
                  data: breakdown.data,
                  backgroundColor: breakdown.colors,
                  borderColor: "#ffffff",
                  borderWidth: 2,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              cutout: "62%",
              plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 8 } } },
            },
          }),
        );
      }

      const statusOrder = ["available", "busy", "break", "offline"] as const;
      const statusLabels = ["Disponibles", "Occupés", "Pause", "Hors ligne"];
      const statusColors = ["#f59e0b", "#2563eb", "#fbbf24", "#9ca3af"];
      const statusData = statusOrder.map(
        (s) => data.chauffeurs.filter((c) => c.onlineStatus === s).length,
      );

      const ctxTeam = document.getElementById("chartHrTeam") as HTMLCanvasElement | null;
      if (ctxTeam && data.chauffeurs.length > 0) {
        chartsRef.current.push(
          new Chart(ctxTeam, {
            type: "bar",
            data: {
              labels: statusLabels,
              datasets: [
                {
                  data: statusData,
                  backgroundColor: statusColors.map((c) => `${c}33`),
                  borderColor: statusColors,
                  borderWidth: 1,
                  borderRadius: 4,
                },
              ],
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false } },
              scales: {
                x: { grid: { display: false } },
                y: { beginAtZero: true, ticks: { stepSize: 1 } },
              },
            },
          }),
        );
      }
    });

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [active, data, period]);

  return null;
}
