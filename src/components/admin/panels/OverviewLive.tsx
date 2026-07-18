"use client";

import type { AdminOverviewData } from "@/lib/admin/types";
import type { AdminPanel } from "../admin-data";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { formatPrice } from "@/lib/format";
import { AdminAlertsList } from "../AdminAlertsList";
import { formatRelativeTime, timelineDotClass } from "@/lib/admin/format-ops";
import { DashboardGaugeCard } from "./DashboardOpsLive";

type OverviewLiveProps = {
  data: AdminOverviewData | null;
  loading?: boolean;
  inboxAttention?: number;
  hrPending?: number;
  onNavigate: (panel: AdminPanel) => void;
};

type ModuleCard = {
  id: string;
  panel: AdminPanel;
  label: string;
  value: string;
  hint: string;
  icon: string;
  tone: "gold" | "warning" | "danger" | "success" | "info";
};

export function OverviewLive({
  data,
  loading,
  inboxAttention = 0,
  hrPending = 0,
  onNavigate,
}: OverviewLiveProps) {
  const ops = data?.operations;
  const modules = data?.modules;
  const occupancy = ops?.occupancyRate ?? 0;
  const gaugeOffset = 188.5 - (188.5 * occupancy) / 100;

  const cards: ModuleCard[] = [
    {
      id: "pending-bookings",
      panel: "bookings",
      label: "Réservations en attente",
      value: loading ? "—" : String(ops?.pendingBookings ?? 0),
      hint: "À confirmer",
      icon: "fa-clock",
      tone: (ops?.pendingBookings ?? 0) > 0 ? "warning" : "success",
    },
    {
      id: "period-revenue",
      panel: "finance",
      label: "CA période",
      value: loading ? "—" : formatPrice(ops?.periodRevenue ?? 0, DEFAULT_CURRENCY),
      hint: `${ops?.periodBookings ?? 0} réservation(s)`,
      icon: "fa-coins",
      tone: "gold",
    },
    {
      id: "maintenance",
      panel: "maintenance",
      label: "Maintenance",
      value: loading ? "—" : String(ops?.maintenanceVehicles ?? 0),
      hint: "Véhicules indisponibles",
      icon: "fa-screwdriver-wrench",
      tone: (ops?.maintenanceVehicles ?? 0) > 0 ? "danger" : "success",
    },
    {
      id: "kyc",
      panel: "identity",
      label: "KYC à revoir",
      value: loading ? "—" : String(modules?.pendingKyc ?? 0),
      hint: "Dossiers en cours",
      icon: "fa-id-card",
      tone: (modules?.pendingKyc ?? 0) > 0 ? "warning" : "success",
    },
    {
      id: "security",
      panel: "security",
      label: "Alertes sécurité",
      value: loading ? "—" : String(modules?.openSecurityAlerts ?? 0),
      hint: "Non acquittées",
      icon: "fa-shield-halved",
      tone: (modules?.openSecurityAlerts ?? 0) > 0 ? "danger" : "success",
    },
    {
      id: "inbox",
      panel: "inbox",
      label: "Boîte de réception",
      value: loading ? "—" : String(inboxAttention),
      hint: "Messages & demandes",
      icon: "fa-inbox",
      tone: inboxAttention > 0 ? "warning" : "success",
    },
    {
      id: "hr",
      panel: "hr",
      label: "Chauffeurs à assigner",
      value: loading ? "—" : String(hrPending),
      hint: "Missions en attente",
      icon: "fa-user-tie",
      tone: hrPending > 0 ? "warning" : "success",
    },
    {
      id: "promos",
      panel: "promotions",
      label: "Campagnes actives",
      value: loading ? "—" : String(modules?.activePromos ?? 0),
      hint: "Codes promo en cours",
      icon: "fa-bullhorn",
      tone: "info",
    },
    {
      id: "cities",
      panel: "fleet",
      label: "Villes desservies",
      value: loading ? "—" : String(ops?.agencyCount ?? 0),
      hint: "Points GoRide par ville",
      icon: "fa-location-dot",
      tone: "gold",
    },
    {
      id: "fleet-available",
      panel: "fleet",
      label: "Flotte disponible",
      value: loading ? "—" : String(ops?.availableVehicles ?? 0),
      hint: `${ops?.totalVehicles ?? 0} véhicule(s) au total`,
      icon: "fa-car-side",
      tone: "success",
    },
  ];

  return (
    <>
      <div className="admin-overview-section-head">
        <h3>Modules opérationnels</h3>
        <p>Accès rapide aux zones nécessitant votre attention</p>
      </div>

      <div className="admin-module-grid" style={{ margin: "0 0 1.25rem" }}>
        {cards.map((card) => (
          <button
            key={card.id}
            type="button"
            className={`admin-module-card tone-${card.tone}`}
            onClick={() => onNavigate(card.panel)}
            aria-label={`${card.label} — ouvrir`}
          >
            <span className="admin-module-glow" aria-hidden />
            <div className="admin-module-head">
              <span className="admin-module-icon" aria-hidden>
                <i className={`fas ${card.icon}`} />
              </span>
              <span className="admin-module-arrow" aria-hidden>
                <i className="fas fa-arrow-up-right-from-square" />
              </span>
            </div>
            <div className="admin-module-value">{card.value}</div>
            <div className="admin-module-label">{card.label}</div>
            <div className="admin-module-hint">{card.hint}</div>
          </button>
        ))}
      </div>

      <div className="grid-2-1" style={{ marginBottom: "1.25rem" }}>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Activité réservations</span>
              <span className="card-sub">7 derniers jours — temps réel</span>
            </div>
            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <span className="chip">Économique</span>
              <span className="chip" style={{ borderColor: "var(--gold-border)", color: "var(--gold)" }}>
                Premium
              </span>
              <button
                type="button"
                className="card-action"
                onClick={() => onNavigate("dashboard")}
              >
                Dashboard
              </button>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartOverviewTrend" />
          </div>
        </div>

        <DashboardGaugeCard
          data={data}
          loading={loading}
          occupancy={occupancy}
          gaugeOffset={gaugeOffset}
        />
      </div>

      <div className="grid-2-1" style={{ marginBottom: "1.25rem" }}>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Fil d&apos;activité</span>
              <span className="card-sub">
                {data ? `Mis à jour ${formatRelativeTime(data.generatedAt)}` : "—"}
              </span>
            </div>
            <span className="admin-live-dot" title="Polling actif" />
          </div>
          <div className="timeline timeline-rich">
            {!data?.timeline.length && !loading ? (
              <p className="card-sub">Aucune activité récente</p>
            ) : null}
            {data?.timeline.slice(0, 8).map((item) => (
              <div className="tl-item" key={item.id}>
                <div className={`tl-dot ${timelineDotClass(item.kind)}`} />
                <div className="tl-content">
                  <span className="tl-title">{item.title}</span>
                  <span className="tl-desc">{item.description}</span>
                  <span className="tl-time">
                    <i className="fas fa-clock" aria-hidden /> {formatRelativeTime(item.at)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">
                <i
                  className="fas fa-triangle-exclamation"
                  aria-hidden
                  style={{ marginRight: 6, color: "var(--warning)" }}
                />
                Alertes opérationnelles
              </span>
              <span className="card-sub">Cliquer pour ouvrir le module concerné</span>
            </div>
            <span className={`badge ${(data?.alerts.length ?? 0) > 0 ? "danger" : "active"}`}>
              {data?.alerts.length ?? 0}
            </span>
          </div>
          <AdminAlertsList
            alerts={data?.alerts ?? []}
            rich
            limit={6}
            loading={loading}
            onNavigate={onNavigate}
          />
        </div>
      </div>
    </>
  );
}
