"use client";

import { useMemo, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { bookingStatusBadgeClass, buildBookingsPeriodKpis } from "../admin-kpis";
import type { AdminBookingRow } from "../admin-types";
import { BookingPromotionBadges } from "@/components/promotions/BookingPromotionBadges";
import { formatBookingStatus, formatDateTime, formatPrice, parseDateTimeInput } from "@/lib/format";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";
import {
  BOOKING_STATUS_FILTERS,
  countByStatusFilter,
  filterBookingsByPeriod,
  filterBookingsList,
  getActiveRentals,
  getUpcomingPickups,
  type BookingSortKey,
  type BookingStatusFilter,
} from "@/lib/admin/bookings-panel-data";
import { BookingsCharts } from "./BookingsCharts";
import { BookingsHighlights } from "./BookingsHighlights";

const BOOKING_STATUSES = [
  "en_attente",
  "confirmee",
  "en_cours",
  "terminee",
  "annulee",
] as const;

type BookingsPanelProps = {
  active: boolean;
  bookings: AdminBookingRow[];
  period: AdminPeriod;
  loading?: boolean;
  onStatusChange: (id: string, status: string) => Promise<void>;
  onValidate: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRefresh?: () => void;
};

function exportCsv(rows: AdminBookingRow[]) {
  const header = [
    "Client",
    "Email",
    "Véhicule",
    "Ville",
    "Statut",
    "Montant",
    "Réduction",
    "Code promo",
    "Créée le",
    "Début",
    "Fin",
  ];
  const lines = rows.map((b) =>
    [
      b.customerName,
      b.customerEmail,
      b.vehicleLabel,
      b.agencyCity,
      b.needsAdminValidation ? "en_attente_validation" : b.status,
      b.totalPrice,
      b.discountAmount,
      b.promoCode ?? "",
      b.createdAt,
      b.startDate,
      b.endDate,
    ].join(";"),
  );
  const blob = new Blob([[header.join(";"), ...lines].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "reservations-goride.csv";
  a.click();
  URL.revokeObjectURL(url);
}

export function BookingsPanel({
  active,
  bookings,
  period,
  loading,
  onStatusChange,
  onValidate,
  onReject,
  onDelete,
  onRefresh,
}: BookingsPanelProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatusFilter>("all");
  const [sort, setSort] = useState<BookingSortKey>("createdAt");
  const [sortDesc, setSortDesc] = useState(true);

  const periodBookings = useMemo(
    () => filterBookingsByPeriod(bookings, period),
    [bookings, period],
  );

  const statusCounts = useMemo(() => countByStatusFilter(bookings), [bookings]);

  const pendingValidation = useMemo(
    () => bookings.filter((b) => b.needsAdminValidation),
    [bookings],
  );

  const kpis = useMemo(
    () => buildBookingsPeriodKpis(periodBookings, bookings, period),
    [periodBookings, bookings, period],
  );

  const filtered = useMemo(
    () =>
      filterBookingsList(bookings, {
        search,
        statusFilter,
        sort,
        sortDesc,
      }),
    [bookings, search, statusFilter, sort, sortDesc],
  );

  const upcoming = useMemo(() => getUpcomingPickups(bookings), [bookings]);
  const activeRentals = useMemo(() => getActiveRentals(bookings), [bookings]);

  return (
    <AdminPanelShell
      active={active}
      id="panel-bookings"
      tag="Principal"
      icon="fa-calendar-check"
      title="Réservations"
      subtitle={`${filtered.length} affichée(s) · période ${periodLabel(period).toLowerCase()} · ${periodBookings.length} créée(s)`}
      actions={
        <>
          {onRefresh ? (
            <button
              type="button"
              className="btn btn-outline"
              onClick={onRefresh}
              disabled={loading}
            >
              <i className="fas fa-rotate" aria-hidden /> Actualiser
            </button>
          ) : null}
          <button type="button" className="btn btn-outline" onClick={() => exportCsv(filtered)}>
            Exporter CSV
          </button>
        </>
      }
    >
      <BookingsCharts active={active} bookings={bookings} period={period} />

      <div className="admin-welcome-banner admin-bookings-banner">
        <div className="admin-welcome-text">
          <h2>Gestion des réservations</h2>
          <p>
            Période : <strong>{periodLabel(period)}</strong>
            {` · ${periodBookings.length} nouvelle(s) · ${activeRentals.length} en location`}
          </p>
        </div>
        <div className="admin-welcome-alerts">
          {pendingValidation.length > 0 ? (
            <button
              type="button"
              className="admin-alert-pill warn"
              onClick={() => setStatusFilter("needs_validation")}
            >
              {pendingValidation.length} à valider
            </button>
          ) : (
            <span className="admin-alert-pill ok">Validations à jour</span>
          )}
          {upcoming.length > 0 ? (
            <span className="admin-alert-pill" style={{ borderColor: "var(--gold-border)", color: "var(--gold)" }}>
              {upcoming.length} départ(s) sous 7 j
            </span>
          ) : null}
          {statusCounts.en_cours > 0 ? (
            <span className="admin-alert-pill" style={{ borderColor: "rgba(37,99,235,0.3)", color: "var(--info)" }}>
              {statusCounts.en_cours} location(s) active(s)
            </span>
          ) : null}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <BookingsHighlights upcoming={upcoming} active={activeRentals} />

      <div className="grid-2-1 admin-bookings-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Flux réservations</span>
              <span className="card-sub">{periodLabel(period)} — créations vs départs</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartBookingsTrend" />
          </div>
        </div>
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Répartition par statut</span>
              <span className="card-sub">Sur la période sélectionnée</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartBookingsStatus" />
          </div>
        </div>
      </div>

      {pendingValidation.length > 0 ? (
        <section className="card card-elevated admin-bookings-pending">
          <div className="card-header">
            <div>
              <span className="card-title">À valider en priorité</span>
              <span className="card-sub">
                {pendingValidation.length} demande(s) — le client ne peut pas payer tant que non validée
              </span>
            </div>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Véhicule</th>
                  <th>Période</th>
                  <th>Montant</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingValidation.map((b) => (
                  <tr key={b.id}>
                    <td className="bold">
                      {b.customerName}
                      <br />
                      <span className="admin-table-sub">{b.customerEmail}</span>
                    </td>
                    <td>
                      {b.vehicleLabel}
                      <br />
                      <span className="admin-table-sub">{b.agencyCity}</span>
                    </td>
                    <td>
                      {formatDateTime(parseDateTimeInput(b.startDate))}
                      <br />
                      <span className="admin-table-sub">
                        → {formatDateTime(parseDateTimeInput(b.endDate))}
                      </span>
                    </td>
                    <td>{formatPrice(b.totalPrice, b.currency)}</td>
                    <td>
                      <div className="admin-booking-actions">
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => void onValidate(b.id)}
                        >
                          Valider
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => void onReject(b.id)}
                        >
                          Refuser
                        </button>
                        <button
                          type="button"
                          className="admin-btn btn-sm"
                          style={{ color: "var(--danger)" }}
                          onClick={() => void onDelete(b.id)}
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      <div className="card card-elevated admin-bookings-toolbar">
        <div className="admin-bookings-filters">
          {BOOKING_STATUS_FILTERS.map((f) => {
            const count = statusCounts[f.id];
            const isActive = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                className={`admin-filter-chip${isActive ? " active" : ""}${f.id === "needs_validation" && count > 0 ? " warn" : ""}`}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
                <span className="admin-filter-chip-count">{count}</span>
              </button>
            );
          })}
        </div>
        <div className="admin-bookings-toolbar-row">
          <label className="admin-field admin-field--grow">
            <span>Recherche</span>
            <input
              className="admin-select"
              placeholder="Client, véhicule, ville, code promo…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label className="admin-field">
            <span>Trier par</span>
            <select
              className="admin-select"
              value={sort}
              onChange={(e) => setSort(e.target.value as BookingSortKey)}
            >
              <option value="createdAt">Date de création</option>
              <option value="startDate">Date de départ</option>
              <option value="totalPrice">Montant</option>
              <option value="customer">Client</option>
            </select>
          </label>
          <label className="admin-field">
            <span>Ordre</span>
            <select
              className="admin-select"
              value={sortDesc ? "desc" : "asc"}
              onChange={(e) => setSortDesc(e.target.value === "desc")}
            >
              <option value="desc">Décroissant</option>
              <option value="asc">Croissant</option>
            </select>
          </label>
        </div>
      </div>

      <div className="card card-elevated">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Véhicule</th>
                <th>Ville</th>
                <th>Créée</th>
                <th>Période</th>
                <th>Montant</th>
                <th>Réductions</th>
                <th>Statut</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9}>{loading ? "Chargement…" : "Aucune réservation"}</td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className={b.needsAdminValidation ? "admin-row-highlight" : undefined}>
                    <td className="bold">
                      {b.customerName}
                      <br />
                      <span className="admin-table-sub">{b.customerEmail}</span>
                    </td>
                    <td>
                      {b.vehicleLabel}
                      <br />
                      <span className="admin-table-sub">{b.vehicleCategory}</span>
                    </td>
                    <td>{b.agencyCity}</td>
                    <td>
                      <span className="admin-table-sub">
                        {formatDateTime(parseDateTimeInput(b.createdAt))}
                      </span>
                    </td>
                    <td>
                      {formatDateTime(parseDateTimeInput(b.startDate))}
                      <br />
                      <span className="admin-table-sub">
                        → {formatDateTime(parseDateTimeInput(b.endDate))}
                      </span>
                    </td>
                    <td>{formatPrice(b.totalPrice, b.currency)}</td>
                    <td>
                      {b.discountAmount > 0 || b.promotionLabels.length > 0 ? (
                        <BookingPromotionBadges
                          discountAmount={b.discountAmount}
                          currency={b.currency}
                          labels={b.promotionLabels}
                          compact
                        />
                      ) : (
                        <span className="admin-table-muted">—</span>
                      )}
                    </td>
                    <td>
                      {b.needsAdminValidation ? (
                        <div className="admin-booking-actions">
                          <span className={`badge ${bookingStatusBadgeClass("en_attente")}`}>
                            {formatBookingStatus(b.status, { awaitingAdminValidation: true })}
                          </span>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => void onValidate(b.id)}
                          >
                            Valider
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void onReject(b.id)}
                          >
                            Refuser
                          </button>
                        </div>
                      ) : (
                        <select
                          className="admin-select"
                          value={b.status}
                          onChange={(e) => void onStatusChange(b.id, e.target.value)}
                        >
                          {BOOKING_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {formatBookingStatus(s)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-btn"
                        style={{ color: "var(--danger)" }}
                        title="Supprimer définitivement cette réservation"
                        onClick={() => void onDelete(b.id)}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminPanelShell>
  );
}

