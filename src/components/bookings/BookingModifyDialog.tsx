"use client";

import { useState } from "react";
import { toIsoFromInput } from "@/lib/booking-datetime";
import { combineDateTime, splitDateTime } from "@/lib/booking-datetime";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";

type BookingModifyDialogProps = {
  bookingId: string;
  initialStart: string;
  initialEnd: string;
  onSuccess: () => void;
  onClose: () => void;
};

export function BookingModifyDialog({
  bookingId,
  initialStart,
  initialEnd,
  onSuccess,
  onClose,
}: BookingModifyDialogProps) {
  const startParts = splitDateTime(
    initialStart.includes("T") ? initialStart.replace("Z", "").slice(0, 16) : `${initialStart.slice(0, 10)}T09:00`,
  );
  const endParts = splitDateTime(
    initialEnd.includes("T") ? initialEnd.replace("Z", "").slice(0, 16) : `${initialEnd.slice(0, 10)}T18:00`,
  );

  const [startDate, setStartDate] = useState(startParts.date);
  const [startTime, setStartTime] = useState(startParts.time);
  const [endDate, setEndDate] = useState(endParts.date);
  const [endTime, setEndTime] = useState(endParts.time);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: toIsoFromInput(combineDateTime(startDate, startTime)),
          endDate: toIsoFromInput(combineDateTime(endDate, endTime)),
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Modification impossible");
      toastOnSuccess("Réservation modifiée.");
      onSuccess();
      onClose();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <h3 className="text-lg font-semibold text-zinc-900">Modifier gratuitement</h3>
        <p className="mt-1 text-sm text-zinc-500">
          Modification flexible sans frais (dans la limite de vos droits).
        </p>
        <div className="mt-4 space-y-3">
          <label className="block text-sm">
            Nouveau départ
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2"
            />
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Nouveau retour
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2"
            />
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-2"
            />
          </label>
        </div>
        {error ? <p className="mt-2 text-sm text-red-700">{error}</p> : null}
        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-zinc-200 py-2.5 text-sm font-medium"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void submit()}
            className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
          >
            {loading ? "…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
}
