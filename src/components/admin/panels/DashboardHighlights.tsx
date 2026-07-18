"use client";

import type { AdminAlert, AdminDashboardData } from "@/lib/admin/types";
import type { AdminPanel } from "../admin-data";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { formatRelativeTime } from "@/lib/admin/format-ops";
import {
  alertSeverityBadge,
  getPriorityAlerts,
  getRecentTimeline,
  getTopAgenciesByRevenue,
} from "@/lib/admin/dashboard-panel-data";

type DashboardHighlightsProps = {
  data: AdminDashboardData | null;
  loading?: boolean;
  onNavigate?: (panel: AdminPanel) => void;
};

export function DashboardHighlights({
  data,
  loading,
  onNavigate,
}: DashboardHighlightsProps) {
  const alerts = getPriorityAlerts(data?.alerts ?? []);
  const timeline = getRecentTimeline(data?.timeline ?? []);
  const agencies = getTopAgenciesByRevenue(data?.agencies ?? []);
  const pending = data?.operations.pendingBookings ?? 0;
  const maintenance = data?.operations.maintenanceVehicles ?? 0;

  if (!alerts.length && !timeline.length && !agencies.length && !pending && !maintenance) {
    return null;
  }

  return (
    <section className="admin-dashboard-highlights">
      <article className="card card-elevated admin-dash-card admin-dash-card--danger">
        <header className="card-header admin-dash-card__header">
          <span className="admin-dash-card__icon admin-dash-card__icon--danger" aria-hidden>
            <i className="fas fa-triangle-exclamation" />
          </span>
          <div>
            <span className="card-title">Alertes prioritaires</span>
            <span className="card-sub">Actions recommandées</span>
          </div>
          <span className={`badge ${(data?.alerts.length ?? 0) > 0 ? "danger" : "active"}`}>
            {data?.alerts.length ?? 0}
          </span>
        </header>
        {alerts.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune alerte ouverte</p>
        ) : (
          <ul className="admin-dashboard-mini-list">
            {alerts.map((alert) => (
              <AlertMini key={alert.id} alert={alert} onNavigate={onNavigate} />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated admin-dash-card admin-dash-card--info">
        <header className="card-header admin-dash-card__header">
          <span className="admin-dash-card__icon admin-dash-card__icon--info" aria-hidden>
            <i className="fas fa-clock-rotate-left" />
          </span>
          <div>
            <span className="card-title">Activité récente</span>
            <span className="card-sub">Dernières opérations</span>
          </div>
        </header>
        {timeline.length === 0 ? (
          <p className="card-sub admin-bookings-empty">
            {loading ? "Chargement…" : "Aucune activité"}
          </p>
        ) : (
          <ul className="admin-dashboard-mini-list">
            {timeline.map((item) => (
              <li key={item.id} className="admin-dashboard-mini">
                <div className="admin-dashboard-mini__main">
                  <span className="bold">{item.title}</span>
                  <span className="card-sub">{item.description}</span>
                </div>
                <span className="admin-dashboard-mini__meta">{formatRelativeTime(item.at)}</span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated admin-dash-card admin-dash-card--gold">
        <header className="card-header admin-dash-card__header">
          <span className="admin-dash-card__icon admin-dash-card__icon--gold" aria-hidden>
            <i className="fas fa-building" />
          </span>
          <div>
            <span className="card-title">Top agences</span>
            <span className="card-sub">CA période</span>
          </div>
        </header>
        {agencies.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune agence</p>
        ) : (
          <ul className="admin-dashboard-mini-list">
            {agencies.map((agency) => (
              <li key={agency.id} className="admin-dashboard-mini">
                <div className="admin-dashboard-mini__main">
                  <span className="bold">{agency.name}</span>
                  <span className="card-sub">{agency.city}</span>
                </div>
                <span className="admin-dashboard-mini__amount">
                  {formatPrice(agency.revenue, DEFAULT_CURRENCY)}
                </span>
                <span className="admin-dashboard-mini__meta">{agency.occupancyRate}% occ.</span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated admin-dash-card admin-dash-card--warning">
        <header className="card-header admin-dash-card__header">
          <span className="admin-dash-card__icon admin-dash-card__icon--warning" aria-hidden>
            <i className="fas fa-list-check" />
          </span>
          <div>
            <span className="card-title">À traiter</span>
            <span className="card-sub">Raccourcis opérationnels</span>
          </div>
        </header>
        <ul className="admin-dashboard-mini-list admin-dashboard-mini-list--actions">
          <li className="admin-dashboard-mini">
            <button
              type="button"
              className="admin-dashboard-mini__main"
              onClick={() => onNavigate?.("bookings")}
              disabled={!onNavigate}
            >
              <span className="bold">Réservations en attente</span>
              <span className="card-sub">Validation avant paiement</span>
            </button>
            <span className={`badge ${pending > 0 ? "pending" : "active"}`}>{pending}</span>
          </li>
          <li className="admin-dashboard-mini">
            <button
              type="button"
              className="admin-dashboard-mini__main"
              onClick={() => onNavigate?.("maintenance")}
              disabled={!onNavigate}
            >
              <span className="bold">Véhicules en maintenance</span>
              <span className="card-sub">Indisponibles à la location</span>
            </button>
            <span className={`badge ${maintenance > 0 ? "danger" : "active"}`}>{maintenance}</span>
          </li>
          <li className="admin-dashboard-mini">
            <button
              type="button"
              className="admin-dashboard-mini__main"
              onClick={() => onNavigate?.("finance")}
              disabled={!onNavigate}
            >
              <span className="bold">CA période</span>
              <span className="card-sub">{data?.operations.periodBookings ?? 0} réservation(s)</span>
            </button>
            <span className="admin-dashboard-mini__amount">
              {loading
                ? "—"
                : formatPrice(data?.operations.periodRevenue ?? 0, DEFAULT_CURRENCY)}
            </span>
          </li>
        </ul>
      </article>
    </section>
  );
}

function AlertMini({
  alert,
  onNavigate,
}: {
  alert: AdminAlert;
  onNavigate?: (panel: AdminPanel) => void;
}) {
  const panelFromHref = (href?: string): AdminPanel | null => {
    if (!href) return null;
    if (href.includes("bookings")) return "bookings";
    if (href.includes("maintenance")) return "maintenance";
    if (href.includes("finance")) return "finance";
    if (href.includes("inbox")) return "inbox";
    if (href.includes("identity")) return "identity";
    return null;
  };

  const panel = panelFromHref(alert.href);

  return (
    <li className="admin-dashboard-mini">
      <button
        type="button"
        className="admin-dashboard-mini__main"
        onClick={() => panel && onNavigate?.(panel)}
        disabled={!panel || !onNavigate}
      >
        <span className="bold">{alert.title}</span>
        <span className="card-sub">{alert.description}</span>
      </button>
      <span className={`badge ${alertSeverityBadge(alert.severity)}`}>{alert.severity}</span>
    </li>
  );
}
