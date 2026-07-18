"use client";

import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { bookingStatusBadgeClass } from "../admin-kpis";
import type { AdminPanel, KpiCard } from "../admin-data";
import type { AdminBookingRow, AdminFleetRow, AdminStats } from "../admin-types";
import type { AdminOverviewData } from "@/lib/admin/types";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { formatRelativeTime } from "@/lib/admin/format-ops";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";
import { OverviewLive } from "./OverviewLive";
import { OverviewFleetSnapshot } from "./OverviewFleetSnapshot";
import { OverviewAgenciesPreview } from "./OverviewAgenciesPreview";

type OverviewPanelProps = {
  active: boolean;
  kpis: KpiCard[];
  stats: AdminStats | null;
  bookings: AdminBookingRow[];
  fleet: AdminFleetRow[];
  period: AdminPeriod;
  overview: AdminOverviewData | null;
  overviewLoading?: boolean;
  inboxAttention?: number;
  hrPending?: number;
  onNavigate: (panel: AdminPanel) => void;
  onRefresh?: () => void;
  onAddVehicle?: () => void;
};

const QUICK_LINKS: { panel: AdminPanel; label: string; icon: string }[] = [
  { panel: "dashboard", label: "Dashboard", icon: "fa-chart-line" },
  { panel: "bookings", label: "Réservations", icon: "fa-calendar-check" },
  { panel: "fleet", label: "Flotte", icon: "fa-car-side" },
  { panel: "finance", label: "Finances", icon: "fa-coins" },
  { panel: "maintenance", label: "Maintenance", icon: "fa-screwdriver-wrench" },
  { panel: "clients", label: "Clients", icon: "fa-users" },
  { panel: "marketplace", label: "Marketplace", icon: "fa-chart-simple" },
  { panel: "inbox", label: "Boîte de réception", icon: "fa-inbox" },
  { panel: "hr", label: "Chauffeurs", icon: "fa-user-tie" },
];

function operationalHealth(
  stats: AdminStats | null,
  overview: AdminOverviewData | null,
  inboxAttention: number,
  hrPending: number,
): { label: string; tone: "ok" | "warn" | "danger" } {
  const alerts = overview?.alerts.length ?? 0;
  const pending = overview?.operations.pendingBookings ?? stats?.pendingBookings ?? 0;
  const maintenance = overview?.operations.maintenanceVehicles ?? stats?.maintenanceVehicles ?? 0;
  const score =
    alerts * 3 +
    pending * 2 +
    maintenance * 2 +
    inboxAttention +
    hrPending +
    (overview?.modules.openSecurityAlerts ?? 0) * 2;

  if (score >= 8) return { label: "Attention requise", tone: "danger" };
  if (score >= 3) return { label: "Surveillance active", tone: "warn" };
  return { label: "Opérations stables", tone: "ok" };
}

export function OverviewPanel({
  active,
  kpis,
  stats,
  bookings,
  fleet,
  period,
  overview,
  overviewLoading,
  inboxAttention = 0,
  hrPending = 0,
  onNavigate,
  onRefresh,
  onAddVehicle,
}: OverviewPanelProps) {
  const recent = bookings.slice(0, 6);
  const pending = stats?.pendingBookings ?? 0;
  const maintenance = stats?.maintenanceVehicles ?? 0;
  const health = operationalHealth(stats, overview, inboxAttention, hrPending);
  const occupancy = overview?.operations.occupancyRate ?? stats?.occupancyRate;

  return (
    <AdminPanelShell
      active={active}
      id="panel-overview"
      tag="Principal"
      icon="fa-gauge-high"
      title="Vue d'ensemble"
      subtitle={
        overview
          ? `Mis à jour ${formatRelativeTime(overview.generatedAt)} · actualisation 30 s`
          : "Indicateurs clés et activité récente"
      }
      actions={
        onRefresh ? (
          <button
            type="button"
            className="btn btn-outline"
            onClick={onRefresh}
            disabled={overviewLoading}
          >
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
        ) : undefined
      }
    >
      <div className="admin-welcome-banner">
        <div className="admin-welcome-text">
          <h2>Bienvenue sur l&apos;administration GoRide</h2>
          <p>
            Période : <strong>{periodLabel(period)}</strong>
            {stats
              ? ` · ${stats.periodBookings} réservation(s) · occupation ${stats.occupancyRate}%`
              : ""}
          </p>
          <span className={`admin-health-pill admin-health-pill--${health.tone}`}>
            {health.label}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {pending > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => onNavigate("bookings")}
            >
              {pending} réservation(s) en attente
            </button>
          ) : null}
          {maintenance > 0 ? (
            <button
              type="button"
              className="admin-alert-pill danger"
              onClick={() => onNavigate("maintenance")}
            >
              {maintenance} véhicule(s) en maintenance
            </button>
          ) : (
            <span className="admin-alert-pill ok">Flotte opérationnelle</span>
          )}
          {inboxAttention > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => onNavigate("inbox")}
            >
              {inboxAttention} message(s) à traiter
            </button>
          ) : null}
          {hrPending > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => onNavigate("hr")}
            >
              {hrPending} chauffeur(s) à assigner
            </button>
          ) : null}
          {onAddVehicle ? (
            <button type="button" className="admin-alert-pill admin-alert-pill--action" onClick={onAddVehicle}>
              <i className="fas fa-plus" aria-hidden /> Ajouter un véhicule
            </button>
          ) : null}
        </div>
      </div>

      <div className="admin-quick-links">
        {QUICK_LINKS.map((link) => (
          <button
            key={link.panel}
            type="button"
            className="admin-quick-link"
            onClick={() => onNavigate(link.panel)}
          >
            <span className="admin-quick-link-icon" aria-hidden>
              <i className={`fas ${link.icon}`} />
            </span>
            <span>{link.label}</span>
            <span className="admin-quick-link-chevron" aria-hidden>
              <i className="fas fa-chevron-right" />
            </span>
          </button>
        ))}
      </div>

      <AdminKpiGrid items={kpis} />

      <OverviewLive
        data={overview}
        loading={overviewLoading}
        inboxAttention={inboxAttention}
        hrPending={hrPending}
        onNavigate={onNavigate}
      />

      <OverviewAgenciesPreview
        agencies={overview?.agencies ?? []}
        loading={overviewLoading}
        onOpenDashboard={() => onNavigate("dashboard")}
      />

      <div className="grid-2 mt-5">
        <div className="card card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Réservations récentes</span>
              <span className="card-sub">{recent.length} dernières entrées</span>
            </div>
            <button type="button" className="card-action" onClick={() => onNavigate("bookings")}>
              Tout voir
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Véhicule</th>
                  <th>Ville</th>
                  <th>Statut</th>
                  <th>Montant</th>
                </tr>
              </thead>
              <tbody>
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={5}>Aucune réservation</td>
                  </tr>
                ) : (
                  recent.map((b) => (
                    <tr key={b.id}>
                      <td className="bold">{b.customerName}</td>
                      <td>{b.vehicleLabel}</td>
                      <td>{b.agencyCity}</td>
                      <td>
                        <span className={`badge ${bookingStatusBadgeClass(b.status)}`}>
                          {b.status.replace("_", " ")}
                        </span>
                      </td>
                      <td>{formatPrice(b.totalPrice, DEFAULT_CURRENCY)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <OverviewFleetSnapshot
          fleet={fleet}
          occupancyRate={occupancy}
          onOpenFleet={() => onNavigate("fleet")}
        />
      </div>
    </AdminPanelShell>
  );
}

