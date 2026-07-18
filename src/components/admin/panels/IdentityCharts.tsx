"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminIdentityRow } from "@/lib/admin/identity-panel-data";
import {
  buildIdentityDocBreakdown,
  buildIdentityScoreTrend,
  buildIdentityStatusBreakdown,
} from "@/lib/admin/identity-panel-data";

type IdentityChartsProps = {
  active: boolean;
  rows: AdminIdentityRow[];
};

export function IdentityCharts({ active, rows }: IdentityChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const status = buildIdentityStatusBreakdown(rows);
    const docs = buildIdentityDocBreakdown(rows);
    const trend = buildIdentityScoreTrend(rows);

    const ctxStatus = document.getElementById("chartIdentityStatus") as HTMLCanvasElement | null;
    if (ctxStatus && rows.length > 0) {
      chartsRef.current.push(
        new Chart(ctxStatus, {
          type: "doughnut",
          data: {
            labels: status.labels,
            datasets: [{ data: status.data, backgroundColor: status.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const ctxDoc = document.getElementById("chartIdentityDoc") as HTMLCanvasElement | null;
    if (ctxDoc && rows.length > 0) {
      chartsRef.current.push(
        new Chart(ctxDoc, {
          type: "doughnut",
          data: {
            labels: docs.labels,
            datasets: [{ data: docs.data, backgroundColor: docs.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const ctxTrend = document.getElementById("chartIdentityTrend") as HTMLCanvasElement | null;
    if (ctxTrend) {
      chartsRef.current.push(
        new Chart(ctxTrend, {
          type: "bar",
          data: {
            labels: trend.labels,
            datasets: [
              {
                label: "Soumissions",
                data: trend.data,
                backgroundColor: "rgba(245, 158, 11, 0.75)",
                borderRadius: 6,
                borderSkipped: false,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false } },
              y: { beginAtZero: true, ticks: { precision: 0 } },
            },
          },
        }),
      );
    }

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [active, rows]);

  return null;
}
