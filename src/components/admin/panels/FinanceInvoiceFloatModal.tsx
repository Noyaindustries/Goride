"use client";

import { createPortal } from "react-dom";
import { useEffect } from "react";
import type { AdminBookingRow } from "../admin-types";
import { formatAdminFinancePrice } from "@/lib/admin/finance-currency";

type FinanceInvoiceFloatModalProps = {
  open: boolean;
  bookings: AdminBookingRow[];
  bookingId: string;
  saving: boolean;
  onBookingIdChange: (id: string) => void;
  onClose: () => void;
  onSubmit: () => void;
};

export function FinanceInvoiceFloatModal({
  open,
  bookings,
  bookingId,
  saving,
  onBookingIdChange,
  onClose,
  onSubmit,
}: FinanceInvoiceFloatModalProps) {
  const candidates = bookings.filter((b) => b.status !== "annulee");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose, saving]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div className="admin-float-overlay" role="presentation" onClick={() => !saving && onClose()}>
      <div
        className="admin-float-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="finance-invoice-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="admin-float-panel__head">
          <div>
            <h2 id="finance-invoice-title" className="admin-float-panel__title">
              Émettre une facture
            </h2>
            <p className="admin-float-panel__sub">
              Sélectionnez une réservation confirmée ou en cours pour générer la facture client.
            </p>
          </div>
          <button
            type="button"
            className="admin-float-panel__close"
            aria-label="Fermer"
            onClick={onClose}
            disabled={saving}
          >
            <i className="fas fa-times" aria-hidden />
          </button>
        </header>

        <form
          className="admin-float-form"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <label className="admin-field admin-field--full">
            <span>Réservation *</span>
            <select
              className="admin-select"
              value={bookingId}
              onChange={(e) => onBookingIdChange(e.target.value)}
              required
            >
              <option value="">Choisir une réservation…</option>
              {candidates.slice(0, 80).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.customerName} — {b.vehicleLabel} ({formatAdminFinancePrice(b.totalPrice, b.currency)})
                </option>
              ))}
            </select>
          </label>

          <div className="admin-float-form__actions">
            <button type="button" className="btn btn-outline" onClick={onClose} disabled={saving}>
              Annuler
            </button>
            <button type="submit" className="btn btn-gold" disabled={saving || !bookingId}>
              {saving ? "Émission…" : "Émettre la facture"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}
