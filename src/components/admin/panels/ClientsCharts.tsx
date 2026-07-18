"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminUserRow } from "../admin-types";
import {
  buildClientsIdentityBreakdown,
  buildClientsRoleBreakdown,
  buildClientsSignupTrend,
} from "@/lib/admin/clients-panel-data";

type ClientsChartsProps = {
  active: boolean;
  users: AdminUserRow[];
};

export function ClientsCharts({ active, users }: ClientsChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = "#6b7280";
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const identity = buildClientsIdentityBreakdown(users);
    const roles = buildClientsRoleBreakdown(users);
    const signups = buildClientsSignupTrend(users);

    const ctxIdentity = document.getElementById("chartClientsIdentity") as HTMLCanvasElement | null;
    if (ctxIdentity) {
      chartsRef.current.push(
        new Chart(ctxIdentity, {
          type: "doughnut",
          data: {
            labels: identity.labels,
            datasets: [{ data: identity.data, backgroundColor: identity.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const ctxRole = document.getElementById("chartClientsRole") as HTMLCanvasElement | null;
    if (ctxRole) {
      chartsRef.current.push(
        new Chart(ctxRole, {
          type: "doughnut",
          data: {
            labels: roles.labels,
            datasets: [{ data: roles.data, backgroundColor: roles.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const ctxSignups = document.getElementById("chartClientsSignups") as HTMLCanvasElement | null;
    if (ctxSignups) {
      chartsRef.current.push(
        new Chart(ctxSignups, {
          type: "line",
          data: {
            labels: signups.labels,
            datasets: [
              {
                label: "Inscriptions",
                data: signups.data,
                borderColor: "#f59e0b",
                backgroundColor: "rgba(245,158,11,0.12)",
                fill: true,
                tension: 0.35,
                pointRadius: 2,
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
  }, [active, users]);

  return null;
}
