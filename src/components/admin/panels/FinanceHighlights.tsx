"use client";

import type { AdminPaymentRow } from "../admin-types";
import type { AdminFinanceData } from "@/lib/admin/types";
import {
  formatAdminFinancePrice,
} from "@/lib/admin/finance-currency";
import {
  paymentMethodLabel,
  paymentStatusLabel,
} from "@/lib/admin/finance-panel-data";
import { formatDate } from "@/lib/format";

type FinanceHighlightsProps = {
  pending: AdminPaymentRow[];
  failed: AdminPaymentRow[];
  largest: AdminPaymentRow[];
  pendingInvoices: NonNullable<AdminFinanceData["recentInvoices"]>;
  onFocusPayment: (id: string) => void;
};

function PaymentMiniRow({
  payment,
  extra,
  onClick,
}: {
  payment: AdminPaymentRow;
  extra?: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <li className="admin-finance-mini">
      <button type="button" className="admin-finance-mini__main" onClick={onClick}>
        <span className="bold">{payment.customerName}</span>
        <span className="card-sub">{payment.vehicleLabel}</span>
      </button>
      <span className="admin-finance-mini__amount">
        {formatAdminFinancePrice(payment.amount, payment.currency)}
      </span>
      {extra ? <span className="admin-finance-mini__meta">{extra}</span> : null}
    </li>
  );
}

export function FinanceHighlights({
  pending,
  failed,
  largest,
  pendingInvoices,
  onFocusPayment,
}: FinanceHighlightsProps) {
  if (!pending.length && !failed.length && !largest.length && !pendingInvoices.length) {
    return null;
  }

  return (
    <section className="admin-finance-highlights">
      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Paiements en attente</span>
            <span className="card-sub">À encaisser ou confirmer</span>
          </div>
          <span className="badge pending">{pending.length}</span>
        </header>
        {pending.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun paiement en attente</p>
        ) : (
          <ul className="admin-finance-mini-list">
            {pending.map((p) => (
              <PaymentMiniRow
                key={p.id}
                payment={p}
                extra={
                  <span>
                    {paymentMethodLabel(p.method)} · {formatDate(p.createdAt)}
                  </span>
                }
                onClick={() => onFocusPayment(p.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Échecs récents</span>
            <span className="card-sub">À relancer ou investiguer</span>
          </div>
          <span className="badge danger">{failed.length}</span>
        </header>
        {failed.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun échec récent</p>
        ) : (
          <ul className="admin-finance-mini-list">
            {failed.map((p) => (
              <PaymentMiniRow
                key={p.id}
                payment={p}
                extra={
                  <span>
                    {paymentStatusLabel(p.status)} · {formatDate(p.createdAt)}
                  </span>
                }
                onClick={() => onFocusPayment(p.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Montants élevés</span>
            <span className="card-sub">Top transactions</span>
          </div>
        </header>
        {largest.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune transaction</p>
        ) : (
          <ul className="admin-finance-mini-list">
            {largest.map((p) => (
              <PaymentMiniRow
                key={p.id}
                payment={p}
                extra={
                  <span className={`badge ${p.status === "paye" ? "active" : "pending"}`}>
                    {paymentStatusLabel(p.status)}
                  </span>
                }
                onClick={() => onFocusPayment(p.id)}
              />
            ))}
          </ul>
        )}
      </article>

      <article className="card card-elevated">
        <header className="card-header">
          <div>
            <span className="card-title">Factures en attente</span>
            <span className="card-sub">Émission ou règlement</span>
          </div>
          <span className="badge pending">{pendingInvoices.length}</span>
        </header>
        {pendingInvoices.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Toutes les factures sont à jour</p>
        ) : (
          <ul className="admin-finance-mini-list">
            {pendingInvoices.map((inv) => (
              <li key={inv.id} className="admin-finance-mini">
                <div className="admin-finance-mini__main">
                  <span className="bold">{inv.reference}</span>
                  <span className="card-sub">{inv.customerName}</span>
                </div>
                <span className="admin-finance-mini__amount">
                  {formatAdminFinancePrice(inv.amount)}
                </span>
                <span className="admin-finance-mini__meta">Échéance {inv.dueLabel}</span>
              </li>
            ))}
          </ul>
        )}
      </article>
    </section>
  );
}
