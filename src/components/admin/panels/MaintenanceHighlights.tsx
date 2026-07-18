"use client";

import type { AdminMaintenanceData, MaintenanceWorkOrderRow, RevisionTrackingRow } from "@/lib/admin/types";
import { URGENCY_LABELS, WORK_ORDER_STATUS_LABELS } from "@/lib/admin/maintenance-panel-data";
import { formatDate } from "@/lib/format";

type MaintenanceHighlightsProps = {
  urgent: RevisionTrackingRow[];
  soon: RevisionTrackingRow[];
  upcoming: MaintenanceWorkOrderRow[];
  lowStock: AdminMaintenanceData["parts"];
  onPlanRevision: (row: RevisionTrackingRow) => void;
  onFocusWorkOrder: (id: string) => void;
};

function urgencyBadgeClass(urgency: RevisionTrackingRow["urgency"]) {
  if (urgency === "overdue" || urgency === "immobilized") return "danger";
  if (urgency === "soon") return "pending";
  return "active";
}

export function MaintenanceHighlights({
  urgent,
  soon,
  upcoming,
  lowStock,
  onPlanRevision,
  onFocusWorkOrder,
}: MaintenanceHighlightsProps) {
  if (!urgent.length && !soon.length && !upcoming.length && !lowStock.length) return null;

  return (
    <section className="admin-maint-highlights">
      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Révisions urgentes</span>
            <span className="card-sub">Retard ou immobilisation</span>
          </div>
          <span className="badge danger">{urgent.length}</span>
        </header>
        {urgent.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Parc à jour</p>
        ) : (
          <ul className="admin-maint-mini-list">
            {urgent.map((r) => (
              <li key={r.vehicleId} className="admin-maint-mini">
                <button type="button" className="admin-maint-mini__main" onClick={() => onPlanRevision(r)}>
                  <span className="bold">{r.licensePlate}</span>
                  <span className="card-sub">{r.label}</span>
                </button>
                <span className={`badge ${urgencyBadgeClass(r.urgency)}`}>{URGENCY_LABELS[r.urgency]}</span>
                <span className="admin-maint-mini__meta">
                  {r.mileage.toLocaleString("fr-FR")} km
                  {r.kmOverdue != null ? ` · +${r.kmOverdue.toLocaleString("fr-FR")} km` : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Révisions à planifier</span>
            <span className="card-sub">Échéance sous 5 000 km</span>
          </div>
          <span className="badge pending">{soon.length}</span>
        </header>
        {soon.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune échéance proche</p>
        ) : (
          <ul className="admin-maint-mini-list">
            {soon.map((r) => (
              <li key={r.vehicleId} className="admin-maint-mini">
                <button type="button" className="admin-maint-mini__main" onClick={() => onPlanRevision(r)}>
                  <span className="bold">{r.licensePlate}</span>
                  <span className="card-sub">{r.label}</span>
                </button>
                <span className="badge pending">{URGENCY_LABELS[r.urgency]}</span>
                <span className="admin-maint-mini__meta">
                  {r.nextServiceKm != null
                    ? `Dans ${(r.nextServiceKm - r.mileage).toLocaleString("fr-FR")} km`
                    : "—"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Planning 7 jours</span>
            <span className="card-sub">Interventions à venir</span>
          </div>
          <span className="badge active">{upcoming.length}</span>
        </header>
        {upcoming.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune intervention planifiée</p>
        ) : (
          <ul className="admin-maint-mini-list">
            {upcoming.map((wo) => (
              <li key={wo.id} className="admin-maint-mini">
                <button type="button" className="admin-maint-mini__main" onClick={() => onFocusWorkOrder(wo.id)}>
                  <span className="bold">{wo.title}</span>
                  <span className="card-sub">
                    {wo.vehicleLabel} · {wo.licensePlate}
                  </span>
                </button>
                <span className="admin-maint-mini__meta">{formatDate(wo.scheduledAt)}</span>
                <span className="badge pending">{WORK_ORDER_STATUS_LABELS[wo.status] ?? wo.status}</span>
              </li>
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Stock critique</span>
            <span className="card-sub">Sous seuil minimum</span>
          </div>
          <span className="badge warning">{lowStock.length}</span>
        </header>
        {lowStock.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Stocks suffisants</p>
        ) : (
          <ul className="admin-maint-mini-list">
            {lowStock.map((p) => (
              <li key={p.id} className="admin-maint-mini">
                <div className="admin-maint-mini__main">
                  <span className="bold">{p.label}</span>
                  <span className="card-sub">{p.sku ?? "—"}</span>
                </div>
                <span className="admin-maint-mini__meta">
                  {p.quantity} / {p.minQuantity} unités
                </span>
                <span className="badge danger">Faible</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
