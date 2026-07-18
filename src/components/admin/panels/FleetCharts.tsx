"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminFleetRow } from "../admin-types";
import {
  buildFleetCategoryBreakdown,
  buildFleetStatusBreakdown,
} from "@/lib/admin/fleet-panel-data";

type FleetChartsProps = {
  active: boolean;
  fleet: AdminFleetRow[];
};

export function FleetCharts({ active, fleet }: FleetChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active || fleet.length === 0) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const status = buildFleetStatusBreakdown(fleet);
    const categories = buildFleetCategoryBreakdown(fleet);

    const ctxStatus = document.getElementById("chartFleetStatus") as HTMLCanvasElement | null;
    if (ctxStatus) {
      chartsRef.current.push(
        new Chart(ctxStatus, {
          type: "doughnut",
          data: {
            labels: status.labels,
            datasets: [
              {
                data: status.data,
                backgroundColor: status.colors,
                borderWidth: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } },
            },
          },
        }),
      );
    }

    const ctxCategory = document.getElementById("chartFleetCategory") as HTMLCanvasElement | null;
    if (ctxCategory) {
      chartsRef.current.push(
        new Chart(ctxCategory, {
          type: "bar",
          data: {
            labels: categories.labels,
            datasets: [
              {
                label: "Véhicules",
                data: categories.data,
                backgroundColor: "rgba(245,158,11,0.75)",
                borderRadius: 6,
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

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [active, fleet]);

  return null;
}
