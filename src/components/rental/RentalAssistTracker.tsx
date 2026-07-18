"use client";

import { useEffect, useRef } from "react";
import { showLocalSecurityNotification } from "@/lib/security/push-client";
import type { RentalAlert } from "@/lib/rental/alerts";

type RentalAssistTrackerProps = {
  active: boolean;
  bookingId?: string;
  onAlerts?: (alerts: RentalAlert[]) => void;
};

/** GPS + géofencing + alertes stationnement / trafic / carburant pendant la location. */
export function RentalAssistTracker({ active, bookingId, onAlerts }: RentalAssistTrackerProps) {
  const bookingIdRef = useRef<string | null>(bookingId ?? null);
  const lastAlertRef = useRef(0);

  useEffect(() => {
    bookingIdRef.current = bookingId ?? null;
  }, [bookingId]);

  useEffect(() => {
    if (!active) return;
    if (!bookingIdRef.current) {
      void fetch("/api/rental/active")
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { session?: { bookingId: string } } | null) => {
          if (data?.session?.bookingId) bookingIdRef.current = data.session.bookingId;
        });
    }
  }, [active]);

  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !navigator.geolocation) return;

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        const bid = bookingIdRef.current;

        if (!bid) {
          void fetch("/api/security/location", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goride-latitude": String(lat),
              "x-goride-longitude": String(lng),
            },
            body: JSON.stringify({ latitude: lat, longitude: lng }),
          }).catch(() => undefined);
          return;
        }

        void fetch(`/api/rental/${bid}/telemetry`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ latitude: lat, longitude: lng }),
        })
          .then((r) => r.json())
          .then(
            (data: {
              inside?: boolean;
              alertCreated?: boolean;
              zoneName?: string;
              alerts?: RentalAlert[];
              rentalAlerts?: RentalAlert[];
            }) => {
              const alerts = data.alerts ?? data.rentalAlerts ?? [];
              if (alerts.length > 0) onAlerts?.(alerts);

              const critical = alerts.find((a) => a.severity === "critical");
              if (critical) {
                const now = Date.now();
                if (now - lastAlertRef.current < 90_000) return;
                lastAlertRef.current = now;
                void showLocalSecurityNotification(critical.title, critical.message);
                return;
              }

              if (data.inside || !data.alertCreated) return;
              const now = Date.now();
              if (now - lastAlertRef.current < 60_000) return;
              lastAlertRef.current = now;
              void showLocalSecurityNotification(
                "Sortie de zone détectée",
                data.zoneName
                  ? `Vous êtes hors de la zone « ${data.zoneName} ».`
                  : "Véhicule hors zone autorisée.",
              );
            },
          )
          .catch(() => undefined);
      },
      () => undefined,
      { enableHighAccuracy: true, maximumAge: 15_000, timeout: 20_000 },
    );

    return () => navigator.geolocation.clearWatch(id);
  }, [active, onAlerts]);

  return null;
}
