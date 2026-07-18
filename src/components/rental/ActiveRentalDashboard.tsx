"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RentalAssistTracker } from "@/components/rental/RentalAssistTracker";
import { RoadsideAssistSosPanel } from "@/components/rental/RoadsideAssistSosPanel";
import type { RentalAlert } from "@/lib/rental/alerts";
import type { ActiveRentalSession } from "@/lib/rental/session";
import { formatDateTime } from "@/lib/format";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

const ActiveRentalMap = dynamic(
  () => import("@/components/rental/ActiveRentalMap").then((m) => m.ActiveRentalMap),
  { ssr: false, loading: () => <div className="h-72 animate-pulse rounded-2xl bg-zinc-200" /> },
);

const ALERT_STYLES: Record<RentalAlert["severity"], string> = {
  info: "border-sky-200 bg-sky-50 text-sky-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  critical: "border-red-200 bg-red-50 text-red-900",
};

async function geocodeDestination(label: string): Promise<{ latitude: number; longitude: number } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(label)}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) return null;
  const rows = (await res.json()) as { lat: string; lon: string }[];
  if (!rows[0]) return null;
  return { latitude: Number(rows[0].lat), longitude: Number(rows[0].lon) };
}

type ActiveRentalDashboardProps = {
  bookingId: string;
};

