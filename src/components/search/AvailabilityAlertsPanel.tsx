"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import type { SmartSearchFilters } from "@/lib/search/types";
import { notifyApiResponse, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

type AlertRow = {
  id: string;
  city: string | null;
  category: string | null;
  startDate: string | null;
  endDate: string | null;
  maxPrice: number | null;
  status: string;
  createdAt: string;
};

type AvailabilityAlertsPanelProps = {
  currentFilters: SmartSearchFilters;
  compact?: boolean;
};

export function AvailabilityAlertsPanel({ currentFilters, compact }: AvailabilityAlertsPanelProps) {
  const { isSignedIn } = useAuth();
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    if (!isSignedIn) return;
    void fetch("/api/search/alerts")
      .then((r) => (r.ok ? r.json() : { alerts: [] }))
      .then((d: { alerts: AlertRow[] }) => setAlerts(d.alerts.filter((a) => a.status === "active")))
      .catch(() => setAlerts([]));
  }, [isSignedIn]);

  useEffect(() => {
    load();
  }, [load]);

  async function createAlert() {
    if (!isSignedIn) {
      const msg = "Connectez-vous pour créer une alerte.";
      toast.error(msg);
      setMessage(msg);
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/search/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          city: currentFilters.city,
          category: currentFilters.category,
          startDate: currentFilters.start,
          endDate: currentFilters.end,
          maxPrice: currentFilters.maxPrice,
          minSeats: currentFilters.minSeats,
          fuelType: currentFilters.fuelType,
          transmission: currentFilters.transmission,
        }),
      });
      if (!(await notifyApiResponse(res))) return;
      const data = (await res.json()) as {
        immediateMatch?: boolean;
        push?: { sent: number };
      };
      if (data.immediateMatch) {
        const msg = data.push?.sent
          ? "Bonne nouvelle : des véhicules sont disponibles — notification push envoyée."
          : "Bonne nouvelle : des véhicules correspondent déjà à vos critères. Consultez les résultats.";
        toastOnSuccess(msg);
        setMessage(msg);
      } else {
        const msg =
          "Alerte enregistrée — notification push dès qu'un véhicule correspond (activez les notifications dans Sécurité).";
        toastOnSuccess(msg);
        setMessage(msg);
      }
      load();
    } catch {
      const msg = "Impossible de créer l'alerte.";
      toast.error(msg);
      setMessage(msg);
    } finally {
      setSaving(false);
    }
  }

  async function cancelAlert(id: string) {
    const res = await fetch(`/api/search/alerts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (await notifyApiResponse(res, { successMessage: "Alerte supprimée." })) load();
  }

  if (!isSignedIn && compact) {
    return (
      <p className="text-xs text-zinc-500">
        <Link href="/sign-in" className="text-emerald-700 underline">
          Connectez-vous
        </Link>{" "}
        pour les alertes de disponibilité.
      </p>
    );
  }

  return (
    <div className={compact ? "mt-3 rounded-xl border border-amber-100 bg-amber-50/80 p-3" : "rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm"}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            <i className="fas fa-bell mr-1.5 text-amber-600" aria-hidden />
            Alertes de disponibilité
          </h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            Soyez prévenu lorsqu&apos;un véhicule correspond à vos critères.
          </p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={() => void createAlert()}
          className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
        >
          {saving ? "…" : "Créer une alerte"}
        </button>
      </div>

      {message ? <p className="mt-2 text-xs text-emerald-800">{message}</p> : null}

      {isSignedIn && alerts.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {alerts.map((a) => (
            <li
              key={a.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-amber-100 bg-white px-3 py-2 text-xs"
            >
              <span>
                {[a.city, a.category, a.startDate && a.endDate ? `${a.startDate} → ${a.endDate}` : null]
                  .filter(Boolean)
                  .join(" · ") || "Critères personnalisés"}
              </span>
              <button
                type="button"
                className="text-zinc-400 hover:text-red-600"
                onClick={() => void cancelAlert(a.id)}
                aria-label="Supprimer l'alerte"
              >
                <i className="fas fa-times" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
