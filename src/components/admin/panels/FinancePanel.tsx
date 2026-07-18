"use client";

import { useMemo, useRef, useState } from "react";
import { AdminKpiGrid } from "../AdminKpiGrid";
import { AdminPanelShell } from "../AdminPanelShell";
import { paymentStatusBadgeClass } from "../admin-kpis";
import type { KpiCard } from "../admin-data";
import type { AdminBookingRow, AdminPaymentRow } from "../admin-types";
import type { AdminFinanceData } from "@/lib/admin/types";
import type { PaymentBreakdownEntry, PaymentChartStats } from "@/lib/admin-chart-data";
import { formatAdminFinancePrice } from "@/lib/admin/finance-currency";
import { formatDate } from "@/lib/format";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import {
  countFinanceFilters,
  exportPaymentsCsv,
  filterPaymentsList,
  getFailedPayments,
  getLargestPayments,
  getPendingInvoices,
  getPendingPayments,
  PAYMENT_METHOD_FILTERS,
  PAYMENT_STATUS_FILTERS,
  paymentMethodLabel,
  paymentStatusLabel,
  sumFilteredAmount,
  type PaymentMethodFilter,
  type PaymentQuickFilter,
  type PaymentSortKey,
  type PaymentStatusFilter,
} from "@/lib/admin/finance-panel-data";
import { FinanceCharts } from "./FinanceCharts";
import { FinanceHighlights } from "./FinanceHighlights";
import { FinanceInvoiceFloatModal } from "./FinanceInvoiceFloatModal";
import { FinanceTreasuryReconciliation } from "./FinanceTreasuryReconciliation";

type FinancePanelProps = {
  active: boolean;
  kpis: KpiCard[];
  finance: AdminFinanceData | null;
  payments: AdminPaymentRow[];
  bookings: AdminBookingRow[];
  paymentBreakdown: PaymentBreakdownEntry[];
  paymentStats: PaymentChartStats;
  onFinanceReload?: () => void;
};

function downloadExport(type: "accounting" | "vat") {
  window.location.href = `/api/admin/finance/export?type=${type}`;
}

