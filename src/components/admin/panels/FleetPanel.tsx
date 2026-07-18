"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { buildFleetPanelKpis, vehicleStatusBadgeClass } from "../admin-kpis";
import type { AdminFleetRow, AdminStats } from "../admin-types";
import { DEFAULT_GORIDE_CITY } from "@/lib/platform/cities";
import { formatVehicleListingPrice } from "@/lib/format";
import {
  formPriceFromStoredHourlyRate,
  normalizeVehicleRentalType,
  rentalPriceUnitLabel,
} from "@/lib/fleet/vehicle-pricing";
import { notifyApiResponse } from "@/lib/action-feedback";
import { ADMIN_VEHICLE_STATUSES } from "@/lib/admin/admin-vehicle-options";
import {
  countByFleetStatusFilter,
  exportFleetCsv,
  FLEET_STATUS_FILTERS,
  filterFleetList,
  getFleetAttentionVehicles,
  getPendingHostListings,
  type FleetSortKey,
  type FleetStatusFilter,
} from "@/lib/admin/fleet-panel-data";
import {
  buildFleetFormSavePayload,
  hasFleetFormDraftContent,
} from "@/lib/admin/fleet-form-draft";
import {
  FleetVehicleFloatModal,
  type FleetVehicleFormState,
} from "./FleetVehicleFloatModal";
import { useFleetVehicleFormAutosave } from "./useFleetVehicleFormAutosave";
import { toast } from "@/lib/toast";
import { FleetCharts } from "./FleetCharts";
import { FleetHighlights } from "./FleetHighlights";
import { OverviewFleetSnapshot } from "./OverviewFleetSnapshot";

const POLL_MS = 30_000;

type FleetPanelProps = {
  active: boolean;
  fleet: AdminFleetRow[];
  stats?: AdminStats | null;
  loading?: boolean;
  formOpen?: boolean;
  onFormOpenChange?: (open: boolean) => void;
  onStatusChange: (id: string, status: string) => Promise<void>;
  onReload: () => void;
};

type HistoryEvent = {
  id: string;
  type: string;
  title: string;
  description?: string | null;
  createdAt: string;
};

function emptyForm(): FleetVehicleFormState {
  return {
    city: DEFAULT_GORIDE_CITY,
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    category: "economique",
    transmission: "automatique",
    fuelType: "essence",
    seats: 5,
    doors: 5,
    pricePerDay: 35000,
    mileage: 0,
    fuelLevel: 100,
    licensePlate: "",
    defaultRentalType: "horaire",
    status: "disponible",
    description: "",
    imageUrls: [],
    isFeatured: false,
    operatesAbidjan: true,
    operatesHorsAbidjan: false,
    abidjanTariffId: null,
    horsAbidjanTariffId: null,
    useCustomAbidjanPrice: true,
    useCustomHorsAbidjanPrice: false,
    customAbidjanPrice: null,
    customHorsAbidjanPrice: null,
  };
}

