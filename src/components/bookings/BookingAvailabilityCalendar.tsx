"use client";

import { useMemo, useState } from "react";
import { useCalendarSync } from "@/hooks/use-calendar-sync";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

type BookingAvailabilityCalendarProps = {
  vehicleId: string;
  selectedStart?: string;
  onSelectStart?: (dateKey: string) => void;
  showForecast?: boolean;
};

function forecastClass(
  score: number | undefined,
  blocked: boolean,
  past: boolean,
): string {
  if (blocked) return "bg-red-100 text-red-700 line-through";
  if (past) return "text-zinc-300";
  if (score == null) return "bg-white text-zinc-800 hover:bg-emerald-50";
  if (score >= 70) return "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200 hover:bg-emerald-100";
  if (score >= 40) return "bg-amber-50 text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100";
  return "bg-orange-50 text-orange-900 ring-1 ring-orange-200 hover:bg-orange-100";
}

export function BookingAvailabilityCalendar({
  vehicleId,
  selectedStart,
  onSelectStart,
  showForecast = true,
}: BookingAvailabilityCalendarProps) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth() + 1);

  const { data, loading, live } = useCalendarSync({
    vehicleId,
    year: viewYear,
    month: viewMonth,
    withForecast: showForecast,
  });

  const forecastByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const day of data?.days ?? []) {
      if (day.forecast) map.set(day.date, day.forecast.availabilityScore);
    }
    return map;
  }, [data?.days]);

  const blockedSet = useMemo(() => new Set(data?.blockedDates ?? []), [data?.blockedDates]);

  const cells = useMemo(() => {
    const first = new Date(viewYear, viewMonth - 1, 1);
    const startPad = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const minToday = today.toISOString().slice(0, 10);

    const items: {
      key: string;
      day: number | null;
      blocked: boolean;
      past: boolean;
      forecastScore?: number;
    }[] = [];

    for (let i = 0; i < startPad; i++) {
      items.push({ key: `pad-${i}`, day: null, blocked: false, past: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      items.push({
        key,
        day: d,
        blocked: blockedSet.has(key),
        past: key < minToday,
        forecastScore: forecastByDate.get(key),
      });
    }
    return items;
  }, [blockedSet, forecastByDate, viewMonth, viewYear, today]);

  function shiftMonth(delta: number) {
    const d = new Date(viewYear, viewMonth - 1 + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth() + 1);
  }

  const monthLabel = new Date(viewYear, viewMonth - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-zinc-700">
          <i className="fas fa-calendar-alt mr-1 text-emerald-600" aria-hidden />
          Calendrier synchronisé
          {live ? (
            <span className="ml-1.5 inline-flex items-center gap-1 text-[10px] font-normal text-emerald-600">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              live
            </span>
          ) : null}
        </p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-sm"
            onClick={() => shiftMonth(-1)}
            aria-label="Mois précédent"
          >
            ‹
          </button>
          <span className="min-w-[7rem] text-center text-xs font-medium capitalize text-zinc-800">
            {monthLabel}
          </span>
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-sm"
            onClick={() => shiftMonth(1)}
            aria-label="Mois suivant"
          >
            ›
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium text-zinc-400">
        {WEEKDAYS.map((w, i) => (
          <span key={`${w}-${i}`}>{w}</span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-0.5" aria-busy={loading}>
        {cells.map((cell) => {
          if (cell.day == null) {
            return <span key={cell.key} className="h-8" aria-hidden />;
          }
          const isSelected = selectedStart?.slice(0, 10) === cell.key;
          const disabled = cell.blocked || cell.past;
          return (
            <button
              key={cell.key}
              type="button"
              disabled={disabled}
              onClick={() => onSelectStart?.(cell.key)}
              className={`flex h-8 items-center justify-center rounded-lg text-xs font-medium transition ${
                isSelected
                  ? "bg-emerald-600 text-white ring-2 ring-emerald-300"
                  : forecastClass(cell.forecastScore, cell.blocked, cell.past)
              }`}
              title={
                cell.blocked
                  ? "Créneau bloqué"
                  : cell.forecastScore != null
                    ? `Disponibilité estimée : ${cell.forecastScore} %`
                    : undefined
              }
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {data?.forecastSummary && showForecast ? (
        <p className="mt-2 rounded-lg border border-violet-100 bg-violet-50/80 px-2 py-1.5 text-[10px] leading-snug text-violet-900">
          <i className="fas fa-wand-magic-sparkles mr-1" aria-hidden />
          {data.forecastSummary}
        </p>
      ) : null}

      <p className="mt-2 flex flex-wrap gap-3 text-[10px] text-zinc-500">
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded bg-red-200" />
          Bloqué
        </span>
        {showForecast ? (
          <>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded bg-emerald-200" />
              Forte dispo.
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded bg-amber-200" />
              Demande moyenne
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 rounded bg-orange-200" />
              Demande élevée
            </span>
          </>
        ) : null}
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded bg-emerald-600" />
          Sélection
        </span>
        {loading ? <span>Mise à jour…</span> : null}
      </p>
    </div>
  );
}
