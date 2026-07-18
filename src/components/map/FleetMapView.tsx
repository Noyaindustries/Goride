"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatCategory, formatHourlyPrice, formatVehicleStatus } from "@/lib/format";
import type {
  FleetMapChargingStation,
  FleetMapParkingZone,
  FleetMapVehicle,
} from "@/lib/fleet/map-data";

const FleetMapCanvas = dynamic(
  () => import("@/components/map/FleetMapCanvas").then((m) => m.FleetMapCanvas),
  { ssr: false, loading: () => <div className="h-[min(70vh,560px)] animate-pulse rounded-2xl bg-zinc-200" /> },
);

const POLL_MS = 20_000;
const DEFAULT_CENTER: [number, number] = [7.5, -5.5];

type MapPayload = {
  refreshedAt: string;
  freeFloatingEnabled: boolean;
  freeFloatingCities: string[];
  vehicles: FleetMapVehicle[];
  parkingZones: FleetMapParkingZone[];
  chargingStations: FleetMapChargingStation[];
  stats: { total: number; available: number; enLocation: number; chargingStations: number };
};

export function FleetMapView() {
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [showZones, setShowZones] = useState(true);
  const [showCharging, setShowCharging] = useState(true);
  const [data, setData] = useState<MapPayload | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(() => {
    void fetch("/api/fleet/map")
      .then((r) => r.json())
      .then((d: MapPayload) => setData(d))
      .catch(() => setData(null));
  }, []);

  useEffect(() => {
    load();
    const id = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(id);
  }, [load]);

  const vehicles = useMemo(() => {
    if (!data) return [];
    return onlyAvailable ? data.vehicles.filter((v) => v.available) : data.vehicles;
  }, [data, onlyAvailable]);

  const selected = vehicles.find((v) => v.id === selectedId) ?? null;

  const mapCenter = useMemo((): [number, number] => {
    if (selected) return [selected.latitude, selected.longitude];
    if (vehicles.length > 0) {
      const lat = vehicles.reduce((s, v) => s + v.latitude, 0) / vehicles.length;
      const lng = vehicles.reduce((s, v) => s + v.longitude, 0) / vehicles.length;
      return [lat, lng];
    }
    return DEFAULT_CENTER;
  }, [selected, vehicles]);

  const zoom = selected ? 13 : 11;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <header className="gr-page-head mb-0 border-0 pb-0">
          <h1>Carte de la flotte</h1>
          <p>
            GPS temps réel, zones de stationnement, free-floating et bornes de recharge.
            {data?.refreshedAt
              ? ` · MAJ ${new Date(data.refreshedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`
              : ""}
          </p>
        </header>
        {data ? (
          <div className="flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
              {data.stats.available} dispo.
            </span>
            <span className="rounded-full bg-sky-100 px-3 py-1 text-sky-800">
              {data.stats.enLocation} en location
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
              {data.stats.chargingStations} bornes
            </span>
          </div>
        ) : null}
      </div>

      <div className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
        <label className="flex items-end gap-2 text-sm">
          <input
            type="checkbox"
            checked={onlyAvailable}
            onChange={(e) => setOnlyAvailable(e.target.checked)}
          />
          Disponibles uniquement
        </label>
        <label className="flex items-end gap-2 text-sm">
          <input type="checkbox" checked={showZones} onChange={(e) => setShowZones(e.target.checked)} />
          Zones stationnement
        </label>
        <label className="flex items-end gap-2 text-sm">
          <input
            type="checkbox"
            checked={showCharging}
            onChange={(e) => setShowCharging(e.target.checked)}
          />
          Bornes recharge
        </label>
      </div>

      {data?.freeFloatingEnabled ? (
        <p className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          <strong>Free-floating actif</strong> — prise et dépose libres dans les zones bleues (
          {data.freeFloatingCities.join(", ")}).
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="relative h-[min(70vh,560px)] overflow-hidden rounded-2xl border border-zinc-200 lg:col-span-2">
          {data ? (
            <FleetMapCanvas
              center={mapCenter}
              zoom={zoom}
              vehicles={vehicles}
              parkingZones={data.parkingZones}
              chargingStations={data.chargingStations}
              showZones={showZones}
              showCharging={showCharging}
              onVehicleSelect={setSelectedId}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-zinc-500">
              Chargement de la carte…
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-zinc-200 bg-white p-4 text-xs text-zinc-600">
            <p className="font-semibold text-zinc-800">Légende</p>
            <ul className="mt-2 space-y-1">
              <li>
                <span className="inline-block h-2 w-2 rounded-full bg-emerald-600" /> Disponible
              </li>
              <li>
                <span className="inline-block h-2 w-2 rounded-full bg-sky-600" /> En location (GPS live)
              </li>
              <li>⚡ Borne de recharge</li>
              <li className="text-blue-700">Cercle bleu : free-floating</li>
              <li className="text-emerald-700">Cercle vert : stationnement autorisé</li>
            </ul>
          </div>

          {selected ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
              <p className="font-semibold text-zinc-900">
                {selected.brand} {selected.model}
              </p>
              <p className="mt-1 text-sm text-zinc-600">
                {formatCategory(selected.category)} · {selected.agencyCity}
              </p>
              <p className="mt-2 text-sm">
                {formatVehicleStatus(selected.status)} ·{" "}
                {selected.available ? "Disponible" : "Indisponible"}
                {selected.liveGps ? " · GPS temps réel" : ""}
              </p>
              <p className="mt-1 text-lg font-bold text-emerald-700">
                {formatHourlyPrice(selected.pricePerDay, selected.currency)}
                <span className="text-xs font-normal text-zinc-500"> / h</span>
              </p>
              <Link
                href={`/vehicules/${selected.id}`}
                className="mt-3 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Réserver
              </Link>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Cliquez sur un véhicule sur la carte.</p>
          )}

          <div className="max-h-64 overflow-y-auto rounded-2xl border border-zinc-200 bg-white">
            <p className="sticky top-0 border-b border-zinc-100 bg-white px-3 py-2 text-sm font-semibold">
              Véhicules ({vehicles.length})
            </p>
            <ul className="divide-y divide-zinc-100">
              {vehicles.slice(0, 30).map((v) => (
                <li key={v.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(v.id)}
                    className={`w-full px-3 py-2 text-left text-sm hover:bg-zinc-50 ${
                      selectedId === v.id ? "bg-emerald-50" : ""
                    }`}
                  >
                    <span className="font-medium">{v.label}</span>
                    <span className="ml-2 text-xs text-zinc-500">{v.agencyCity}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