export function FleetPanel({
  active,
  fleet,
  stats = null,
  loading = false,
  formOpen = false,
  onFormOpenChange,
  onStatusChange,
  onReload,
}: FleetPanelProps) {
  const inventoryRef = useRef<HTMLDivElement>(null);
  const [statusFilter, setStatusFilter] = useState<FleetStatusFilter>("all");
  const [sort, setSort] = useState<FleetSortKey>("label");
  const [sortDesc, setSortDesc] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEvent[] | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftVehicleId, setDraftVehicleId] = useState<string | null>(null);
  const [form, setForm] = useState<FleetVehicleFormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => onReload(), POLL_MS);
    return () => window.clearInterval(id);
  }, [active, onReload]);

  const statusCounts = useMemo(() => countByFleetStatusFilter(fleet), [fleet]);
  const kpis = useMemo(() => buildFleetPanelKpis(stats, fleet), [stats, fleet]);
  const pendingHost = useMemo(() => getPendingHostListings(fleet), [fleet]);
  const attentionFleet = useMemo(() => getFleetAttentionVehicles(fleet), [fleet]);
  const filtered = useMemo(
    () =>
      filterFleetList(fleet, {
        search,
        statusFilter,
        sort,
        sortDesc,
      }),
    [fleet, search, statusFilter, sort, sortDesc],
  );

  function scrollToInventory() {
    inventoryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applyStatusFilter(next: FleetStatusFilter) {
    setStatusFilter(next);
    scrollToInventory();
  }

  const {
    autosaveStatus,
    lastSavedAt,
    persistNow,
    restoreDraft,
    clearDraft,
  } = useFleetVehicleFormAutosave({
    active,
    showForm: formOpen || Boolean(editingId),
    form,
    editingId,
    draftVehicleId,
    setDraftVehicleId,
    setEditingId,
    setError,
    onReload,
  });

  function resetForm() {
    setEditingId(null);
    setDraftVehicleId(null);
    setForm(emptyForm());
    setError(null);
    onFormOpenChange?.(false);
  }

  function openAddForm() {
    setError(null);
    onFormOpenChange?.(true);
    const envelopeForm = restoreDraft();
    if (envelopeForm && hasFleetFormDraftContent(envelopeForm)) {
      setForm(envelopeForm);
      toast.info("Brouillon restauré.");
      return;
    }
    setEditingId(null);
    setDraftVehicleId(null);
    setForm(emptyForm());
  }

  async function startEdit(vehicleId: string) {
    setDraftVehicleId(null);
    setLoadingEdit(true);
    setError(null);
    const res = await fetch(`/api/admin/vehicles/${vehicleId}`);
    setLoadingEdit(false);
    if (!res.ok) {
      setError("Impossible de charger le véhicule.");
      return;
    }
    const data = (await res.json()) as FleetVehicleFormState & {
      id: string;
      pricePerDayAbidjan?: number | null;
      pricePerDayHorsAbidjan?: number | null;
      useCustomAbidjanPrice?: boolean;
      useCustomHorsAbidjanPrice?: boolean;
      customAbidjanPrice?: number | null;
      customHorsAbidjanPrice?: number | null;
    };
    const defaultRentalType = normalizeVehicleRentalType(data.defaultRentalType);
    setEditingId(vehicleId);
    onFormOpenChange?.(true);
    setForm({
      city: data.city ?? "",
      brand: data.brand,
      model: data.model,
      year: data.year,
      category: data.category,
      transmission: data.transmission,
      fuelType: data.fuelType,
      seats: data.seats,
      doors: data.doors,
      defaultRentalType,
      pricePerDay: formPriceFromStoredHourlyRate(data.pricePerDay, defaultRentalType),
      mileage: data.mileage,
      fuelLevel: data.fuelLevel,
      licensePlate: data.licensePlate,
      status: data.status,
      description: data.description ?? "",
      imageUrls: data.imageUrls ?? [],
      isFeatured: Boolean(data.isFeatured),
      operatesAbidjan: data.operatesAbidjan ?? true,
      operatesHorsAbidjan: data.operatesHorsAbidjan ?? false,
      abidjanTariffId: data.abidjanTariffId ?? null,
      horsAbidjanTariffId: data.horsAbidjanTariffId ?? null,
      useCustomAbidjanPrice:
        data.useCustomAbidjanPrice ?? data.pricePerDayAbidjan != null,
      useCustomHorsAbidjanPrice:
        data.useCustomHorsAbidjanPrice ?? data.pricePerDayHorsAbidjan != null,
      customAbidjanPrice:
        data.customAbidjanPrice ??
        (data.pricePerDayAbidjan != null
          ? formPriceFromStoredHourlyRate(data.pricePerDayAbidjan, defaultRentalType)
          : formPriceFromStoredHourlyRate(data.pricePerDay, defaultRentalType)),
      customHorsAbidjanPrice: data.customHorsAbidjanPrice ?? null,
    });
  }

  async function deleteVehicle(vehicleId: string, label: string) {
    if (
      !window.confirm(
        `Supprimer définitivement « ${label} » ?\n\nCette action est irréversible. Les véhicules avec des réservations ne peuvent pas être supprimés.`,
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/vehicles/${vehicleId}`, { method: "DELETE" });
    if (
      await notifyApiResponse(res, {
        successMessage: "Véhicule supprimé.",
      })
    ) {
      if (editingId === vehicleId || draftVehicleId === vehicleId) {
        resetForm();
      }
      if (expandedId === vehicleId) {
        setExpandedId(null);
        setHistory(null);
      }
      onReload();
    }
  }

  async function reviewListing(id: string, approve: boolean) {
    const res = await fetch(`/api/admin/vehicles/${id}/listing`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ approve }),
    });
    if (
      await notifyApiResponse(res, {
        successMessage: approve ? "Annonce hôte publiée." : "Annonce refusée.",
      })
    ) {
      onReload();
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = buildFleetFormSavePayload(form);
    const vehicleId = editingId ?? draftVehicleId;

    const res = vehicleId
      ? await fetch(`/api/admin/vehicles/${vehicleId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...payload, publish: true }),
        })
      : await fetch("/api/admin/vehicles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

    setSaving(false);
    if (
      !(await notifyApiResponse(res, {
        successMessage: vehicleId
          ? draftVehicleId
            ? "Véhicule publié."
            : "Véhicule mis à jour."
          : "Véhicule créé.",
      }))
    ) {
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(body?.error ?? "Enregistrement impossible.");
      return;
    }
    clearDraft();
    resetForm();
    onReload();
  }

  async function loadHistory(vehicleId: string) {
    if (expandedId === vehicleId) {
      setExpandedId(null);
      setHistory(null);
      return;
    }
    setExpandedId(vehicleId);
    setHistory(null);
    const res = await fetch(`/api/admin/vehicles/${vehicleId}/history`);
    if (res.ok) {
      const data = (await res.json()) as { events: HistoryEvent[] };
      setHistory(data.events);
    } else {
      setHistory([]);
    }
  }

  const formValid =
    form.city &&
    form.brand.trim() &&
    form.model.trim() &&
    form.licensePlate.trim() &&
    form.year >= 1995 &&
    form.pricePerDay > 0;

  const showForm = formOpen || Boolean(editingId);
  const formTitle = editingId ? "Modifier le véhicule" : "Ajouter un véhicule";

  useEffect(() => {
    if (!showForm || !active) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") resetForm();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showForm, active]);

  return (
    <>
    <AdminPanelShell
      active={active}
      id="panel-fleet"
      tag="Inventaire"
      icon="fa-car-side"
      title="Gestion de flotte"
      subtitle={`${filtered.length} affiché(s) sur ${fleet.length} · ${statusCounts.disponible} disponible(s)`}
      actions={
        <>
          <button type="button" className="btn btn-outline" onClick={onReload} disabled={loading}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
          <button type="button" className="btn btn-outline" onClick={() => exportFleetCsv(filtered)}>
            Exporter CSV
          </button>
          {!showForm ? (
            <button type="button" className="btn btn-gold" onClick={openAddForm}>
              <i className="fas fa-plus" aria-hidden /> Ajouter un véhicule
            </button>
          ) : null}
        </>
      }
    >
      <FleetCharts active={active} fleet={fleet} />

      <div className="admin-welcome-banner admin-fleet-banner">
        <div className="admin-welcome-text">
          <h2>Inventaire véhicules</h2>
          <p>
            <strong>{fleet.length}</strong> véhicule{fleet.length > 1 ? "s" : ""} · occupation{" "}
            <strong>{stats?.occupancyRate ?? 0}%</strong>
            {` · ${statusCounts.en_location + statusCounts.reserve} en circulation`}
          </p>
          <span
            className={`admin-health-pill admin-health-pill--${
              statusCounts.pending_host > 0 || statusCounts.maintenance + statusCounts.hors_service > 0
                ? "warn"
                : "ok"
            }`}
          >
            {statusCounts.pending_host > 0
              ? `${statusCounts.pending_host} annonce(s) hôte à modérer`
              : statusCounts.maintenance + statusCounts.hors_service > 0
                ? `${statusCounts.maintenance + statusCounts.hors_service} véhicule(s) indisponible(s)`
                : "Flotte opérationnelle"}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {statusCounts.pending_host > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => applyStatusFilter("pending_host")}
            >
              {statusCounts.pending_host} annonce(s) hôte
            </button>
          ) : (
            <span className="admin-alert-pill ok">Modération à jour</span>
          )}
          {statusCounts.maintenance + statusCounts.hors_service > 0 ? (
            <button
              type="button"
              className="admin-alert-pill"
              style={{ borderColor: "rgba(220,38,38,0.35)", color: "var(--danger)" }}
              onClick={() => applyStatusFilter("maintenance")}
            >
              {statusCounts.maintenance + statusCounts.hors_service} indisponible(s)
            </button>
          ) : null}
          {statusCounts.high_mileage > 0 ? (
            <button type="button" className="admin-alert-pill" onClick={() => applyStatusFilter("high_mileage")}>
              {statusCounts.high_mileage} ≥ 80 000 km
            </button>
          ) : null}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <div className="admin-module-grid admin-fleet-modules">
        {(
          [
            { id: "all" as const, label: "Inventaire", value: statusCounts.all, hint: "Tous les véhicules", tone: "gold", icon: "fa-car" },
            { id: "disponible" as const, label: "Disponibles", value: statusCounts.disponible, hint: "Prêts à la location", tone: "green", icon: "fa-circle-check" },
            { id: "pending_host" as const, label: "Annonces hôtes", value: statusCounts.pending_host, hint: "Modération", tone: "amber", icon: "fa-user-clock" },
            { id: "maintenance" as const, label: "Maintenance", value: statusCounts.maintenance + statusCounts.hors_service, hint: "Hors circulation", tone: "red", icon: "fa-wrench" },
          ] as const
        ).map((mod) => (
          <button
            key={mod.id}
            type="button"
            className={`admin-module-card tone-${mod.tone}${statusFilter === mod.id ? " is-selected" : ""}`}
            onClick={() => applyStatusFilter(mod.id)}
          >
            <span className="admin-module-glow" aria-hidden />
            <span className="admin-module-head">
              <span className="admin-module-icon">
                <i className={`fas ${mod.icon}`} aria-hidden />
              </span>
              <i className="fas fa-arrow-right admin-module-arrow" aria-hidden />
            </span>
            <span className="admin-module-value">{mod.value}</span>
            <span className="admin-module-label">{mod.label}</span>
            <span className="admin-module-hint">{mod.hint}</span>
          </button>
        ))}
      </div>

      <FleetHighlights
        pendingHost={pendingHost}
        attention={attentionFleet}
        onEdit={(id) => void startEdit(id)}
        onReviewListing={(id, approve) => void reviewListing(id, approve)}
      />

      <div className="grid-2-1 admin-fleet-charts">
        <OverviewFleetSnapshot fleet={fleet} occupancyRate={stats?.occupancyRate} />
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Répartition par statut</span>
              <span className="card-sub">Vue globale de la flotte</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartFleetStatus" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Par catégorie</span>
              <span className="card-sub">Segmentation catalogue</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartFleetCategory" />
          </div>
        </div>
      </div>

      <div className="card card-elevated" ref={inventoryRef} id="fleet-inventory">
        <div className="card-header">
          <div>
            <span className="card-title">Liste des véhicules</span>
            <span className="card-sub">{filtered.length} résultat(s)</span>
          </div>
        </div>

        <div className="admin-bookings-toolbar">
          <div className="admin-bookings-filters">
            {FLEET_STATUS_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${statusFilter === f.id ? " active" : ""}${f.id === "pending_host" && statusCounts[f.id] > 0 ? " warn" : ""}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
                <span className="admin-filter-chip-count">{statusCounts[f.id]}</span>
              </button>
            ))}
          </div>
          <div className="admin-bookings-toolbar-row">
            <input
              className="admin-select"
              placeholder="Rechercher marque, immat…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ minWidth: 200, flex: 1 }}
            />
            <select
              className="admin-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as FleetSortKey)}
            >
              <option value="label">Tri : véhicule</option>
              <option value="mileage">Tri : kilométrage</option>
              <option value="price">Tri : tarif</option>
              <option value="status">Tri : statut</option>
            </select>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setSortDesc((d) => !d)}
              aria-label={sortDesc ? "Tri décroissant" : "Tri croissant"}
            >
              <i className={`fas fa-arrow-${sortDesc ? "down" : "up"}`} aria-hidden />
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Véhicule</th>
                <th>Immat.</th>
                <th>Tarif</th>
                <th>Km</th>
                <th>Statut</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && fleet.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-bookings-empty">
                    Chargement…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="admin-bookings-empty">
                    Aucun véhicule pour ces filtres
                  </td>
                </tr>
              ) : (
                filtered.map((v) => (
                  <Fragment key={v.id}>
                    <tr>
                      <td className="bold">
                        <div className="admin-fleet-vehicle">
                          <img
                            src={v.imageUrl}
                            alt={v.label}
                            className="admin-fleet-vehicle__thumb"
                            loading="lazy"
                            width={88}
                            height={60}
                          />
                          <div className="admin-fleet-vehicle__meta">
                            <span className="admin-fleet-vehicle__name">{v.label}</span>
                            <span className="admin-fleet-vehicle__category">{v.category}</span>
                            {v.ownerId ? (
                              <span
                                className={`admin-fleet-vehicle__host${
                                  v.listingStatus === "en_attente" ? " admin-fleet-vehicle__host--pending" : ""
                                }`}
                              >
                                Hôte · {v.listingStatus ?? "—"}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td>{v.licensePlate}</td>
                      <td>
                        {formatVehicleListingPrice(
                          v.pricePerDay,
                          normalizeVehicleRentalType(v.defaultRentalType),
                          v.currency,
                        )}
                        <span style={{ opacity: 0.65, fontSize: "0.75rem", marginLeft: 4 }}>
                          {rentalPriceUnitLabel(normalizeVehicleRentalType(v.defaultRentalType))}
                        </span>
                      </td>
                      <td>{v.mileage.toLocaleString("fr-FR")} km</td>
                      <td>
                        <select
                          className="admin-select"
                          value={v.status}
                          onChange={(e) => void onStatusChange(v.id, e.target.value)}
                          aria-label={`Statut ${v.label}`}
                        >
                          {ADMIN_VEHICLE_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s.replace("_", " ")}
                            </option>
                          ))}
                        </select>
                        <span
                          className={`badge ${vehicleStatusBadgeClass(v.status)}`}
                          style={{ display: "inline-block", marginTop: 4, fontSize: "0.65rem" }}
                        >
                          {v.status.replace("_", " ")}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                          <button
                            type="button"
                            className="admin-btn"
                            onClick={() => void startEdit(v.id)}
                          >
                            Modifier
                          </button>
                          <button
                            type="button"
                            className="admin-btn"
                            onClick={() => void loadHistory(v.id)}
                          >
                            {expandedId === v.id ? "Masquer" : "Historique"}
                          </button>
                          {v.ownerId && v.listingStatus === "en_attente" ? (
                            <>
                              <button
                                type="button"
                                className="admin-btn"
                                style={{ color: "var(--success)" }}
                                onClick={() => void reviewListing(v.id, true)}
                              >
                                Publier
                              </button>
                              <button
                                type="button"
                                className="admin-btn"
                                style={{ color: "var(--danger)" }}
                                onClick={() => void reviewListing(v.id, false)}
                              >
                                Refuser
                              </button>
                            </>
                          ) : null}
                          <button
                            type="button"
                            className="admin-btn"
                            style={{ color: "var(--danger)" }}
                            onClick={() => void deleteVehicle(v.id, v.label)}
                          >
                            Supprimer
                          </button>
                        </div>
                      </td>
                    </tr>
                    {expandedId === v.id ? (
                      <tr key={`${v.id}-history`}>
                        <td colSpan={7} style={{ background: "var(--admin-surface-2, #f8fafc)" }}>
                          {!history ? (
                            <p style={{ fontSize: "0.85rem" }}>Chargement…</p>
                          ) : history.length === 0 ? (
                            <p style={{ fontSize: "0.85rem" }}>Aucun événement.</p>
                          ) : (
                            <ul style={{ fontSize: "0.85rem", margin: 0, paddingLeft: "1.25rem" }}>
                              {history.map((ev) => (
                                <li key={ev.id} style={{ marginBottom: 6 }}>
                                  <strong>{ev.title}</strong>
                                  <span style={{ opacity: 0.6, marginLeft: 8 }}>
                                    {new Date(ev.createdAt).toLocaleDateString("fr-FR")}
                                  </span>
                                  {ev.description ? (
                                    <div style={{ opacity: 0.75 }}>{ev.description}</div>
                                  ) : null}
                                </li>
                              ))}
                            </ul>
                          )}
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminPanelShell>

      <FleetVehicleFloatModal
        open={showForm}
        title={formTitle}
        editing={Boolean(editingId)}
        isUnpublishedDraft={Boolean(draftVehicleId)}
        loadingEdit={loadingEdit}
        error={error}
        form={form}
        saving={saving}
        formValid={Boolean(formValid)}
        autosaveStatus={autosaveStatus}
        lastSavedAt={lastSavedAt}
        onClose={resetForm}
        onChange={setForm}
        onSave={() => void persistNow({ silent: false })}
        onSubmit={(e) => void submit(e)}
        onDelete={
          editingId
            ? () =>
                void deleteVehicle(
                  editingId,
                  `${form.brand} ${form.model}`.trim() || "ce véhicule",
                )
            : undefined
        }
      />
    </>
  );
}
