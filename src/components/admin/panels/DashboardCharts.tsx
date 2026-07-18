"use client";

import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import type { AdminDashboardData } from "@/lib/admin/types";
import {
  buildAlertSeverityChart,
  buildDashboardFleetChart,
} from "@/lib/admin/dashboard-panel-data";
import { GORIDE_BRAND } from "@/lib/brand-colors";

type DashboardChartsProps = {
  active: boolean;
  data: AdminDashboardData | null;
};

export function DashboardCharts({ active, data }: DashboardChartsProps) {
  const chartsRef = useRef<Chart[]>([]);

  useEffect(() => {
    if (!active || !data) return;

    chartsRef.current.forEach((c) => c.destroy());
    chartsRef.current = [];

    Chart.defaults.color = GORIDE_BRAND.muted;
    Chart.defaults.borderColor = "rgba(15,23,42,0.08)";
    Chart.defaults.font.family = "'DM Sans', sans-serif";
    Chart.defaults.font.size = 11;

    const fleet = buildDashboardFleetChart(data.fleetByStatus);
    const ctxFleet = document.getElementById("chartDashboardFleet") as HTMLCanvasElement | null;
    if (ctxFleet && fleet.data.some((n) => n > 0)) {
      chartsRef.current.push(
        new Chart(ctxFleet, {
          type: "doughnut",
          data: {
            labels: fleet.labels,
            datasets: [{ data: fleet.data, backgroundColor: fleet.colors, borderWidth: 0 }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: "bottom", labels: { boxWidth: 10, padding: 10 } } },
          },
        }),
      );
    }

    const alerts = buildAlertSeverityChart(data.alerts);
    const ctxAlerts = document.getElementById("chartDashboardAlerts") as HTMLCanvasElement | null;
    if (ctxAlerts && alerts.data.some((n) => n > 0)) {
      chartsRef.current.push(
        new Chart(ctxAlerts, {
          type: "doughnut",
          data: {
            labels: alerts.labels,
            datasets: [{ data: alerts.data, backgroundColor: alerts.colors, borderWidth: 0 }],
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
  }, [active, data]);

  if (!active) return null;

  return (
    <section className="admin-dashboard-charts admin-dashboard-charts--top">
      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Répartition flotte</span>
            <span className="card-sub">Statuts véhicules en temps réel</span>
          </div>
        </div>
        <div className="chart-wrap chart-wrap--compact">
          <canvas id="chartDashboardFleet" />
        </div>
      </div>
      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Alertes par gravité</span>
            <span className="card-sub">{data?.alerts.length ?? 0} notification(s)</span>
          </div>
        </div>
        <div className="chart-wrap chart-wrap--compact">
          <canvas id="chartDashboardAlerts" />
        </div>
      </div>
    </section>
  );
}
