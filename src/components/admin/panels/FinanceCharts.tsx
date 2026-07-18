"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminPaymentRow } from "../admin-types";
import type { AdminFinanceData } from "@/lib/admin/types";
import {
  buildFinanceStatusBreakdown,
  buildFinanceTreasuryBars,
} from "@/lib/admin/finance-panel-data";

type FinanceChartsProps = {
  active: boolean;
  payments: AdminPaymentRow[];
  finance: AdminFinanceData | null;
};

export function FinanceCharts({ active, payments, finance }: FinanceChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const status = buildFinanceStatusBreakdown(payments);
    const treasury = buildFinanceTreasuryBars(finance);

    const ctxStatus = document.getElementById("chartFinanceStatus") as HTMLCanvasElement | null;
    if (ctxStatus && payments.length > 0) {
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

    const ctxTreasury = document.getElementById("chartFinanceTreasury") as HTMLCanvasElement | null;
    if (ctxTreasury && treasury.data.some((n) => n > 0)) {
      chartsRef.current.push(
        new Chart(ctxTreasury, {
          type: "bar",
          data: {
            labels: treasury.labels,
            datasets: [
              {
                label: "FCFA",
                data: treasury.data,
                backgroundColor: treasury.colors,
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
              y: {
                beginAtZero: true,
                ticks: {
                  callback: (v) =>
                    typeof v === "number" && v >= 1_000_000
                      ? `${(v / 1_000_000).toFixed(1)}M`
                      : typeof v === "number" && v >= 1000
                        ? `${Math.round(v / 1000)}k`
                        : String(v),
                },
              },
            },
          },
        }),
      );
    }

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [active, payments, finance]);

  return null;
}
