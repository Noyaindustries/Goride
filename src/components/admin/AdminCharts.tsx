"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminPanel } from "./admin-data";
import type { AdminChartData } from "@/lib/admin-chart-data";
import { GORIDE_BRAND, gorideAccentAlpha } from "@/lib/brand-colors";

type AdminChartsProps = {
  activePanel: AdminPanel;
  chartData: AdminChartData;
};

export function AdminCharts({ activePanel, chartData }: AdminChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    chartsRef.current.forEach((chart) => chart.destroy());
    chartsRef.current = [];

    const goldRgb = GORIDE_BRAND.accentRgb;
    Chart.defaults.color = GORIDE_BRAND.muted;
    Chart.defaults.borderColor = gorideAccentAlpha(0.12);
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const barEco = {
      bg: `rgba(${goldRgb}, 0.18)`,
      border: `rgba(${goldRgb}, 0.55)`,
    };
    const barPrem = {
      bg: `rgba(${goldRgb}, 0.42)`,
      border: `rgba(${goldRgb}, 0.95)`,
    };

    if (activePanel === "overview") {
      const ctx = document.getElementById("chartOverviewTrend") as HTMLCanvasElement | null;
      if (ctx) {
        const { labels, economique, premium } = chartData.reservations;
        const chart = new Chart(ctx, {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                label: "Économique",
                data: economique,
                backgroundColor: barEco.bg,
                borderColor: barEco.border,
                borderWidth: 1,
                borderRadius: 3,
              },
              {
                label: "Premium",
                data: premium,
                backgroundColor: "rgba(22,163,74,0.5)",
                borderColor: "rgba(22,163,74,1)",
                borderWidth: 1,
                borderRadius: 3,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, stacked: false },
              y: { grid: { color: "rgba(15,23,42,0.06)" }, beginAtZero: true, ticks: { stepSize: 1 } },
            },
          },
        });
        chartsRef.current.push(chart);
      }
    }

    if (activePanel === "dashboard") {
      const ctxRes = document.getElementById("chartReservations") as HTMLCanvasElement | null;
      if (ctxRes) {
        const { labels, economique, premium } = chartData.reservations;
        const chart = new Chart(ctxRes, {
          type: "bar",
          data: {
            labels,
            datasets: [
              {
                label: "Économique",
                data: economique,
                backgroundColor: barEco.bg,
                borderColor: barEco.border,
                borderWidth: 1,
                borderRadius: 3,
              },
              {
                label: "Premium",
                data: premium,
                backgroundColor: "rgba(22,163,74,0.5)",
                borderColor: "rgba(22,163,74,1)",
                borderWidth: 1,
                borderRadius: 3,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, stacked: false },
              y: { grid: { color: "rgba(15,23,42,0.06)" }, beginAtZero: true, ticks: { stepSize: 1 } },
            },
          },
        });
        chartsRef.current.push(chart);
      }

      const ctxDashRev = document.getElementById(
        "chartDashboardRevenue",
      ) as HTMLCanvasElement | null;
      if (ctxDashRev && chartData.revenue.data.length > 0) {
        const { labels, data } = chartData.revenue;
        const revChart = new Chart(ctxDashRev, {
          type: "line",
          data: {
            labels,
            datasets: [
              {
                label: "CA (M FCFA)",
                data,
                borderColor: "#f59e0b",
                borderWidth: 2,
                backgroundColor: (context) => {
                  const g = context.chart.ctx.createLinearGradient(0, 0, 0, 180);
                  g.addColorStop(0, `rgba(${goldRgb}, 0.28)`);
                  g.addColorStop(1, `rgba(${goldRgb}, 0)`);
                  return g;
                },
                fill: true,
                tension: 0.35,
                pointRadius: 3,
                pointBackgroundColor: "#f59e0b",
                pointHoverRadius: 5,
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
                grid: { color: "rgba(245, 158, 11, 0.08)" },
                beginAtZero: true,
                ticks: {
                  callback: (value) => `${Number(value)}M`,
                },
              },
            },
          },
        });
        chartsRef.current.push(revChart);
      }
    }

    if (activePanel === "finance") {
      const ctxRev = document.getElementById("chartRevenue") as HTMLCanvasElement | null;
      if (ctxRev) {
        const { labels, data } = chartData.revenue;
        const chart = new Chart(ctxRev, {
          type: "line",
          data: {
            labels,
            datasets: [
              {
                label: "CA (M FCFA)",
                data,
                borderColor: "#f59e0b",
                borderWidth: 2,
                backgroundColor: (context) => {
                  const g = context.chart.ctx.createLinearGradient(0, 0, 0, 180);
                  g.addColorStop(0, `rgba(${goldRgb}, 0.28)`);
                  g.addColorStop(1, `rgba(${goldRgb}, 0)`);
                  return g;
                },
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 4,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } },
              y: { grid: { color: "rgba(15,23,42,0.06)" }, beginAtZero: true },
            },
          },
        });
        chartsRef.current.push(chart);
      }

      const ctxPay = document.getElementById("chartPayments") as HTMLCanvasElement | null;
      if (ctxPay && chartData.paymentMethods.data.length > 0) {
        const chart = new Chart(ctxPay, {
          type: "doughnut",
          data: {
            labels: chartData.paymentMethods.labels,
            datasets: [
              {
                data: chartData.paymentMethods.data,
                backgroundColor: chartData.paymentMethods.colors,
                borderColor: "#ffffff",
                borderWidth: 2,
                hoverOffset: 4,
              },
            ],
          },
          options: {
            responsive: false,
            cutout: "70%",
            plugins: { legend: { display: false } },
          },
        });
        chartsRef.current.push(chart);
      }
    }

    if (activePanel === "maintenance") {
      const ctxMaint = document.getElementById("chartMaintCost") as HTMLCanvasElement | null;
      if (ctxMaint && chartData.maintenanceByCategory.data.length > 0) {
        const chart = new Chart(ctxMaint, {
          type: "bar",
          data: {
            labels: chartData.maintenanceByCategory.labels,
            datasets: [
              {
                data: chartData.maintenanceByCategory.data,
                backgroundColor: [
                  "rgba(245, 158, 11, 0.75)",
                  "rgba(245, 158, 11, 0.55)",
                  "rgba(245, 158, 11, 0.42)",
                  "rgba(245, 158, 11, 0.3)",
                  "rgba(245, 158, 11, 0.2)",
                ],
                borderRadius: 4,
                borderWidth: 0,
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
                grid: { color: "rgba(15,23,42,0.06)" },
                beginAtZero: true,
                ticks: {
                  callback: (value) => `${(Number(value) / 1_000_000).toFixed(1)}M`,
                },
              },
            },
          },
        });
        chartsRef.current.push(chart);
      }
    }

    return () => {
      chartsRef.current.forEach((chart) => chart.destroy());
      chartsRef.current = [];
    };
  }, [activePanel, chartData]);

  return null;
}
