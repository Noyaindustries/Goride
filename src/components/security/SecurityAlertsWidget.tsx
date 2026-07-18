"use client";

import { useEffect, useState } from "react";

type Alert = {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  createdAt: string;
};

export function SecurityAlertsWidget() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    void fetch("/api/security/alerts")
      .then((r) => r.json())
      .then((data) => setAlerts(Array.isArray(data) ? data : []))
      .catch(() => setAlerts([]));
  }, []);

  if (alerts.length === 0) return null;

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
      <h3 className="text-sm font-semibold text-amber-900">Alertes de sécurité</h3>
      <ul className="mt-2 space-y-2">
        {alerts.slice(0, 5).map((a) => (
          <li key={a.id} className="text-sm text-amber-800">
            <span className="font-medium">{a.title}</span> — {a.message}
          </li>
        ))}
      </ul>
    </section>
  );
}
