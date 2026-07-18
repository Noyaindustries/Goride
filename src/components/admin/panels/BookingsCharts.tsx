"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminBookingRow } from "../admin-types";
import type { AdminPeriod } from "@/lib/admin-period";
import {
  buildBookingsStatusBreakdown,
  buildBookingsTrend,
  filterBookingsByPeriod,
} from "@/lib/admin/bookings-panel-data";

type BookingsChartsProps = {
  active: boolean;
  bookings: AdminBookingRow[];
  period: AdminPeriod;
};

export function BookingsCharts({ active, bookings, period }: BookingsChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const scoped = filterBookingsByPeriod(bookings, period);
    const trend = buildBookingsTrend(bookings, period);
    const status = buildBookingsStatusBreakdown(scoped);

    const ctxTrend = document.getElementById("chartBookingsTrend") as HTMLCanvasElement | null;
    if (ctxTrend) {
      chartsRef.current.push(
        new Chart(ctxTrend, {
          type: "line",
          data: {
            labels: trend.labels,
            datasets: [
              {
                label: "Créées",
                data: trend.created,
                borderColor: "#f59e0b",
                backgroundColor: "rgba(22,163,74,0.12)",
                fill: true,
                tension: 0.35,
                pointRadius: 2,
              },
              {
                label: "Départs",
                data: trend.confirmed,
                borderColor: "#2563eb",
                backgroundColor: "transparent",
                tension: 0.35,
                pointRadius: 2,
                borderDash: [4, 3],
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: { position: "bottom", labels: { boxWidth: 10, padding: 12 } },
            },
            scales: {
              x: { grid: { display: false } },
              y: { beginAtZero: true, ticks: { stepSize: 1 } },
            },
          },
        }),
      );
    }

    const ctxStatus = document.getElementById("chartBookingsStatus") as HTMLCanvasElement | null;
    if (ctxStatus && status.data.some((n) => n > 0)) {
      chartsRef.current.push(
        new Chart(ctxStatus, {
          type: "doughnut",
          data: {
            labels: status.labels,
            datasets: [
              {
                data: status.data,
                backgroundColor: status.colors,
                borderColor: "#ffffff",
                borderWidth: 2,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            cutout: "62%",
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    return () => {
      chartsRef.current.forEach((c) => c.destroy());
      chartsRef.current = [];
    };
  }, [active, bookings, period]);

  return null;
}
