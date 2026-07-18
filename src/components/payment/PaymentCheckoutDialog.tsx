"use client";

import { useState } from "react";
import { ManualPaymentPanel } from "@/components/payment/ManualPaymentPanel";
import { PaymentMethodPicker } from "@/components/payment/PaymentMethodPicker";
import { startBookingPayment } from "@/lib/payment/client-checkout";
import { isHostedPaymentRedirect, type CheckoutResult, type PaymentMethodId } from "@/lib/payment/types";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { LegalAcceptanceBlock } from "@/components/legal/LegalAcceptanceBlock";
import { toast } from "@/lib/toast";

type PaymentCheckoutDialogProps = {
  bookingId: string;
  open: boolean;
  onClose: () => void;
};

export function PaymentCheckoutDialog({ bookingId, open, onClose }: PaymentCheckoutDialogProps) {
  const [methodId, setMethodId] = useState<PaymentMethodId>("card_visa");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualResult, setManualResult] = useState<Extract<CheckoutResult, { type: "manual" }> | null>(
    null,
  );
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);

  if (!open) return null;

  async function handleSubmit() {
    if (!acceptedTerms) {
      setTermsError(true);
      toast.error("Acceptez les conditions de location avant de payer.");
      return;
    }
    setTermsError(false);
    setLoading(true);
    setError(null);
    setManualResult(null);
    try {
      const result = await startBookingPayment(bookingId, methodId);
      if (isHostedPaymentRedirect(result)) {
        window.location.href = result.url;
        return;
      }
      setManualResult(result);
      toastOnSuccess("Instructions de paiement affichées.");
    } catch (e) {
      setError(toastOnError(e, "Erreur de paiement"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-dialog-title"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 id="payment-dialog-title" className="text-lg font-semibold text-zinc-900">
            Choisir un mode de paiement
          </h2>
          <button
            type="button"
            className="rounded-lg px-2 py-1 text-zinc-500 hover:bg-zinc-100"
            onClick={onClose}
            aria-label="Fermer"
          >
            ×
          </button>
        </div>

        {manualResult ? (
          <div className="space-y-4">
            <ManualPaymentPanel instructions={manualResult.instructions} />
            <a
              href={manualResult.redirectUrl}
              className="block w-full rounded-xl bg-emerald-600 py-3 text-center text-sm font-semibold text-white"
            >
              Voir ma réservation
            </a>
          </div>
        ) : (
          <>
            <PaymentMethodPicker value={methodId} onChange={setMethodId} disabled={loading} />
            <LegalAcceptanceBlock
              checked={acceptedTerms}
              onChange={(v) => {
                setAcceptedTerms(v);
                if (v) setTermsError(false);
              }}
              showError={termsError}
            />
            {error ? (
              <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>
            ) : null}
            <button
              type="button"
              className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-60"
              disabled={loading || !acceptedTerms}
              onClick={() => void handleSubmit()}
            >
              {loading ? "Traitement…" : "Continuer vers le paiement"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
