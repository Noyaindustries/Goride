import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import type { AdminPanel, KpiCard } from "../admin-data";
import type { AdminDashboardData } from "@/lib/admin/types";
import { formatRelativeTime } from "@/lib/admin/format-ops";
import { operationalHealth } from "@/lib/admin/dashboard-panel-data";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";
import { DashboardFleetStrip } from "./DashboardFleetStrip";
import { DashboardOpsModules } from "./DashboardOpsModules";
import { DashboardGaugeCard, DashboardOpsLive } from "./DashboardOpsLive";
import { DashboardCharts } from "./DashboardCharts";
import { DashboardHighlights } from "./DashboardHighlights";

type DashboardPanelProps = {
  active: boolean;
  kpis: KpiCard[];
  data: AdminDashboardData | null;
  period: AdminPeriod;
  loading?: boolean;
  inboxAttention?: number;
  hrPending?: number;
  onRefresh?: () => void;
  onNavigate?: (panel: AdminPanel) => void;
};

export function DashboardPanel({
  active,
  kpis,
  data,
  period,
  loading,
  inboxAttention = 0,
  hrPending = 0,
  onRefresh,
  onNavigate,
}: DashboardPanelProps) {
  const occupancy = data?.operations.occupancyRate ?? 0;
  const gaugeOffset = 188.5 - (188.5 * occupancy) / 100;
  const alertCount = data?.alerts.length ?? 0;
  const periodText = periodLabel(period);
  const health = operationalHealth(data, inboxAttention, hrPending);
  const healthWarn =
    health.tone !== "ok" ||
    (data?.operations.pendingBookings ?? 0) > 0 ||
    (data?.operations.maintenanceVehicles ?? 0) > 0;

  return (
    <AdminPanelShell
      active={active}
      id="panel-dashboard"
      tag="Administration"
      icon="fa-chart-line"
      title="Dashboard opérationnel"
      subtitle={
        data
          ? `${data.operations.periodBookings} réservation(s) · occupation ${occupancy}% · ${periodText}`
          : periodText
      }
      actions={
        <button
          type="button"
          className="btn btn-outline"
          onClick={onRefresh}
          disabled={loading}
        >
          <i className="fas fa-rotate" aria-hidden /> Actualiser
        </button>
      }
    >
      <DashboardCharts active={active} data={data} />

      <div className={`admin-welcome-banner admin-dashboard-banner${healthWarn ? " admin-dashboard-banner--warn" : ""}`}>
        <div className="admin-welcome-text">
          <h2>Centre de pilotage GoRide</h2>
          <p>
            {data
              ? `Mis à jour ${formatRelativeTime(data.generatedAt)} · actualisation 30 s`
              : "Chargement des indicateurs opérationnels…"}
          </p>
          <span className={`admin-health-pill admin-health-pill--${health.tone}`}>{health.label}</span>
        </div>
        <div className="admin-welcome-alerts">
          {(data?.operations.pendingBookings ?? 0) > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => onNavigate?.("bookings")}
            >
              {data?.operations.pendingBookings} réservation(s) à valider
            </button>
          ) : null}
          {(data?.operations.maintenanceVehicles ?? 0) > 0 ? (
            <button
              type="button"
              className="admin-alert-pill danger"
              onClick={() => onNavigate?.("maintenance")}
            >
              {data?.operations.maintenanceVehicles} en maintenance
            </button>
          ) : null}
          {inboxAttention > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => onNavigate?.("inbox")}
            >
              {inboxAttention} message(s) inbox
            </button>
          ) : null}
          {hrPending > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => onNavigate?.("hr")}
            >
              {hrPending} chauffeur(s) à assigner
            </button>
          ) : null}
        </div>
      </div>

      <DashboardOpsModules
        data={data}
        loading={loading}
        inboxAttention={inboxAttention}
        hrPending={hrPending}
        onNavigate={onNavigate ?? (() => undefined)}
      />

      <DashboardHighlights data={data} loading={loading} onNavigate={onNavigate} />

      <AdminKpiGrid items={kpis} className="admin-dashboard-kpis" />

      <DashboardFleetStrip
        fleet={data?.fleetByStatus}
        total={data?.operations.totalVehicles ?? 0}
        loading={loading}
        onOpenFleet={onNavigate ? () => onNavigate("fleet") : undefined}
      />

      <div className="grid-2-1 admin-dashboard-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Activité des réservations</span>
              <span className="card-sub">{periodText} · 7 derniers jours</span>
            </div>
            <div className="admin-dashboard-chart-legend">
              <span className="chip">Économique</span>
              <span className="chip chip-gold">Premium</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartReservations" />
          </div>
        </div>

        <DashboardGaugeCard
          data={data}
          loading={loading}
          occupancy={occupancy}
          gaugeOffset={gaugeOffset}
        />
      </div>

      <div className="grid-2-1 admin-dashboard-charts" style={{ marginTop: "1.25rem" }}>
        <div className="card card-lg card-elevated">
          <RevenueChartHeader periodText={periodText} />
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartDashboardRevenue" />
          </div>
        </div>

        <div className="card card-elevated admin-dashboard-summary">
          <div className="card-header">
            <div>
              <span className="card-title">Synthèse période</span>
              <span className="card-sub">{periodText}</span>
            </div>
          </div>
          <ul className="admin-dashboard-summary-list">
            <SummaryRow
              label="Villes actives"
              value={loading ? "—" : String(data?.operations.agencyCount ?? 0)}
            />
            <SummaryRow
              label="Véhicules disponibles"
              value={
                loading
                  ? "—"
                  : `${data?.operations.availableVehicles ?? 0} / ${data?.operations.totalVehicles ?? 0}`
              }
            />
            <SummaryRow
              label="Réservations période"
              value={loading ? "—" : String(data?.operations.periodBookings ?? 0)}
            />
            <SummaryRow
              label="En attente de validation"
              value={loading ? "—" : String(data?.operations.pendingBookings ?? 0)}
              highlight={(data?.operations.pendingBookings ?? 0) > 0}
            />
            <SummaryRow
              label="Alertes ouvertes"
              value={loading ? "—" : String(alertCount)}
              highlight={alertCount > 0}
            />
          </ul>
        </div>
      </div>

      <DashboardOpsLive
        data={data}
        loading={loading}
        alertCount={alertCount}
        onNavigate={onNavigate}
      />
    </AdminPanelShell>
  );
}

function RevenueChartHeader({ periodText }: { periodText: string }) {
  return (
    <div className="card-header">
      <div>
        <span className="card-title">Encaissements</span>
        <span className="card-sub">{periodText} · millions FCFA / jour</span>
      </div>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <li className={highlight ? "is-warn" : undefined}>
      <span>{label}</span>
      <strong>{value}</strong>
    </li>
  );
}
