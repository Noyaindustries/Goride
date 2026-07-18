"use client";

import { useEffect, useState } from "react";
import type { BookingKind } from "@prisma/client";
import type { RecurrenceFrequency } from "@prisma/client";
import { frequencyLabel } from "@/lib/booking/recurring";
import { bookingKindLabel } from "@/lib/booking/reservation-rules";

export type ReservationFlow = "standard" | "recurring" | "group";

type Rules = {
  maxAdvanceMonths: number;
  lastMinuteThresholdHours: number;
  freeModificationsMax: number;
  freeModificationMinHoursBeforeStart: number;
  groupMinSize: number;
  groupMaxSize: number;
  recurringMinOccurrences: number;
  recurringMaxOccurrences: number;
};

type BookingReservationTypePickerProps = {
  flow: ReservationFlow;
  onFlowChange: (flow: ReservationFlow) => void;
  groupSize: number;
  onGroupSizeChange: (n: number) => void;
  frequency: RecurrenceFrequency;
  onFrequencyChange: (f: RecurrenceFrequency) => void;
  occurrenceCount: number;
  onOccurrenceCountChange: (n: number) => void;
  detectedKind?: BookingKind | null;
};

const FLOWS: { id: ReservationFlow; icon: string; title: string; desc: string }[] = [
  {
    id: "standard",
    icon: "fa-calendar-check",
    title: "Standard",
    desc: "À l'avance (12 mois), dernière minute ou classique — modification gratuite.",
  },
  {
    id: "recurring",
    icon: "fa-rotate",
    title: "Récurrente",
    desc: "Répétez la même plage chaque semaine, 2 semaines ou mois.",
  },
  {
    id: "group",
    icon: "fa-users",
    title: "Groupe",
    desc: "Plusieurs conducteurs ou passagers — validation agence si 8+.",
  },
];

export function BookingReservationTypePicker({
  flow,
  onFlowChange,
  groupSize,
  onGroupSizeChange,
  frequency,
  onFrequencyChange,
  occurrenceCount,
  onOccurrenceCountChange,
  detectedKind,
}: BookingReservationTypePickerProps) {
  const [rules, setRules] = useState<Rules | null>(null);

  useEffect(() => {
    void fetch("/api/bookings/rules")
      .then((r) => r.json())
      .then(setRules)
      .catch(() => setRules(null));
  }, []);

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50/80 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Type de réservation
      </p>

      <div className="grid gap-2 sm:grid-cols-3">
        {FLOWS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => onFlowChange(f.id)}
            className={`rounded-xl border p-3 text-left transition ${
              flow === f.id
                ? "border-emerald-500 bg-white shadow-sm ring-1 ring-emerald-200"
                : "border-zinc-200 bg-white hover:border-emerald-200"
            }`}
          >
            <i className={`fas ${f.icon} mb-1.5 text-emerald-600`} aria-hidden />
            <p className="text-sm font-semibold text-zinc-900">{f.title}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">{f.desc}</p>
          </button>
        ))}
      </div>

      {detectedKind && flow === "standard" ? (
        <p className="text-xs text-emerald-800">
          <i className="fas fa-wand-magic-sparkles mr-1" aria-hidden />
          Détecté : <strong>{bookingKindLabel(detectedKind)}</strong>
          {detectedKind === "advance" && rules
            ? ` (jusqu'à ${rules.maxAdvanceMonths} mois)`
            : null}
          {detectedKind === "last_minute" && rules
            ? ` (départ sous ${rules.lastMinuteThresholdHours} h)`
            : null}
        </p>
      ) : null}

      {flow === "group" ? (
        <label className="flex flex-col gap-1 text-sm">
          <span className="font-medium text-zinc-700">Taille du groupe</span>
          <input
            type="number"
            min={rules?.groupMinSize ?? 2}
            max={rules?.groupMaxSize ?? 15}
            value={groupSize}
            onChange={(e) => onGroupSizeChange(Number(e.target.value))}
            className="w-full max-w-[8rem] rounded-lg border border-zinc-200 px-3 py-2"
          />
        </label>
      ) : null}

      {flow === "recurring" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-zinc-700">Fréquence</span>
            <select
              value={frequency}
              onChange={(e) => onFrequencyChange(e.target.value as RecurrenceFrequency)}
              className="rounded-lg border border-zinc-200 px-3 py-2"
            >
              <option value="weekly">{frequencyLabel("weekly")}</option>
              <option value="biweekly">{frequencyLabel("biweekly")}</option>
              <option value="monthly">{frequencyLabel("monthly")}</option>
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            <span className="font-medium text-zinc-700">Occurrences</span>
            <input
              type="number"
              min={rules?.recurringMinOccurrences ?? 2}
              max={rules?.recurringMaxOccurrences ?? 12}
              value={occurrenceCount}
              onChange={(e) => onOccurrenceCountChange(Number(e.target.value))}
              className="rounded-lg border border-zinc-200 px-3 py-2"
            />
          </label>
        </div>
      ) : null}

      {rules && flow === "standard" ? (
        <p className="text-[11px] text-zinc-500">
          Réservation flexible : jusqu&apos;à {rules.freeModificationsMax} modifications gratuites
          avant {rules.freeModificationMinHoursBeforeStart} h du départ.
        </p>
      ) : null}
    </div>
  );
}
