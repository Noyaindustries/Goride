"use client";

import { useCallback, useEffect, useState } from "react";
import { subscribeToPushNotifications } from "@/lib/security/push-client";
import { toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

type PushNotificationSetupProps = {
  compact?: boolean;
};

export function PushNotificationSetup({ compact = false }: PushNotificationSetupProps) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("default");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const res = await fetch("/api/push/vapid-public-key");
    const data = (await res.json()) as { configured?: boolean };
    setConfigured(Boolean(data.configured));
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    } else {
      setPermission("unsupported");
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function enable() {
    setLoading(true);
    setMessage(null);
    const result = await subscribeToPushNotifications();
    setLoading(false);
    if (result.ok) {
      const msg = "Notifications activées — vous serez alerté en cas de sortie de zone.";
      setMessage(msg);
      toastOnSuccess(msg);
      setPermission("granted");
    } else {
      const msg = result.error ?? "Activation impossible.";
      setMessage(msg);
      toast.error(msg);
    }
  }

  if (configured === null) return null;

  if (!configured) {
    return (
      <p className="rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-500">
        Notifications push : configurez les clés VAPID sur le serveur pour activer les alertes
        géofence en temps réel.
      </p>
    );
  }

  if (permission === "granted") {
    return (
      <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        Notifications push activées pour les alertes de sécurité et de géofencing.
      </p>
    );
  }

  if (permission === "unsupported") {
    return (
      <p className="text-sm text-zinc-500">Votre navigateur ne supporte pas les notifications push.</p>
    );
  }

  return (
    <div className={compact ? "text-sm" : "rounded-2xl border border-zinc-200 bg-white p-5"}>
      {!compact ? (
        <h3 className="font-semibold text-zinc-900">Alertes push (géofencing)</h3>
      ) : null}
      <p className={`text-zinc-600 ${compact ? "" : "mt-1"}`}>
        Recevez une notification si le véhicule sort de la zone autorisée pendant votre location.
      </p>
      {message ? <p className="mt-2 text-sm text-zinc-700">{message}</p> : null}
      <button
        type="button"
        disabled={loading}
        onClick={() => void enable()}
        className={`rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-60 ${
          compact ? "mt-2" : "mt-3"
        }`}
      >
        {loading ? "Activation…" : "Activer les notifications"}
      </button>
    </div>
  );
}