export function FinancePanel({
  active,
  kpis,
  finance,
  payments,
  bookings,
  paymentBreakdown,
  paymentStats,
  onFinanceReload,
}: FinancePanelProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [invoiceBookingId, setInvoiceBookingId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentStatusFilter>("all");
  const [methodFilter, setMethodFilter] = useState<PaymentMethodFilter>("all");
  const [quickFilter, setQuickFilter] = useState<PaymentQuickFilter>("all");
  const [sort, setSort] = useState<PaymentSortKey>("createdAt");
  const [sortDesc, setSortDesc] = useState(true);

  const counts = useMemo(() => countFinanceFilters(payments), [payments]);
  const pendingPayments = useMemo(() => getPendingPayments(payments), [payments]);
  const failedPayments = useMemo(() => getFailedPayments(payments), [payments]);
  const largestPayments = useMemo(() => getLargestPayments(payments), [payments]);
  const pendingInvoices = useMemo(() => getPendingInvoices(finance), [finance]);

  const filtered = useMemo(
    () =>
      filterPaymentsList(payments, {
        search,
        statusFilter,
        methodFilter,
        quickFilter,
        sort,
        sortDesc,
      }),
    [payments, search, statusFilter, methodFilter, quickFilter, sort, sortDesc],
  );

  const filteredTotal = useMemo(() => sumFilteredAmount(filtered), [filtered]);

  function scrollToList() {
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function applyQuickFilter(next: PaymentQuickFilter) {
    setQuickFilter(next);
    if (next === "paid") setStatusFilter("paye");
    if (next === "pending") setStatusFilter("en_attente");
    if (next === "failed") setStatusFilter("echoue");
    scrollToList();
  }

  function focusPayment(id: string) {
    setHighlightId(id);
    setSearch("");
    setQuickFilter("all");
    scrollToList();
    window.setTimeout(() => setHighlightId(null), 4000);
  }

  async function emitInvoice() {
    if (!invoiceBookingId) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/finance/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: invoiceBookingId }),
      });
      const data = (await res.json()) as { error?: string; reference?: string };
      if (!res.ok) throw new Error(data.error ?? "Échec");
      const msg = `Facture émise : ${data.reference ?? "OK"}`;
      toastOnSuccess(msg);
      setMessage(msg);
      setInvoiceOpen(false);
      setInvoiceBookingId("");
      onFinanceReload?.();
    } catch (e) {
      setMessage(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function validateVatPeriod() {
    if (!window.confirm("Valider la période TVA courante pour la déclaration DGI ?")) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/finance", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "validate_vat_period" }),
      });
      if (!res.ok) throw new Error("Validation impossible");
      const msg = "Période TVA validée et journalisée.";
      toastOnSuccess(msg);
      setMessage(msg);
      onFinanceReload?.();
    } catch {
      const msg = "Impossible de valider la période.";
      toast.error(msg);
      setMessage(msg);
    } finally {
      setBusy(false);
    }
  }

  const healthWarn =
    counts.pending > 0 ||
    counts.failed > 0 ||
    (finance?.vat.declarationStatus === "a_preparer" && (finance?.vat.netPayable ?? 0) > 0);

  return (
    <AdminPanelShell
      active={active}
      id="panel-finance"
      tag="Administration"
      icon="fa-coins"
      title="Gestion financière"
      subtitle={`${filtered.length} paiement(s) affiché(s) · ${formatAdminFinancePrice(filteredTotal)}`}
      actions={
        <>
          <button type="button" className="btn btn-outline" onClick={() => onFinanceReload?.()}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
          <button type="button" className="btn btn-outline" onClick={() => downloadExport("vat")}>
            <i className="fas fa-file-invoice" aria-hidden /> Export TVA
          </button>
          <button type="button" className="btn btn-outline" onClick={() => downloadExport("accounting")}>
            <i className="fas fa-file-export" aria-hidden /> Export comptable
          </button>
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => {
              setInvoiceBookingId("");
              setInvoiceOpen(true);
            }}
            disabled={!bookings.length}
          >
            <i className="fas fa-plus" aria-hidden /> Nouvelle facture
          </button>
        </>
      }
    >
      <FinanceCharts active={active} payments={payments} finance={finance} />

      <p className="admin-finance-currency-note">
        Tous les montants sont affichés en <strong>francs CFA (FCFA)</strong>.
        {finance?.generatedAt ? (
          <>
            {" "}
            · Données ops du {formatDate(finance.generatedAt)}
          </>
        ) : null}
      </p>

      {message ? <p className="admin-finance-message">{message}</p> : null}

      <div className="admin-welcome-banner admin-finance-banner">
        <div className="admin-welcome-text">
          <h2>Trésorerie & conformité</h2>
          <p>
            <strong>{counts.paye}</strong> paiement(s) réussi(s) ·{" "}
            <strong>{formatAdminFinancePrice(finance?.treasury.balance ?? 0)}</strong> solde estimé
          </p>
          <span className={`admin-health-pill admin-health-pill--${healthWarn ? "warn" : "ok"}`}>
            {healthWarn
              ? `${counts.pending} en attente · ${counts.failed} échec(s)`
              : "Flux financiers sous contrôle"}
          </span>
        </div>
        <div className="admin-welcome-alerts">
          {counts.pending > 0 ? (
            <button type="button" className="admin-alert-pill warn" onClick={() => applyQuickFilter("pending")}>
              {counts.pending} paiement(s) en attente
            </button>
          ) : (
            <span className="admin-alert-pill ok">Encaissements à jour</span>
          )}
          {counts.failed > 0 ? (
            <button type="button" className="admin-alert-pill danger" onClick={() => applyQuickFilter("failed")}>
              {counts.failed} échec(s)
            </button>
          ) : null}
          {finance?.vat.declarationStatus === "a_preparer" ? (
            <span className="admin-alert-pill warn">TVA à déclarer</span>
          ) : (
            <span className="admin-alert-pill ok">TVA à jour</span>
          )}
        </div>
      </div>

      <AdminKpiGrid items={kpis} />

      <div className="admin-module-grid admin-finance-modules">
        {(
          [
            { id: "all" as const, label: "Toutes transactions", value: counts.all, hint: "Historique complet", tone: "gold", icon: "fa-receipt" },
            { id: "paid" as const, label: "Payées", value: counts.paid, hint: "Encaissements confirmés", tone: "success", icon: "fa-circle-check" },
            { id: "pending" as const, label: "En attente", value: counts.pending, hint: "À confirmer", tone: "warning", icon: "fa-hourglass-half" },
            { id: "failed" as const, label: "Échouées", value: counts.failed, hint: "Relance client", tone: "danger", icon: "fa-triangle-exclamation" },
            { id: "week" as const, label: "7 derniers jours", value: counts.week, hint: "Activité récente", tone: "info", icon: "fa-calendar-week" },
            { id: "high_amount" as const, label: "Montants élevés", value: counts.high_amount, hint: "≥ 75 000 FCFA", tone: "gold", icon: "fa-arrow-trend-up" },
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

      <FinanceHighlights
        pending={pendingPayments}
        failed={failedPayments}
        largest={largestPayments}
        pendingInvoices={pendingInvoices}
        onFocusPayment={focusPayment}
      />

      <div className="admin-finance-charts">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Évolution du chiffre d&apos;affaires</span>
              <span className="card-sub">30 derniers jours — données réelles (M FCFA)</span>
            </div>
          </div>
          <div className="chart-wrap">
            <canvas id="chartRevenue" />
          </div>
        </div>

        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Statut des paiements</span>
              <span className="card-sub">Répartition du portefeuille</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartFinanceStatus" />
          </div>
        </div>

        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Modes de règlement</span>
              <span className="card-sub">Par canal de paiement</span>
            </div>
          </div>
          <div className="admin-finance-payment-split">
            <div className="admin-finance-payment-split__chart">
              <canvas id="chartPayments" width={130} height={130} />
            </div>
            <div className="admin-finance-payment-split__legend">
              {paymentBreakdown.length === 0 ? (
                <p className="card-sub">Aucun paiement enregistré</p>
              ) : (
                paymentBreakdown.map((entry) => (
                  <div className="agency-row" key={entry.method}>
                    <div className="agency-dot" style={{ background: entry.color }} />
                    <span className="agency-name">{entry.label}</span>
                    <span className="agency-val">{entry.pct}%</span>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="admin-finance-payment-stats">
            <div className="mini-stat-row">
              <div className="mini-stat">
                <div className="n admin-finance-stat-gold">
                  {paymentStats.successRate.toLocaleString("fr-FR")}%
                </div>
                <div className="l">Taux succès</div>
              </div>
              <div className="mini-stat">
                <div className="n">{paymentStats.weekTransactions.toLocaleString("fr-FR")}</div>
                <div className="l">Transactions (7j)</div>
              </div>
              <div className="mini-stat">
                <div className="n">{formatAdminFinancePrice(paymentStats.avgBasket)}</div>
                <div className="l">Panier moyen</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-finance-charts admin-finance-charts--secondary">
        <div className="card card-lg card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Flux de trésorerie</span>
              <span className="card-sub">Mois en cours (FCFA)</span>
            </div>
          </div>
          <div className="chart-wrap chart-wrap--compact">
            <canvas id="chartFinanceTreasury" />
          </div>
        </div>
      </div>

      <FinanceTreasuryReconciliation finance={finance} />

      <div className="grid-2 admin-finance-accounting">
        <div className="card card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Comptabilité intégrée</span>
              <span className="card-sub">
                {finance?.vat.periodLabel ?? "Bilan simplifié"} — rapprochement{" "}
                {finance ? `${finance.reconciliation.matchedRate}%` : "—"}
              </span>
            </div>
          </div>
          <div>
            <div className="account-row">
              <span className="account-label">Produits d&apos;exploitation</span>
              <div>
                <span className="account-val">
                  {formatAdminFinancePrice(finance?.accounting[0]?.amount ?? 0)}
                </span>
                <span className="account-sub">{finance?.accounting[0]?.sublabel ?? ""}</span>
              </div>
            </div>
            <div className="account-row">
              <span className="account-label">Charges variables</span>
              <div>
                <span className="account-val account-val--danger">
                  {formatAdminFinancePrice(Math.abs(finance?.accounting[1]?.amount ?? 0))}
                </span>
                <span className="account-sub">{finance?.accounting[1]?.sublabel ?? ""}</span>
              </div>
            </div>
            <div className="account-row">
              <span className="account-label">Charges fixes</span>
              <div>
                <span className="account-val account-val--danger">
                  {formatAdminFinancePrice(Math.abs(finance?.accounting[2]?.amount ?? 0))}
                </span>
                <span className="account-sub">{finance?.accounting[2]?.sublabel ?? ""}</span>
              </div>
            </div>
            <div className="account-row">
              <span className="account-label">Amortissements</span>
              <div>
                <span className="account-val account-val--danger">
                  {formatAdminFinancePrice(Math.abs(finance?.accounting[3]?.amount ?? 0))}
                </span>
                <span className="account-sub">{finance?.accounting[3]?.sublabel ?? ""}</span>
              </div>
            </div>
            <div className="account-row account-row--total">
              <span className="account-label account-label--strong">Résultat net</span>
              <div>
                <span className="account-val account-val--gold">
                  {formatAdminFinancePrice(finance?.netResult ?? 0)}
                </span>
                <span className="account-sub account-sub--gold">
                  {finance ? `${finance.marginPercent}% marge` : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="card card-elevated">
          <div className="card-header">
            <div>
              <span className="card-title">Factures récentes</span>
              <span className="card-sub">En attente et émises</span>
            </div>
            <span className="badge pending">
              {finance?.recentInvoices.filter((i) => i.status === "En attente").length ?? 0} en attente
            </span>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Réf.</th>
                  <th>Client</th>
                  <th>Montant</th>
                  <th>Statut</th>
                  <th>Échéance</th>
                  <th>PDF</th>
                </tr>
              </thead>
              <tbody>
                {!finance?.recentInvoices.length ? (
                  <tr>
                    <td colSpan={6}>Aucune facture</td>
                  </tr>
                ) : (
                  finance.recentInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="bold">{inv.reference}</td>
                      <td>{inv.customerName}</td>
                      <td className="bold">{formatAdminFinancePrice(inv.amount)}</td>
                      <td>
                        <span
                          className={`badge ${
                            inv.status === "Payée"
                              ? "active"
                              : inv.status === "Annulée"
                                ? "inactive"
                                : "pending"
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td>{inv.dueLabel}</td>
                      <td>
                        <a
                          className="admin-finance-pdf-link"
                          href={`/api/admin/finance/invoices/${inv.id}/pdf`}
                          download
                        >
                          Télécharger
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card card-elevated admin-finance-vat">
        <div className="card-header">
          <div>
            <span className="card-title">Gestion TVA</span>
            <span className="card-sub">
              {finance?.vat.periodLabel ?? "Période courante"} — DGI Côte d&apos;Ivoire ({finance?.vat.ratePercent ?? 18}
              %)
            </span>
          </div>
          <div className="admin-finance-vat__actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => downloadExport("vat")}>
              Télécharger déclaration
            </button>
            <button
              type="button"
              className="btn btn-gold btn-sm"
              disabled={busy || finance?.vat.declarationStatus === "a_jour"}
              onClick={() => void validateVatPeriod()}
            >
              Valider période
            </button>
          </div>
        </div>
        <div className="grid-4 admin-finance-vat__grid">
          <div className="mini-stat admin-finance-mini-stat">
            <div className="n admin-finance-stat-gold">{formatAdminFinancePrice(finance?.vat.collected ?? 0)}</div>
            <div className="l">TVA collectée</div>
          </div>
          <div className="mini-stat admin-finance-mini-stat">
            <div className="n">{formatAdminFinancePrice(finance?.vat.deductible ?? 0)}</div>
            <div className="l">TVA déductible</div>
          </div>
          <div className="mini-stat admin-finance-mini-stat">
            <div className="n">{formatAdminFinancePrice(finance?.vat.netPayable ?? 0)}</div>
            <div className="l">TVA nette à reverser</div>
          </div>
          <div className="mini-stat admin-finance-mini-stat admin-finance-mini-stat--ok">
            <div className="n admin-finance-stat-success">
              {finance?.vat.declarationStatus === "a_jour" ? "À jour" : "À préparer"}
            </div>
            <div className="l">Statut déclaration DGI</div>
          </div>
        </div>
      </div>

      <div className="card card-elevated" ref={listRef} id="finance-payments-list">
        <div className="card-header">
          <div>
            <span className="card-title">Journal des paiements</span>
            <span className="card-sub">
              {filtered.length} résultat(s) · total {formatAdminFinancePrice(filteredTotal)}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => exportPaymentsCsv(filtered)}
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
              placeholder="Client, véhicule, mode…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Rechercher un paiement"
            />
          </div>
          <div className="admin-bookings-filters">
            {PAYMENT_STATUS_FILTERS.map((f) => (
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
                {f.id !== "all" ? ` (${counts[f.id]})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="admin-bookings-filters admin-bookings-filters--secondary">
          {PAYMENT_METHOD_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`admin-filter-chip admin-filter-chip--muted${methodFilter === f.id ? " active" : ""}`}
              onClick={() => setMethodFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="admin-bookings-sort">
          <span className="admin-bookings-sort__label">Trier par</span>
          {(
            [
              { key: "createdAt" as const, label: "Date" },
              { key: "amount" as const, label: "Montant" },
              { key: "customer" as const, label: "Client" },
              { key: "method" as const, label: "Mode" },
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

        <div className="table-wrap admin-finance-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Client</th>
                <th>Véhicule</th>
                <th>Montant</th>
                <th>Méthode</th>
                <th>Statut</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6}>Aucun paiement pour ces filtres</td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr
                    key={p.id}
                    className={highlightId === p.id ? "admin-row-highlight" : undefined}
                  >
                    <td className="bold">{p.customerName}</td>
                    <td>{p.vehicleLabel}</td>
                    <td className="bold">{formatAdminFinancePrice(p.amount, p.currency)}</td>
                    <td>{paymentMethodLabel(p.method)}</td>
                    <td>
                      <span className={`badge ${paymentStatusBadgeClass(p.status)}`}>
                        {paymentStatusLabel(p.status)}
                      </span>
                    </td>
                    <td>{formatDate(p.paidAt ?? p.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <FinanceInvoiceFloatModal
        open={invoiceOpen}
        bookings={bookings}
        bookingId={invoiceBookingId}
        saving={busy}
        onBookingIdChange={setInvoiceBookingId}
        onClose={() => setInvoiceOpen(false)}
        onSubmit={() => void emitInvoice()}
      />
    </AdminPanelShell>
  );
}
