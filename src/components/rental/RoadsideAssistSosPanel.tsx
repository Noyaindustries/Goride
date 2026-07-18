"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ROADSIDE_INCIDENT_OPTIONS,
  type RoadsideAssistIncidentType,
} from "@/lib/roadside-assistance/catalog";
import type { RoadsideAssistRequestDto } from "@/lib/roadside-assistance/types";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";

type RoadsideAssistSosPanelProps = {
  bookingId: string;
  subscribed: boolean;
  fallbackLatitude?: number;
  fallbackLongitude?: number;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "En attente — équipe alertée",
  dispatched: "Intervention en cours",
  resolved: "Résolu",
  cancelled: "Annulé",
};

export function RoadsideAssistSosPanel({
  bookingId,
  subscribed,
  fallbackLatitude,
  fallbackLongitude,
}: RoadsideAssistSosPanelProps) {
  const [requests, setRequests] = useState<RoadsideAssistRequestDto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [success, setSuccess] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/rental/${bookingId}/roadside-assist`);
      if (!res.ok) return;
      const data = (await res.json()) as { requests?: RoadsideAssistRequestDto[] };
      setRequests(data.requests ?? []);
    } catch {
      /* ignore */
    }
  }, [bookingId]);

  useEffect(() => {
    if (!subscribed) return;
    void load();
    const id = window.setInterval(() => void load(), 20_000);
    return () => window.clearInterval(id);
  }, [subscribed, load]);

  async function requestAssist(incidentType: RoadsideAssistIncidentType) {
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        if (!navigator.geolocation) {
          reject(new Error("Géolocalisation non supportée par votre navigateur."));
          return;
        }
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15_000,
          maximumAge: 30_000,
        });
      }).catch(() => {
        if (fallbackLatitude != null && fallbackLongitude != null) {
          return {
            coords: { latitude: fallbackLatitude, longitude: fallbackLongitude },
          } as GeolocationPosition;
        }
        throw new Error(
          "Impossible d'obtenir votre position. Autorisez le GPS ou réessayez.",
        );
      });

      const res = await fetch(`/api/rental/${bookingId}/roadside-assist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          incidentType,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          notes: notes.trim() || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string; request?: RoadsideAssistRequestDto };
      if (!res.ok) throw new Error(data.error ?? "Échec de l'envoi");
      const successMsg = `Demande enregistrée — réf. ${data.request?.caseRef ?? "—"}. Un conseiller vous contacte sous peu.`;
      setSuccess(successMsg);
      toastOnSuccess(successMsg);
      setNotes("");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  if (!subscribed) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-5 text-sm text-zinc-600">
        <p className="font-medium text-zinc-800">Assistance routière 24/7</p>
        <p className="mt-1">
          Non souscrite sur cette réservation. En cas d&apos;urgence, contactez l&apos;agence (numéro
          sur votre confirmation).
        </p>
      </div>
    );
  }

  const active = requests.find((r) => r.status === "pending" || r.status === "dispatched");

  return (
    <section className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold text-zinc-900">
            <i className="fas fa-road-circle-exclamation mr-2 text-amber-600" aria-hidden />
            Assistance routière 24/7
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Géolocalisation automatique · intervention sous 30 min (objectif)
          </p>
        </div>
      </div>

      {active ? (
        <div className="mt-4 rounded-xl border border-amber-300 bg-white px-4 py-3 text-sm">
          <p className="font-semibold text-amber-900">
            Demande active — {active.caseRef ?? active.id.slice(-8)}
          </p>
          <p className="mt-0.5 text-zinc-600">{STATUS_LABELS[active.status] ?? active.status}</p>
          <p className="mt-1 text-xs text-zinc-500 tabular-nums">
            {active.latitude.toFixed(5)}, {active.longitude.toFixed(5)}
          </p>
        </div>
      ) : (
        <>
          <label className="mt-4 block text-xs font-medium text-zinc-600">
            Précisions (optionnel)
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              disabled={busy}
              placeholder="Ex. panne sur autoroute, 2 passagers…"
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm"
            />
          </label>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {ROADSIDE_INCIDENT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={busy}
                onClick={() => void requestAssist(opt.id)}
                className="flex items-start gap-3 rounded-xl border border-zinc-200 bg-white p-3 text-left text-sm transition hover:border-amber-300 hover:bg-amber-50/50 disabled:opacity-50"
              >
                <i className={`fas ${opt.icon} mt-0.5 text-amber-700`} aria-hidden />
                <span>
                  <span className="font-semibold text-zinc-900">{opt.label}</span>
                  <span className="mt-0.5 block text-xs text-zinc-500">{opt.description}</span>
                </span>
              </button>
            ))}
          </div>
        </>
      )}

      {error ? <p className="mt-3 text-sm text-red-700">{error}</p> : null}
      {success ? <p className="mt-3 text-sm text-emerald-800">{success}</p> : null}

      {requests.length > 0 && !active ? (
        <div className="mt-4 border-t border-amber-100 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Historique récent
          </p>
          <ul className="mt-2 space-y-1 text-xs text-zinc-600">
            {requests.slice(0, 3).map((r) => (
              <li key={r.id}>
                {r.caseRef ?? r.id.slice(-6)} — {STATUS_LABELS[r.status] ?? r.status}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
