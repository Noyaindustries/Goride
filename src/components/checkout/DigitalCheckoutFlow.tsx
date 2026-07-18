"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { CheckoutPublicState } from "@/lib/checkout/types";
import type { ReturnChecklistItem } from "@/lib/checkout/types";
import { formatDateTime, formatPrice } from "@/lib/format";
import { notifyApiResponse, toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { sanitizeTrustedRichHtml } from "@/lib/security/sanitize-html";

const STEPS = [
  { id: "welcome", label: "Accueil" },
  { id: "inspection", label: "Inspection" },
  { id: "damage_review", label: "Dommages IA" },
  { id: "fees", label: "Frais" },
  { id: "invoice", label: "Facture" },
  { id: "completed", label: "Terminé" },
] as const;

type DigitalCheckoutFlowProps = {
  bookingId: string;
};

export function DigitalCheckoutFlow({ bookingId }: DigitalCheckoutFlowProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [state, setState] = useState<CheckoutPublicState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [checklist, setChecklist] = useState<ReturnChecklistItem[]>([]);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [fuelAtReturn, setFuelAtReturn] = useState("50");
  const [odometer, setOdometer] = useState("");
  const [started, setStarted] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkout`);
      if (!res.ok) throw new Error("Impossible de charger le check-out");
      const data = (await res.json()) as CheckoutPublicState;
      setState(data);
      setChecklist(data.inspection.checklist);
      setNotes(data.inspection.notes ?? "");
      if (data.inspection.fuelAtReturn != null) {
        setFuelAtReturn(String(data.inspection.fuelAtReturn));
      }
      if (data.inspection.odometerAtReturn != null) {
        setOdometer(String(data.inspection.odometerAtReturn));
      }
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (searchParams.get("paid") === "1") void load();
  }, [searchParams, load]);

  async function submitInspection() {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("notes", notes);
    form.set("fuelAtReturn", fuelAtReturn);
    if (odometer.trim()) form.set("odometerAtReturn", odometer.trim());
    form.set("checklist", JSON.stringify(checklist.map((c) => ({ id: c.id, checked: c.checked }))));
    photos.forEach((file, i) => form.append(`photo${i}`, file));
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkout/inspection`, {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Inspection refusée");
      toastOnSuccess("Inspection validée — analyse des dommages en cours.");
      setPhotos([]);
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function acceptFees() {
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkout/fees`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Échec");
      const inv = await fetch(`/api/bookings/${bookingId}/checkout/invoice`, { method: "POST" });
      const invData = (await inv.json()) as { error?: string };
      if (!inv.ok) throw new Error(invData.error ?? "Facture impossible");
      toastOnSuccess("Frais acceptés — facture générée.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function payBalance() {
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkout/pay-balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethodId: "card_visa" }),
      });
      const data = (await res.json()) as { error?: string; url?: string; type?: string };
      if (!res.ok) throw new Error(data.error ?? "Paiement impossible");
      if (data.type === "stripe" && data.url) {
        window.location.href = data.url;
        return;
      }
      toastOnSuccess("Paiement enregistré.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function finalize() {
    setBusy(true);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkout/complete`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Finalisation impossible");
      toastOnSuccess("Retour du véhicule finalisé.");
      await load();
      router.push("/compte/reservations");
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-zinc-200" />;
  }

  if (!state) {
    return <p className="text-red-700">{error ?? "État indisponible"}</p>;
  }

  const displayStep =
    started && state.currentStep === "welcome" ? "inspection" : state.currentStep;
  const stepIndex = STEPS.findIndex((s) => s.id === displayStep);

  if (state.bookingStatus === "terminee" || state.currentStep === "completed") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <h2 className="text-xl font-bold text-emerald-900">Retour enregistré</h2>
        <p className="mt-2 text-sm text-emerald-800">
          {state.invoice.number
            ? `Facture ${state.invoice.number} disponible ci-dessous.`
            : "Votre location est terminée."}
        </p>
        {state.invoice.html ? (
          <div
            className="checkout-invoice mt-6 max-h-96 overflow-y-auto rounded-xl border bg-white p-4 text-left text-sm"
            dangerouslySetInnerHTML={{ __html: sanitizeTrustedRichHtml(state.invoice.html) }}
          />
        ) : null}
        <Link href="/compte/reservations" className="mt-6 inline-block text-emerald-700 underline">
          Mes réservations
        </Link>
      </div>
    );
  }

  if (state.bookingStatus !== "en_cours") {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center">
        <p className="font-medium">Cette réservation n&apos;est pas en cours de location.</p>
        <Link href="/compte/reservations" className="mt-4 inline-block text-emerald-700 underline">
          Retour
        </Link>
      </div>
    );
  }

  return (
    <div className="rental-flow space-y-6">
      <div className="flex flex-wrap gap-2">
        {STEPS.map((s, i) => (
          <span
            key={s.id}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              i <= stepIndex ? "bg-emerald-600 text-white" : "bg-zinc-100 text-zinc-500"
            }`}
          >
            {s.label}
          </span>
        ))}
      </div>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}

      {displayStep === "welcome" && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-zinc-900">Retour du véhicule</h1>
          <p className="mt-2 text-sm text-zinc-600">
            {state.vehicle.label} · {state.vehicle.licensePlate} — {state.agency.name}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Fin prévue : {formatDateTime(state.booking.endDate)}
          </p>
          <ul className="mt-4 list-inside list-disc text-sm text-zinc-700">
            <li>Inspection photo guidée</li>
            <li>Détection automatique des dommages par IA</li>
            <li>Calcul des frais supplémentaires</li>
            <li>Facture instantanée</li>
          </ul>
          {!state.aiEnabled ? (
            <p className="mt-3 text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
              Mode simulation IA — ajoutez OPENAI_API_KEY pour l&apos;analyse vision.
            </p>
          ) : null}
          <button
            type="button"
            className="mt-6 w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white"
            onClick={() => setStarted(true)}
          >
            Commencer le check-out
          </button>
        </section>
      )}

      {state.currentStep === "inspection" && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold">Inspection de retour</h2>
          <p className="text-sm text-zinc-600">
            Minimum {state.inspection.minPhotos} photos (comparez avec la prise en main).
          </p>
          {state.pickupPhotos.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-2">
              {state.pickupPhotos.slice(0, 4).map((url) => (
                <div key={url} className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg">
                  <Image src={url} alt="Prise en main" fill className="object-cover" unoptimized />
                </div>
              ))}
            </div>
          ) : null}
          <label className="block text-sm font-medium">
            Photos de retour
            <input
              type="file"
              accept="image/*"
              multiple
              className="mt-1 block w-full text-sm"
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
            />
          </label>
          <label className="block text-sm font-medium">
            Niveau carburant / charge (%)
            <input
              type="number"
              min={0}
              max={100}
              value={fuelAtReturn}
              onChange={(e) => setFuelAtReturn(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2"
            />
            {state.booking.fuelAtPickup != null ? (
              <span className="text-xs text-zinc-500">
                {" "}
                — départ : {state.booking.fuelAtPickup} %
              </span>
            ) : null}
          </label>
          <label className="block text-sm font-medium">
            Kilométrage compteur (optionnel)
            <input
              type="number"
              value={odometer}
              onChange={(e) => setOdometer(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2"
            />
          </label>
          <ul className="space-y-2">
            {checklist.map((item) => (
              <li key={item.id}>
                <label className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() =>
                      setChecklist((prev) =>
                        prev.map((c) =>
                          c.id === item.id ? { ...c, checked: !c.checked } : c,
                        ),
                      )
                    }
                    className="mt-1"
                  />
                  {item.label}
                </label>
              </li>
            ))}
          </ul>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Remarques (optionnel)"
            className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
            rows={2}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitInspection()}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Analyse IA en cours…" : "Valider et analyser les dommages"}
          </button>
        </section>
      )}

      {displayStep === "damage_review" && state.damageAnalysis && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold">Analyse IA des dommages</h2>
          <p className="text-sm text-zinc-600">{state.damageAnalysis.summary}</p>
          <p className="text-xs text-zinc-500">
            Source : {state.damageAnalysis.source === "openai" ? "Vision IA" : "Simulation"} ·
            confiance {(state.damageAnalysis.confidence * 100).toFixed(0)} %
          </p>
          {state.damageAnalysis.damages.length === 0 ? (
            <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Aucun nouveau dommage détecté.
            </p>
          ) : (
            <ul className="space-y-2">
              {state.damageAnalysis.damages.map((d) => (
                <li key={d.id} className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm">
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-zinc-600">{d.description}</p>
                  <p className="mt-1 text-xs">
                    {d.location} · {d.severity} · estimé{" "}
                    {formatPrice(d.estimatedCost, state.booking.currency)}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                const res = await fetch(`/api/bookings/${bookingId}/checkout/acknowledge-damage`, {
                  method: "POST",
                });
                if (await notifyApiResponse(res, { successMessage: "Analyse des dommages validée." })) {
                  await load();
                }
              } catch (e) {
                setError(toastOnError(e));
              } finally {
                setBusy(false);
              }
            }}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white"
          >
            Continuer vers les frais
          </button>
        </section>
      )}

      {displayStep === "fees" && state.fees && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold">Frais supplémentaires</h2>
          {state.fees.lines.length === 0 ? (
            <p className="text-sm text-emerald-700">Aucun frais supplémentaire.</p>
          ) : (
            <ul className="divide-y divide-zinc-100 text-sm">
              {state.fees.lines.map((l) => (
                <li key={l.id} className="flex justify-between py-2">
                  <span>{l.label}</span>
                  <span className="font-medium">
                    {formatPrice(l.amount, state.fees!.currency)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="text-lg font-bold text-zinc-900">
            Total : {formatPrice(state.fees.subtotal, state.fees.currency)}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => void acceptFees()}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white"
          >
            {busy ? "Génération facture…" : "Accepter et générer la facture"}
          </button>
        </section>
      )}

      {displayStep === "invoice" && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-lg font-semibold">Facture instantanée</h2>
          {state.invoice.number ? (
            <p className="text-sm text-zinc-600">N° {state.invoice.number}</p>
          ) : null}
          {state.invoice.html ? (
            <div
              className="checkout-invoice max-h-80 overflow-y-auto rounded-xl border bg-zinc-50 p-4 text-sm prose prose-sm max-w-none"
              dangerouslySetInnerHTML={{ __html: sanitizeTrustedRichHtml(state.invoice.html) }}
            />
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  const res = await fetch(`/api/bookings/${bookingId}/checkout/invoice`, {
                    method: "POST",
                  });
                  if (await notifyApiResponse(res, { successMessage: "Facture générée." })) {
                    await load();
                  }
                } catch (e) {
                  setError(toastOnError(e));
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full rounded-xl border border-zinc-200 py-3 text-sm font-medium"
            >
              Générer la facture
            </button>
          )}
          {state.invoice.balanceDue > 0 && !state.invoice.balancePaid ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void payBalance()}
              className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white"
            >
              Payer {formatPrice(state.invoice.balanceDue, state.booking.currency)}
            </button>
          ) : null}
          <button
            type="button"
            disabled={
              busy ||
              (state.invoice.balanceDue > 0 && !state.invoice.balancePaid)
            }
            onClick={() => void finalize()}
            className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            Finaliser le retour
          </button>
        </section>
      )}
    </div>
  );
}
