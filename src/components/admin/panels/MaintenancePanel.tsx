"use client";

import { useMemo, useRef, useState } from "react";
import { VehicleConditionFleetTable } from "../VehicleConditionFleetTable";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import type { KpiCard } from "../admin-data";
import type { AdminFleetRow } from "../admin-types";
import type { AdminMaintenanceData } from "@/lib/admin/types";
import { formatAdminFinancePrice } from "@/lib/admin/finance-currency";
import { formatDate } from "@/lib/format";
import { notifyApiResponse } from "@/lib/action-feedback";
import {
  buildWorkOrderPayload,
  emptyWorkOrderForm,
  workOrderFormFromRevision,
  WORK_ORDER_TYPE_LABELS,
  type WorkOrderFormState,
  type WorkOrderType,
} from "@/lib/admin/maintenance-form";
import {
  countMaintenanceFilters,
  exportWorkOrdersCsv,
  filterWorkOrdersList,
  getLowStockParts,
  getSoonRevisions,
  getUpcomingWorkOrders,
  getUrgentRevisions,
  WORK_ORDER_STATUS_FILTERS,
  WORK_ORDER_STATUS_LABELS,
  type MaintenanceQuickFilter,
  type WorkOrderSortKey,
  type WorkOrderStatusFilter,
} from "@/lib/admin/maintenance-panel-data";
import { MaintenanceCharts } from "./MaintenanceCharts";
import { MaintenanceHighlights } from "./MaintenanceHighlights";
import { MaintenancePlanFloatModal } from "./MaintenancePlanFloatModal";

const WORK_ORDER_STATUSES = ["planned", "in_progress", "completed", "cancelled"] as const;

type MaintenancePanelProps = {
  active: boolean;
  kpis: KpiCard[];
  maintenance: AdminMaintenanceData | null;
  maintenanceFleet: AdminFleetRow[];
  onStatusChange: (id: string, status: string) => Promise<void>;
  onReload: () => void;
};

