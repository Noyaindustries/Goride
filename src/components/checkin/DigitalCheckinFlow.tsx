"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { SignaturePad } from "@/components/checkin/SignaturePad";
import type { CheckinPublicState, InspectionChecklistItem } from "@/lib/checkin/types";
import { formatDateTime, formatPrice } from "@/lib/format";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import { sanitizeTrustedRichHtml } from "@/lib/security/sanitize-html";

const STEPS = [
  { id: "welcome", label: "Accueil" },
  { id: "inspection", label: "Inspection" },
  { id: "contract", label: "Contrat" },
  { id: "tutorial", label: "Tutoriel" },
  { id: "virtual_key", label: "Clé" },
  { id: "completed", label: "Terminé" },
] as const;

type DigitalCheckinFlowProps = {
  bookingId: string;
};

export function DigitalCheckinFlow({ bookingId }: DigitalCheckinFlowProps) {
  const router = useRouter();
  const [state, setState] = useState<CheckinPublicState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [checklist, setChecklist] = useState<InspectionChecklistItem[]>([]);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<File[]>([]);
  const [videos, setVideos] = useState<File[]>([]);
  const [signature, setSignature] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [tutorialIndex, setTutorialIndex] = useState(0);
  const [completedTutorialIds, setCompletedTutorialIds] = useState<string[]>([]);
  const [btPin, setBtPin] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin`);
      if (!res.ok) throw new Error("Impossible de charger le check-in");
      const data = (await res.json()) as CheckinPublicState;
      setState(data);
      setChecklist(data.inspection.checklist);
      setNotes(data.inspection.notes ?? "");
      setCompletedTutorialIds(data.tutorial.completedIds);
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitInspection() {
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.set("notes", notes);
    form.set("checklist", JSON.stringify(checklist.map((c) => ({ id: c.id, checked: c.checked }))));
    photos.forEach((file, i) => form.append(`photo${i}`, file));
    videos.forEach((file, i) => form.append(`video${i}`, file));
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin/inspection`, {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Inspection refusée");
      toastOnSuccess("Inspection enregistrée.");
      setPhotos([]);
      setVideos([]);
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitContract() {
    if (!signature || !accepted) {
      const msg = "Signez et acceptez le contrat.";
      toast.error(msg);
      setError(msg);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin/contract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signatureDataUrl: signature, accepted: true }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Signature refusée");
      toastOnSuccess("Contrat signé.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function submitTutorial(complete: boolean) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin/tutorial`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completedIds: completedTutorialIds, markComplete: complete }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Tutoriel incomplet");
      toastOnSuccess(complete ? "Tutoriel terminé." : "Progression enregistrée.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function unlockKey(method: "qr" | "bluetooth") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin/unlock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, pin: method === "bluetooth" ? btPin : undefined }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Déverrouillage impossible");
      toastOnSuccess("Véhicule déverrouillé.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function finishCheckin() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}/checkin/complete`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Finalisation impossible");
      toastOnSuccess("Location démarrée — bon voyage !");
      router.push("/compte/reservations");
      router.refresh();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  function advanceTutorial() {
    if (!state) return;
    const step = state.tutorial.steps[tutorialIndex];
    if (!step) return;
    const nextIds = completedTutorialIds.includes(step.id)
      ? completedTutorialIds
      : [...completedTutorialIds, step.id];
    setCompletedTutorialIds(nextIds);
    if (tutorialIndex < state.tutorial.steps.length - 1) {
      setTutorialIndex(tutorialIndex + 1);
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-zinc-200" />;
  }

  if (!state) {
    return (
      <p className="rounded-xl bg-red-50 p-4 text-red-800">
        {error ?? "Check-in indisponible"}
      </p>
    );
  }

  const step = state.currentStep;
  const stepIndex = STEPS.findIndex((s) => s.id === step);

  return (
    <div className="rental-flow space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/compte/reservations" className="text-sm text-emerald-700 hover:underline">
            ← Mes réservations
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
            Prise en main digitale
          </h1>
          <p className="text-sm text-zinc-600">
            {state.vehicle.label} · {state.agency.city} — 100 % sans contact
          </p>
        </div>
        {state.vehicle.imageUrl ? (
          <div className="relative h-20 w-32 overflow-hidden rounded-xl">
            <Image src={state.vehicle.imageUrl} alt="" fill className="object-cover" />
          </div>
        ) : null}
      </div>

      <ol className="flex flex-wrap gap-2">
        {STEPS.map((s, i) => (
          <li
            key={s.id}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              i <= stepIndex ? "bg-emerald-600 text-white" : "bg-zinc-100 text-zinc-500"
            }`}
          >
            {s.label}
          </li>
        ))}
      </ol>

      {error ? (
        <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
      ) : null}

      {step === "welcome" ? (
        <section className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-6">
          <h2 className="text-lg font-semibold text-emerald-900">Bienvenue — check-in sans contact</h2>
          <p className="mt-2 text-sm text-emerald-800">
            Départ prévu le {formatDateTime(state.booking.startDate)}. Suivez les étapes : inspection
            photo/vidéo, signature du contrat, tutoriel véhicule, puis clé virtuelle (QR ou Bluetooth).
          </p>
          <ul className="mt-4 space-y-1 text-sm text-emerald-900">
            <li>· Inspection guidée (min. {state.inspection.minPhotos} photos)</li>
            <li>· Contrat signé électroniquement</li>
            <li>· Tutoriel interactif du véhicule</li>
            <li>· Clé virtuelle QR / code Bluetooth</li>
          </ul>
          {state.bookingStatus === "confirmee" ? (
            <button
              type="button"
              className="mt-6 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white"
              onClick={() => setState({ ...state, currentStep: "inspection" })}
            >
              Commencer le check-in
            </button>
          ) : state.bookingStatus === "en_cours" ? (
            <p className="mt-4 font-medium text-emerald-800">Location en cours — bon voyage !</p>
          ) : (
            <p className="mt-4 text-amber-800">Réservation en statut : {state.bookingStatus}</p>
          )}
        </section>
      ) : null}

      {step === "inspection" ? (
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Inspection pré-location</h2>
          <p className="text-sm text-zinc-600">
            Photographiez le véhicule sous tous les angles. Une courte vidéo est optionnelle.
          </p>

          <ul className="space-y-2">
            {checklist.map((item) => (
              <li key={item.id}>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) =>
                      setChecklist((list) =>
                        list.map((c) =>
                          c.id === item.id ? { ...c, checked: e.target.checked } : c,
                        ),
                      )
                    }
                  />
                  {item.label}
                </label>
              </li>
            ))}
          </ul>

          <label className="block text-sm font-medium">
            Photos ({photos.length} sélectionnée(s), min. {state.inspection.minPhotos})
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              className="mt-1 block w-full text-sm"
              onChange={(e) => setPhotos(Array.from(e.target.files ?? []))}
            />
          </label>

          <label className="block text-sm font-medium">
            Vidéo (optionnel)
            <input
              type="file"
              accept="video/*"
              capture="environment"
              className="mt-1 block w-full text-sm"
              onChange={(e) => setVideos(Array.from(e.target.files ?? []))}
            />
          </label>

          <label className="block text-sm font-medium">
            Remarques
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm"
            />
          </label>

          {state.inspection.photoUrls.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {state.inspection.photoUrls.map((url) => (
                <img key={url} src={url} alt="" className="h-16 w-16 rounded-lg object-cover" />
              ))}
            </div>
          ) : null}

          <button
            type="button"
            disabled={busy}
            onClick={() => void submitInspection()}
            className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Envoi…" : "Valider l'inspection"}
          </button>
        </section>
      ) : null}

      {step === "contract" ? (
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Contrat de location</h2>
          <div
            className="checkin-contract max-h-64 overflow-y-auto rounded-xl border border-zinc-100 bg-zinc-50 p-4 text-sm prose prose-sm"
            dangerouslySetInnerHTML={{ __html: sanitizeTrustedRichHtml(state.contract.html) }}
          />
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            J&apos;accepte les{" "}
            <a
              href="/legal/conditions-location"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-700 underline"
            >
              Conditions Générales de Location
            </a>{" "}
            et le contrat de location v{state.contract.version}.
          </label>
          <SignaturePad onChange={setSignature} disabled={busy} />
          <button
            type="button"
            disabled={busy}
            onClick={() => void submitContract()}
            className="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Enregistrement…" : "Signer et continuer"}
          </button>
        </section>
      ) : null}

      {step === "tutorial" ? (
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Tutoriel du véhicule</h2>
          {state.tutorial.steps[tutorialIndex] ? (
            <div className="rounded-xl bg-zinc-50 p-5">
              <p className="text-xs font-medium text-emerald-700">
                Étape {tutorialIndex + 1} / {state.tutorial.steps.length}
              </p>
              <h3 className="mt-2 text-lg font-semibold text-zinc-900">
                <i className={`fas ${state.tutorial.steps[tutorialIndex].icon} mr-2 text-emerald-600`} />
                {state.tutorial.steps[tutorialIndex].title}
              </h3>
              <p className="mt-2 text-sm text-zinc-700">
                {state.tutorial.steps[tutorialIndex].body}
              </p>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-xl border border-zinc-200 px-4 py-2 text-sm"
              disabled={tutorialIndex === 0}
              onClick={() => setTutorialIndex((i) => Math.max(0, i - 1))}
            >
              Précédent
            </button>
            {tutorialIndex < state.tutorial.steps.length - 1 ? (
              <button
                type="button"
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                onClick={advanceTutorial}
              >
                Suivant
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
                onClick={() => void submitTutorial(true)}
              >
                {busy ? "…" : "Terminer le tutoriel"}
              </button>
            )}
          </div>
        </section>
      ) : null}

      {step === "virtual_key" ? (
        <section className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold">Clé virtuelle</h2>
          <p className="text-sm text-zinc-600">
            Déverrouillez le véhicule via QR code (scan sur la portière) ou code Bluetooth à 6 chiffres.
          </p>

          {state.virtualKey ? (
            <>
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <div className="rounded-xl border border-zinc-200 bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={state.virtualKey.qrUrl}
                    alt="QR code déverrouillage"
                    width={220}
                    height={220}
                  />
                  <p className="mt-2 text-center text-xs text-zinc-500">Scanner au véhicule</p>
                </div>
                <div className="flex-1 space-y-3">
                  <button
                    type="button"
                    disabled={busy || state.virtualKey.unlocked}
                    onClick={() => void unlockKey("qr")}
                    className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {state.virtualKey.unlocked ? "QR validé" : "J'ai scanné le QR code"}
                  </button>
                  <div className="rounded-xl border border-zinc-200 p-4">
                    <p className="text-sm font-medium">Bluetooth (simulation)</p>
                    <p className="mt-1 text-xs text-zinc-500">
                      Code affiché pour appairage :{" "}
                      <strong className="font-mono text-lg">{state.virtualKey.bluetoothPin}</strong>
                    </p>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Entrer le code PIN"
                      value={btPin}
                      onChange={(e) => setBtPin(e.target.value)}
                      className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy || state.virtualKey.unlocked}
                      onClick={() => void unlockKey("bluetooth")}
                      className="mt-2 w-full rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-sm font-medium text-emerald-800"
                    >
                      Déverrouiller via Bluetooth
                    </button>
                  </div>
                </div>
              </div>
              <p className="text-xs text-zinc-500">
                Clé valide jusqu&apos;au {formatDateTime(state.virtualKey.expiresAt)}
              </p>
            </>
          ) : null}

          {state.stepsCompleted.virtualKey ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void finishCheckin()}
              className="w-full rounded-xl bg-zinc-900 py-3 text-sm font-semibold text-white"
            >
              {busy ? "Démarrage…" : "Finaliser et démarrer la location"}
            </button>
          ) : null}
        </section>
      ) : null}

      {state.bookingStatus === "en_cours" ? (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
          <p className="font-semibold text-emerald-900">Location en cours</p>
          <p className="mt-1 text-sm text-emerald-800">
            Total : {formatPrice(state.booking.totalPrice, state.booking.currency)}
          </p>
          <Link
            href="/compte/reservations"
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white"
          >
            Retour aux réservations
          </Link>
        </section>
      ) : null}
    </div>
  );
}
