"use client";

import { useEffect, useRef } from "react";
import { showLocalSecurityNotification } from "@/lib/security/push-client";

/** Envoie la position GPS pendant une location active (géofencing) + notification locale si breach. */
export function GeofenceTracker({ active }: { active: boolean }) {
  const lastAlertRef = useRef(0);

  useEffect(() => {
    if (!active || typeof navigator === "undefined" || !navigator.geolocation) return;

    const id = navigator.geolocation.watchPosition(
      (pos) => {
        void fetch("/api/security/location", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goride-latitude": String(pos.coords.latitude),
            "x-goride-longitude": String(pos.coords.longitude),
          },
          body: JSON.stringify({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
          }),
        })
          .then((r) => r.json())
          .then((data: { inside?: boolean; alertCreated?: boolean; zoneName?: string }) => {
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
          })
          .catch(() => undefined);
      },
      () => undefined,
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 15_000 },
    );

    return () => navigator.geolocation.clearWatch(id);
  }, [active]);

  return null;
}
