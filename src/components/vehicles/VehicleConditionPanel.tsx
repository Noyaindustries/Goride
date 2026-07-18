"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { formatDamageStatus, formatMileage } from "@/lib/format";

type ConditionData = {
  fuelLevel: number;
  fuelLabel: string;
  fuelLive: boolean;
  fuelUpdatedAt: string | null;
  mileage: number;
  mileageLive: boolean;
  cleanliness: string;
  cleanlinessLabel: string;
  cleanlinessScore: number;
  cleanlinessNote: string | null;
  cleanlinessUpdatedAt: string | null;
  openDamages: number;
  damages: {
    id: string;
    title: string;
    description: string | null;
    location: string | null;
    severity: string;
    status: string;
    photoUrls: string[];
    reportedAt: string;
  }[];
  reminders: {
    id: string;
    type: string;
    title: string;
    description: string | null;
    manufacturerCode: string | null;
    dueAtKm: number | null;
    dueAtDate: string | null;
    overdue: boolean;
    completed: boolean;
  }[];
  refreshedAt: string;
};

const POLL_MS = 15_000;

const SEVERITY_LABELS: Record<string, string> = {
  leger: "Léger",
  modere: "Modéré",
  majeur: "Majeur",
};

export function VehicleConditionPanel({ vehicleId }: { vehicleId: string }) {
  const [data, setData] = useState<ConditionData | null>(null);

  const load = useCallback(() => {
    void fetch(`/api/vehicles/${vehicleId}/condition`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setData);
  }, [vehicleId]);

  useEffect(() => {
    load();
    const id = window.setInterval(load, POLL_MS);
    return () => window.clearInterval(id);
  }, [load]);

  if (!data) {
    return <div className="h-40 animate-pulse rounded-2xl bg-zinc-100" />;
  }

  const overdue = data.reminders.filter((r) => r.overdue && !r.completed);
  const upcoming = data.reminders.filter((r) => !r.completed && !r.overdue);
  const isElectric = data.fuelLabel === "Batterie";

  return (
    <section className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">État du véhicule</h2>
          <p className="text-sm text-zinc-500">
            Télémétrie en direct
            {data.refreshedAt
              ? ` · ${new Date(data.refreshedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`
              : ""}
          </p>
        </div>
        {data.fuelLive || data.mileageLive ? (
          <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-semibold text-sky-800">
            Live
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <TelemetryCard
          label={data.fuelLabel}
          value={`${data.fuelLevel} %`}
          live={data.fuelLive}
          bar={data.fuelLevel}
          barColor={isElectric ? "bg-sky-500" : "bg-emerald-500"}
        />
        <TelemetryCard
          label="Kilométrage"
          value={formatMileage(data.mileage)}
          live={data.mileageLive}
        />
      </div>

      <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Propreté</p>
        <div className="mt-2 flex items-center gap-2">
          <CleanlinessStars score={data.cleanlinessScore} />
          <span className="font-medium text-zinc-900">{data.cleanlinessLabel}</span>
        </div>
        {data.cleanlinessNote ? (
          <p className="mt-2 text-sm text-zinc-600">{data.cleanlinessNote}</p>
        ) : null}
      </div>

      {data.damages.length > 0 ? (
        <div>
          <h3 className="font-semibold text-zinc-900">
            Dommages répertoriés ({data.openDamages} actif{data.openDamages > 1 ? "s" : ""})
          </h3>
          <ul className="mt-3 space-y-4">
            {data.damages.map((d) => (
              <li key={d.id} className="rounded-xl border border-zinc-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-zinc-900">{d.title}</p>
                    {d.location ? (
                      <p className="text-sm text-zinc-500">{d.location}</p>
                    ) : null}
                  </div>
                  <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                    {SEVERITY_LABELS[d.severity] ?? d.severity} · {formatDamageStatus(d.status)}
                  </span>
                </div>
                {d.description ? (
                  <p className="mt-2 text-sm text-zinc-600">{d.description}</p>
                ) : null}
                {d.photoUrls.length > 0 ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {d.photoUrls.map((url) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="relative block h-20 w-28 overflow-hidden rounded-lg border border-zinc-200"
                      >
                        <Image src={url} alt={d.title} fill className="object-cover" unoptimized />
                      </a>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-zinc-400">Photos à venir</p>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-zinc-200 px-4 py-3 text-sm text-zinc-500">
          Aucun dommage signalé sur ce véhicule.
        </p>
      )}

      <div>
        <h3 className="font-semibold text-zinc-900">Maintenance préventive</h3>
        {overdue.length > 0 ? (
          <ul className="mt-2 space-y-2">
            {overdue.map((r) => (
              <ReminderRow key={r.id} reminder={r} urgent />
            ))}
          </ul>
        ) : null}
        {upcoming.length > 0 ? (
          <ul className={`space-y-2 ${overdue.length > 0 ? "mt-3" : "mt-2"}`}>
            {upcoming.map((r) => (
              <ReminderRow key={r.id} reminder={r} />
            ))}
          </ul>
        ) : null}
        {overdue.length === 0 && upcoming.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">Aucun rappel en cours.</p>
        ) : null}
      </div>
    </section>
  );
}

function TelemetryCard({
  label,
  value,
  live,
  bar,
  barColor = "bg-emerald-500",
}: {
  label: string;
  value: string;
  live: boolean;
  bar?: number;
  barColor?: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-100 bg-zinc-50 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        {label}
        {live ? " · live" : ""}
      </p>
      <p className="mt-1 text-xl font-bold text-zinc-900">{value}</p>
      {bar != null ? (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-200">
          <div
            className={`h-full rounded-full transition-all ${barColor}`}
            style={{ width: `${Math.min(100, Math.max(0, bar))}%` }}
          />
        </div>
      ) : null}
    </div>
  );
}

function CleanlinessStars({ score }: { score: number }) {
  return (
    <span className="flex gap-0.5 text-amber-500" aria-label={`${score} sur 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <span key={i}>{i < score ? "★" : "☆"}</span>
      ))}
    </span>
  );
}

function ReminderRow({
  reminder,
  urgent,
}: {
  reminder: ConditionData["reminders"][0];
  urgent?: boolean;
}) {
  return (
    <li
      className={`rounded-lg px-3 py-2 text-sm ${
        urgent ? "border border-red-200 bg-red-50 text-red-900" : "bg-zinc-50 text-zinc-700"
      }`}
    >
      <p className="font-medium">{reminder.title}</p>
      {reminder.manufacturerCode ? (
        <p className="text-xs opacity-80">Réf. constructeur : {reminder.manufacturerCode}</p>
      ) : null}
      {reminder.description ? <p className="mt-0.5 text-xs">{reminder.description}</p> : null}
      <p className="mt-1 text-xs opacity-75">
        {reminder.dueAtKm != null ? `À ${reminder.dueAtKm.toLocaleString("fr-FR")} km` : ""}
        {reminder.dueAtKm != null && reminder.dueAtDate ? " · " : ""}
        {reminder.dueAtDate
          ? `Avant le ${new Date(reminder.dueAtDate).toLocaleDateString("fr-FR")}`
          : ""}
      </p>
    </li>
  );
}