export function MaintenancePanel({
  active,
  kpis,
  maintenance,
  maintenanceFleet,
  onStatusChange,
  onReload,
}: MaintenancePanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const scheduleRef = useRef<HTMLDivElement>(null);
  const [planOpen, setPlanOpen] = useState(false);
  const [planForm, setPlanForm] = useState<WorkOrderFormState>(emptyWorkOrderForm);
  const [planSaving, setPlanSaving] = useState(false);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<WorkOrderStatusFilter>("all");
  const [quickFilter, setQuickFilter] = useState<MaintenanceQuickFilter>("all");
  const [sort, setSort] = useState<WorkOrderSortKey>("scheduledAt");
  const [sortDesc, setSortDesc] = useState(true);

  const counts = useMemo(() => countMaintenanceFilters(maintenance), [maintenance]);
  const workOrders = maintenance?.workOrders ?? [];
  const revisions = maintenance?.revisionRows ?? [];
  const urgent = useMemo(() => getUrgentRevisions(revisions), [revisions]);
  const urgentVehicleIds = useMemo(() => new Set(urgent.map((r) => r.vehicleId)), [urgent]);
  const soon = useMemo(() => getSoonRevisions(revisions), [revisions]);

  const filtered = useMemo(
    () =>
      filterWorkOrdersList(workOrders, {
        search,
        statusFilter,
        quickFilter,
        sort,
        sortDesc,
        urgentVehicleIds,
      }),
    [workOrders, search, statusFilter, quickFilter, sort, sortDesc, urgentVehicleIds],
  );
  const upcoming = useMemo(() => getUpcomingWorkOrders(workOrders), [workOrders]);
  const lowStock = useMemo(() => getLowStockParts(maintenance), [maintenance]);

  const healthWarn =
    (counts.urgent ?? 0) > 0 || (counts.low_stock ?? 0) > 0 || (counts.in_progress ?? 0) > 3;

  function openPlanForm(prefill?: WorkOrderFormState) {
    setPlanForm(prefill ?? emptyWorkOrderForm());
    setPlanOpen(true);
  }

  function openPlanForRevision(row: (typeof revisions)[0]) {
    openPlanForm(workOrderFormFromRevision(row));
  }

  function scrollToList() {
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function scrollToSchedule() {
    scheduleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applyQuickFilter(next: MaintenanceQuickFilter) {
    setQuickFilter(next);
    if (next === "upcoming") scrollToSchedule();
    else scrollToList();
  }

  function focusWorkOrder(id: string) {
    setHighlightId(id);
    setQuickFilter("all");
    scrollToList();
    window.setTimeout(() => setHighlightId(null), 4000);
  }

  async function submitPlanForm(e: React.FormEvent) {
    e.preventDefault();
    setPlanSaving(true);
    const res = await fetch("/api/admin/maintenance/work-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildWorkOrderPayload(planForm)),
    });
    setPlanSaving(false);
    if (await notifyApiResponse(res, { successMessage: "Intervention planifiée." })) {
      setPlanOpen(false);
      setPlanForm(emptyWorkOrderForm());
      onReload();
    }
  }

  async function adjustStock(partId: string, quantity: number) {
    const res = await fetch(`/api/admin/maintenance/parts/${partId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (await notifyApiResponse(res, { successMessage: "Stock mis à jour." })) {
      onReload();
    }
  }

  async function changeWorkOrderStatus(id: string, status: string) {
    const res = await fetch(`/api/admin/maintenance/work-orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Ordre de travail mis à jour." })) {
      onReload();
    }
  }

  return (
    <AdminPanelShell
      active={active}
      id="panel-maintenance"
      tag="Administration"
      icon="fa-screwdriver-wrench"
      title="Maintenance & entretien"
      subtitle={`${filtered.length} intervention(s) · ${counts.urgent} urgent(s) · ${counts.low_stock} stock(s) faible(s)`}
      actions={
        <>
          <button type="button" className="btn btn-outline" onClick={onReload}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
          <button type="button" className="btn btn-outline" onClick={() => scrollToSchedule()}>
            <i className="fas fa-calendar-days" aria-hidden /> Planning
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              const first = urgent[0] ?? revisions[0];
              openPlanForm(first ? workOrderFormFromRevision(first) : undefined);
            }}
            disabled={!revisions.length}
          >
            <i className="fas fa-plus" aria-hidden /> Planifier intervention
          </button>
        </>
      }
    >
      <MaintenanceCharts active={active} maintenance={maintenance} />

      <div className="admin-welcome-banner admin-maint-banner">
        <div className="admin-welcome-text">
          <h2>Entretien préventif & atelier</h2>
          <p>
            <strong>{counts.upcoming}</strong> intervention(s) sous 7 jours ·{" "}
            <strong>{maintenanceFleet.length}</strong> véhicule(s) en maintenance
          </p>
          <span className={`admin-health-pill admin-health-pill--${healthWarn ? "warn" : "ok"}`}>
            {healthWarn ? "Actions maintenance requises" : "Parc sous contrôle"}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {counts.urgent > 0 ? (
            <button type="button" className="admin-alert-pill danger" onClick={() => applyQuickFilter("urgent")}>
              {counts.urgent} révision(s) urgente(s)
            </button>
          ) : (
            <span className="admin-alert-pill ok">Révisions OK</span>
          )}
          {counts.low_stock > 0 ? (
            <button type="button" className="admin-alert-pill warn" onClick={() => applyQuickFilter("low_stock")}>
              {counts.low_stock} pièce(s) en rupture
            </button>
          ) : null}
          {counts.in_progress > 0 ? (
            <button type="button" className="admin-alert-pill" onClick={() => applyQuickFilter("in_progress")}>
              {counts.in_progress} en cours
            </button>
          ) : null}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <div className="admin-module-grid admin-maint-modules">
        {(
          [
            { id: "all" as const, label: "Toutes interventions", value: counts.all, hint: "Ordres de travail", tone: "gold", icon: "fa-clipboard-list" },
            { id: "urgent" as const, label: "Urgences révision", value: counts.urgent, hint: "Retard / immobilisé", tone: "danger", icon: "fa-triangle-exclamation" },
            { id: "upcoming" as const, label: "Planning 7j", value: counts.upcoming, hint: "À venir", tone: "info", icon: "fa-calendar-check" },
            { id: "in_progress" as const, label: "En cours", value: counts.in_progress, hint: "Atelier", tone: "warning", icon: "fa-wrench" },
            { id: "low_stock" as const, label: "Stock faible", value: counts.low_stock, hint: "Réapprovisionner", tone: "warning", icon: "fa-boxes-stacked" },
            { id: "completed" as const, label: "Terminées", value: counts.completed, hint: "Historique récent", tone: "success", icon: "fa-circle-check" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            className={`admin-module-card tone-${m.tone}${quickFilter === m.id ? " is-selected" : ""}`}
            onClick={() => applyQuickFilter(m.id)}
          >
            <span className={`admin-module-icon tone-${m.tone}`}>
              <i className={`fas ${m.icon}`} aria-hidden />
            </span>
            <span className="admin-module-value">{m.value}</span>
            <span className="admin-module-label">{m.label}</span>
            <span className="admin-module-hint">{m.hint}</span>
          </button>
        ))}
      </div>

      <MaintenanceHighlights
        urgent={urgent}
        soon={soon}
        upcoming={upcoming}
        lowStock={lowStock}
        onPlanRevision={openPlanForRevision}
        onFocusWorkOrder={focusWorkOrder}
      />

      <div className="admin-maint-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Coûts par type</span>
              <span className="card-sub">Interventions enregistrées — FCFA</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartMaintCost" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Urgence révisions</span>
              <span className="card-sub">État du parc</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartMaintUrgency" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Statut interventions</span>
              <span className="card-sub">Ordres de travail</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartMaintWoStatus" />
          </div>
        </div>
      </div>

      <div className="grid-2-1 admin-maint-revisions-stock">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Suivi révisions — flotte</span>
              <span className="card-sub">{revisions.length} véhicule(s)</span>
            </div>
            {counts.urgent > 0 ? <span className="badge danger">{counts.urgent} urgent(s)</span> : null}
          </div>
          {counts.urgent > 0 ? (
            <div className="alert danger admin-maint-alert">
              <div>
                <div className="alert-title">{counts.urgent} véhicule(s) en retard</div>
                <div className="alert-desc">Planifiez une intervention avant remise en location.</div>
              </div>
            </div>
          ) : null}
          <div className="admin-maint-revision-list inner-scroll">
            {!revisions.length ? <p className="card-sub">Aucun véhicule</p> : null}
            {revisions.slice(0, 20).map((row) => (
              <div className="vehicle-row" key={row.vehicleId}>
                <div className="vehicle-plate">{row.licensePlate}</div>
                <div className="vehicle-info">
                  <div className="vehicle-name">{row.label}</div>
                  <div className="vehicle-km">
                    {row.mileage.toLocaleString("fr-FR")} km
                    {row.nextServiceKm != null
                      ? ` · Prochaine: ${row.nextServiceKm.toLocaleString("fr-FR")} km`
                      : ""}
                  </div>
                </div>
                <span className={`badge ${row.urgency === "ok" ? "active" : row.urgency === "soon" ? "pending" : "danger"}`}>
                  {row.urgency === "overdue" && row.kmOverdue != null
                    ? `+${row.kmOverdue.toLocaleString("fr-FR")} km`
                    : row.urgency === "soon" && row.nextServiceKm != null
                      ? `${(row.nextServiceKm - row.mileage).toLocaleString("fr-FR")} km`
                      : row.urgency}
                </span>
                <button
                  type="button"
                  className={
                    row.urgency === "overdue" || row.urgency === "immobilized"
                      ? "btn btn-danger btn-sm"
                      : "btn btn-outline btn-sm"
                  }
                  onClick={() => openPlanForRevision(row)}
                >
                  Planifier
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-maint-side">
          <div className="card card-elevated">
            <div className="card-header">
              <div>
                <span className="card-title">Stock pièces</span>
                <span className="card-sub">Niveaux & réappro</span>
              </div>
              {counts.low_stock > 0 ? <span className="badge warning">{counts.low_stock} faible(s)</span> : null}
            </div>
            <div className="admin-maint-parts">
              {(maintenance?.parts ?? []).map((part) => (
                <div className="prog-wrap" key={part.id}>
                  <div className="prog-top">
                    <span className="prog-label">{part.label}</span>
                    <span className="prog-val">
                      {part.quantity} / {part.minQuantity}
                      <button
                        type="button"
                        className="btn btn-outline btn-sm admin-maint-stock-btn"
                        onClick={() => void adjustStock(part.id, part.quantity + 1)}
                      >
                        +1
                      </button>
                    </span>
                  </div>
                  <div className="prog-bar">
                    <div
                      className={`prog-fill ${part.isLow ? "red" : part.levelPercent >= 60 ? "green" : "amber"}`}
                      style={{ width: `${part.levelPercent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card card-elevated" ref={scheduleRef} id="maintenance-schedule">
            <div className="card-header">
              <span className="card-title">Planning — 7 prochains jours</span>
            </div>
            <div className="timeline admin-maint-timeline">
              {!maintenance?.upcomingSchedule.length ? (
                <p className="card-sub admin-bookings-empty">Aucune intervention planifiée</p>
              ) : (
                maintenance.upcomingSchedule.map((wo) => (
                  <div className="tl-item" key={wo.id}>
                    <div className="tl-dot warn" />
                    <div className="tl-content">
                      <span className="tl-title">{wo.title}</span>
                      <span className="tl-desc">
                        {wo.vehicleLabel} · {wo.supplierName ?? "Atelier interne"}
                      </span>
                      <span className="tl-time">{formatDate(wo.scheduledAt)}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="admin-maint-schedule-cta">
              <button type="button" className="btn btn-gold btn-sm" onClick={() => openPlanForm()}>
                <i className="fas fa-plus" aria-hidden /> Nouvelle intervention
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card card-elevated admin-maint-fleet-card">
        <div className="card-header">
          <div>
            <span className="card-title">Véhicules en maintenance</span>
            <span className="card-sub">{maintenanceFleet.length} véhicule(s) — données réelles</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Véhicule</th>
                <th>Immat.</th>
                <th>Agence</th>
                <th>Kilométrage</th>
                <th>Carburant</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {maintenanceFleet.length === 0 ? (
                <tr>
                  <td colSpan={6}>Aucun véhicule en maintenance</td>
                </tr>
              ) : (
                maintenanceFleet.map((v) => (
                  <tr key={v.id}>
                    <td className="bold">{v.label}</td>
                    <td>{v.licensePlate}</td>
                    <td>{v.agencyCity}</td>
                    <td>{v.mileage.toLocaleString("fr-FR")} km</td>
                    <td>{v.fuelLevel}%</td>
                    <td>
                      <select
                        className="admin-select"
                        value={v.status}
                        onChange={(e) => void onStatusChange(v.id, e.target.value)}
                      >
                        <option value="maintenance">maintenance</option>
                        <option value="disponible">disponible</option>
                        <option value="hors_service">hors service</option>
                        <option value="reserve">réservé</option>
                        <option value="en_location">en location</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <VehicleConditionFleetTable />

      <div className="card card-elevated" ref={listRef} id="maintenance-work-orders">
        <div className="card-header">
          <div>
            <span className="card-title">Ordres de travail</span>
            <span className="card-sub">{filtered.length} résultat(s) sur {workOrders.length}</span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => exportWorkOrdersCsv(filtered)}
            disabled={filtered.length === 0}
          >
            Exporter CSV
          </button>
        </div>

        <div className="admin-bookings-toolbar">
          <div className="admin-bookings-search">
            <i className="fas fa-search" aria-hidden />
            <input
              type="search"
              className="admin-select"
              placeholder="Intervention, véhicule, fournisseur…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Rechercher une intervention"
            />
          </div>
          <div className="admin-bookings-filters">
            {WORK_ORDER_STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${statusFilter === f.id ? " active" : ""}`}
                onClick={() => {
                  setStatusFilter(f.id);
                  setQuickFilter("all");
                }}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-bookings-sort">
          <span className="admin-bookings-sort__label">Trier par</span>
          {(
            [
              { key: "scheduledAt" as const, label: "Date" },
              { key: "title" as const, label: "Intervention" },
              { key: "vehicle" as const, label: "Véhicule" },
              { key: "status" as const, label: "Statut" },
            ] as const
          ).map((s) => (
            <button
              key={s.key}
              type="button"
              className={`admin-filter-chip admin-filter-chip--sort${sort === s.key ? " active" : ""}`}
              onClick={() => {
                if (sort === s.key) setSortDesc((d) => !d);
                else {
                  setSort(s.key);
                  setSortDesc(true);
                }
              }}
            >
              {s.label}
              {sort === s.key ? (sortDesc ? " ↓" : " ↑") : ""}
            </button>
          ))}
        </div>

        <div className="table-wrap admin-maint-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Intervention</th>
                <th>Type</th>
                <th>Véhicule</th>
                <th>Fournisseur</th>
                <th>Planifié</th>
                <th>Coût est.</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7}>Aucun ordre de travail pour ces filtres</td>
                </tr>
              ) : (
                filtered.map((wo) => (
                  <tr key={wo.id} className={highlightId === wo.id ? "admin-row-highlight" : undefined}>
                    <td className="bold">{wo.title}</td>
                    <td>{WORK_ORDER_TYPE_LABELS[wo.type as WorkOrderType] ?? wo.type}</td>
                    <td>
                      {wo.vehicleLabel}
                      <br />
                      <span className="admin-table-sub">{wo.licensePlate}</span>
                    </td>
                    <td>{wo.supplierName ?? "Atelier interne"}</td>
                    <td>{formatDate(wo.scheduledAt)}</td>
                    <td>
                      {wo.estimatedCost != null
                        ? formatAdminFinancePrice(wo.estimatedCost)
                        : "—"}
                    </td>
                    <td>
                      <select
                        className="admin-select"
                        value={wo.status}
                        onChange={(e) => void changeWorkOrderStatus(wo.id, e.target.value)}
                      >
                        {WORK_ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {WORK_ORDER_STATUS_LABELS[s] ?? s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Fournisseurs agréés</span>
            <span className="card-sub">Partenaires maintenance</span>
          </div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Fournisseur</th>
                <th>Spécialité</th>
                <th>Localisation</th>
                <th>Contrat</th>
                <th>Délai moyen</th>
                <th>Note</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {!maintenance?.suppliers.length ? (
                <tr>
                  <td colSpan={7}>Aucun fournisseur</td>
                </tr>
              ) : (
                maintenance.suppliers.map((s) => (
                  <tr key={s.id}>
                    <td className="bold">{s.name}</td>
                    <td>{s.specialty}</td>
                    <td>{s.city}</td>
                    <td>
                      <span className="badge gold">{s.contractType}</span>
                    </td>
                    <td>{s.avgDelayHours}h</td>
                    <td className="admin-maint-rating">★ {s.rating.toFixed(1)}</td>
                    <td>
                      <span className={`badge ${s.isActive ? "active" : "inactive"}`}>
                        {s.isActive ? "Actif" : "Inactif"}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MaintenancePlanFloatModal
        open={planOpen}
        form={planForm}
        revisions={revisions}
        suppliers={maintenance?.suppliers ?? []}
        saving={planSaving}
        onChange={setPlanForm}
        onClose={() => {
          setPlanOpen(false);
          setPlanForm(emptyWorkOrderForm());
        }}
        onSubmit={(e) => void submitPlanForm(e)}
      />
    </AdminPanelShell>
  );
}
