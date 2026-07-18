"use client";

import { useEffect, useState } from "react";

type HistoryEvent = {
  id: string;
  type: string;
  title: string;
  description?: string | null;
  mileage?: number | null;
  createdAt: string;
};

const TYPE_LABELS: Record<string, string> = {
  status_change: "Statut",
  booking_created: "Réservation",
  booking_started: "Départ",
  booking_completed: "Retour",
  booking_cancelled: "Annulation",
  maintenance: "Maintenance",
  inspection: "Contrôle",
  mileage: "Kilométrage",
  fuel: "Carburant",
  damage: "Sinistre",
  note: "Note",
};

export function VehicleHistoryTimeline({ vehicleId }: { vehicleId: string }) {
  const [events, setEvents] = useState<HistoryEvent[] | null>(null);

  useEffect(() => {
    void fetch(`/api/vehicles/${vehicleId}/history`)
      .then((r) => (r.ok ? r.json() : { events: [] }))
      .then((data: { events?: HistoryEvent[] }) => setEvents(data.events ?? []))
      .catch(() => setEvents([]));
  }, [vehicleId]);

  if (events === null) {
    return <div className="h-24 animate-pulse rounded-xl bg-zinc-100" />;
  }

  if (events.length === 0) {
    return (
      <p className="text-sm text-zinc-500">Aucun événement enregistré pour ce véhicule.</p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l-2 border-emerald-200 pl-6">
      {events.map((event) => (
        <li key={event.id} className="relative">
          <span className="absolute -left-[1.6rem] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500 shadow" />
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
            {TYPE_LABELS[event.type] ?? event.type}
            <span className="ml-2 font-normal text-zinc-400">
              {new Date(event.createdAt).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
          </p>
          <p className="font-medium text-zinc-900">{event.title}</p>
          {event.description ? (
            <p className="mt-0.5 text-sm text-zinc-600">{event.description}</p>
          ) : null}
          {event.mileage != null ? (
            <p className="mt-1 text-xs text-zinc-500">{event.mileage.toLocaleString("fr-FR")} km</p>
          ) : null}
        </li>
      ))}
    </ol>
  );
}
