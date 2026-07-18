"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminPromoCampaignRow } from "../admin-types";
import {
  buildPromoKindBreakdown,
  buildPromoStatusBreakdown,
  buildPromoTopRedemptions,
} from "@/lib/admin/promotions-panel-data";

type PromotionsChartsProps = {
  active: boolean;
  campaigns: AdminPromoCampaignRow[];
};

export function PromotionsCharts({ active, campaigns }: PromotionsChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const kinds = buildPromoKindBreakdown(campaigns);
    const status = buildPromoStatusBreakdown(campaigns);
    const top = buildPromoTopRedemptions(campaigns);

    const ctxKind = document.getElementById("chartPromoKind") as HTMLCanvasElement | null;
    if (ctxKind && kinds.data.some((n) => n > 0)) {
      chartsRef.current.push(
        new Chart(ctxKind, {
          type: "doughnut",
          data: {
            labels: kinds.labels,
            datasets: [{ data: kinds.data, backgroundColor: kinds.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const ctxStatus = document.getElementById("chartPromoStatus") as HTMLCanvasElement | null;
    if (ctxStatus && campaigns.length > 0) {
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

    const ctxTop = document.getElementById("chartPromoRedemptions") as HTMLCanvasElement | null;
    if (ctxTop && top.labels.length > 0) {
      chartsRef.current.push(
        new Chart(ctxTop, {
          type: "bar",
          data: {
            labels: top.labels,
            datasets: [
              {
                label: "Utilisations",
                data: top.data,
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
  }, [active, campaigns]);

  return null;
}