export function ActiveRentalDashboard({ bookingId }: ActiveRentalDashboardProps) {
  const [session, setSession] = useState<ActiveRentalSession | null>(null);
  const [alerts, setAlerts] = useState<RentalAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [destLabel, setDestLabel] = useState("");

  const mergeAlerts = useCallback((incoming: RentalAlert[]) => {
    if (incoming.length === 0) return;
    setAlerts((prev) => {
      const map = new Map(prev.map((a) => [a.id, a]));
      for (const a of incoming) map.set(a.id, a);
      return [...map.values()];
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/rental/active?bookingId=${encodeURIComponent(bookingId)}`);
      const data = (await res.json()) as { active: boolean; session?: ActiveRentalSession };
      if (!data.active || !data.session) {
        setSession(null);
        return;
      }
      setSession(data.session);
    } catch {
      const msg = "Impossible de charger la location active.";
      toast.error(msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void load();
    const id = window.setInterval(() => void load(), 25_000);
    return () => window.clearInterval(id);
  }, [load]);

  async function toggleLock() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/rental/${bookingId}/lock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locked: !session.remoteLocked }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Échec");
      toastOnSuccess(!session.remoteLocked ? "Véhicule verrouillé." : "Véhicule déverrouillé.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function setDestination(dest: { label: string; latitude: number; longitude: number }) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/rental/${bookingId}/navigation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dest),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Navigation impossible");
      toastOnSuccess("Itinéraire mis à jour.");
      await load();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setBusy(false);
    }
  }

  async function setCustomDestination() {
    const label = destLabel.trim();
    if (!label) return;
    const coords = await geocodeDestination(label);
    if (!coords) {
      const msg = "Adresse introuvable. Essayez un libellé plus précis.";
      toast.error(msg);
      setError(msg);
      return;
    }
    await setDestination({ label, ...coords });
  }

  if (loading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-zinc-200" />;
  }

  if (!session) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center">
        <p className="font-medium text-zinc-800">Aucune location en cours</p>
        <Link href="/compte/reservations" className="mt-4 inline-block text-emerald-700 underline">
          Retour aux réservations
        </Link>
      </div>
    );
  }

  const center: [number, number] = [session.position.latitude, session.position.longitude];
  const fuelPct = session.fuel.level;
  const fuelColor =
    fuelPct <= 12 ? "bg-red-500" : fuelPct <= 25 ? "bg-amber-500" : "bg-emerald-500";

  return (
    <div className="rental-flow space-y-6">
      <RentalAssistTracker active bookingId={bookingId} onAlerts={mergeAlerts} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/compte/reservations" className="text-sm text-emerald-700 hover:underline">
            ← Réservations
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-zinc-900">Pendant la location</h1>
          <p className="text-sm text-zinc-600">
            {session.vehicle.label} · {session.vehicle.licensePlate} — retour{" "}
            {formatDateTime(session.endDate)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => void toggleLock()}
            className={`rounded-xl px-5 py-3 text-sm font-semibold text-white shadow-sm ${
              session.remoteLocked ? "bg-zinc-800 hover:bg-zinc-900" : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            <i className={`fas ${session.remoteLocked ? "fa-lock" : "fa-lock-open"} mr-2`} />
            {session.remoteLocked ? "Déverrouiller" : "Verrouiller"}
          </button>
          <Link
            href={`/reservations/${bookingId}/retour`}
            className="rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-semibold text-zinc-900 shadow-sm hover:bg-zinc-50"
          >
            Retour du véhicule
          </Link>
        </div>
      </div>

      {error ? <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm lg:col-span-1">
          <h2 className="font-semibold text-zinc-900">{session.fuel.label}</h2>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-zinc-100">
            <div className={`h-full transition-all ${fuelColor}`} style={{ width: `${fuelPct}%` }} />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-zinc-900">{fuelPct} %</p>
          {session.fuel.atPickup != null ? (
            <p className="text-xs text-zinc-500">À la prise en main : {session.fuel.atPickup} %</p>
          ) : null}
          {session.fuel.live ? (
            <p className="mt-1 text-xs text-emerald-700">Estimation temps réel (consommation simulée)</p>
          ) : null}
          <p className="mt-4 text-sm text-zinc-600">
            Kilométrage : <strong>{session.mileage.value.toLocaleString("fr-FR")} km</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-zinc-900">GPS & navigation</h2>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void setDestination({
                  label: `Agence ${session.agency.name}`,
                  latitude: session.agency.latitude,
                  longitude: session.agency.longitude,
                })
              }
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium hover:bg-zinc-50"
            >
              Naviguer vers l&apos;agence
            </button>
          </div>
          <ActiveRentalMap
            center={center}
            vehicleLabel={session.vehicle.label}
            route={session.navigation}
            destination={
              session.navigation
                ? {
                    latitude: session.navigation.destination.latitude,
                    longitude: session.navigation.destination.longitude,
                    label: session.navigation.destination.label,
                  }
                : null
            }
          />
          {session.navigation ? (
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-zinc-700">
              <span>
                <i className="fas fa-route mr-1 text-emerald-600" />
                {session.navigation.distanceKm} km
              </span>
              <span>
                <i className="fas fa-clock mr-1 text-emerald-600" />
                {session.navigation.durationInTrafficMinutes} min (trafic)
              </span>
              <span className="text-zinc-500">→ {session.navigation.destination.label}</span>
            </div>
          ) : (
            <p className="mt-2 text-xs text-zinc-500">
              Choisissez une destination pour l&apos;itinéraire temps réel (OSRM).
            </p>
          )}
          <label className="mt-3 block text-xs font-medium text-zinc-600">
            Destination personnalisée
            <div className="mt-1 flex gap-2">
              <input
                value={destLabel}
                onChange={(e) => setDestLabel(e.target.value)}
                placeholder="Ex. Aéroport Félix Houphouët-Boigny"
                className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={busy || !destLabel.trim()}
                onClick={() => void setCustomDestination()}
                className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
              >
                Itinéraire
              </button>
            </div>
          </label>
        </div>
      </div>

      <RoadsideAssistSosPanel
        bookingId={bookingId}
        subscribed={session.roadsideAssistance.subscribed}
        fallbackLatitude={session.position.latitude}
        fallbackLongitude={session.position.longitude}
      />

      <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-zinc-900">Alertes stationnement & trafic</h2>
        <p className="mt-1 text-xs text-zinc-500">
          Mises à jour automatiquement selon votre position GPS.
        </p>
        {alerts.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-500">Aucune alerte pour le moment.</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {alerts.map((a) => (
              <li
                key={a.id}
                className={`rounded-xl border px-4 py-3 text-sm ${ALERT_STYLES[a.severity]}`}
              >
                <p className="font-semibold">{a.title}</p>
                <p className="mt-0.5 opacity-90">{a.message}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
