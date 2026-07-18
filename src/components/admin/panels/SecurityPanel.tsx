"use client";

import { AdminPanelShell } from "../AdminPanelShell";
import { AuditLogsPanel } from "./AuditLogsPanel";
import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import { notifyApiResponse } from "@/lib/action-feedback";

type SecurityPanelProps = {
  active: boolean;
};

type AlertRow = {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  userEmail?: string;
  acknowledged: boolean;
  createdAt: string;
};

export function SecurityPanel({ active }: SecurityPanelProps) {
  const [alerts, setAlerts] = useState<AlertRow[]>([]);

  const loadAlerts = useCallback(async () => {
    const res = await fetch("/api/admin/security-alerts");
    if (res.ok) setAlerts((await res.json()) as AlertRow[]);
  }, []);

  useEffect(() => {
    if (active) void loadAlerts();
  }, [active, loadAlerts]);

  async function ack(id: string) {
    const res = await fetch("/api/admin/security-alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, acknowledged: true }),
    });
    if (await notifyApiResponse(res, { successMessage: "Alerte acquittée." })) {
      await loadAlerts();
    }
  }

  return (
    <AdminPanelShell
      active={active}
      id="panel-security"
      tag="Sécurité"
      icon="fa-shield-halved"
      title="Sécurité avancée"
      subtitle="Chiffrement, anti-fraude IA, géofencing, conformité et audit"
    >
      <div className="grid-4" style={{ gap: "0.75rem", marginBottom: "1.25rem" }}>
        <div className="mini-stat" style={{ background: "var(--surface3)" }}>
          <div className="n" style={{ color: alerts.filter((a) => !a.acknowledged).length ? "var(--danger)" : "var(--success)" }}>
            {alerts.filter((a) => !a.acknowledged).length}
          </div>
          <div className="l">Alertes ouvertes</div>
        </div>
        <div className="mini-stat" style={{ background: "var(--surface3)" }}>
          <div className="n">
            {alerts.filter((a) => a.severity === "critical" || a.severity === "high").length}
          </div>
          <div className="l">Haute gravité</div>
        </div>
        <div className="mini-stat" style={{ background: "var(--surface3)" }}>
          <div className="n">{alerts.length}</div>
          <div className="l">Total chargées</div>
        </div>
        <div className="mini-stat" style={{ background: "var(--surface3)" }}>
          <div className="n" style={{ color: "var(--gold)" }}>
            {alerts.filter((a) => a.acknowledged).length}
          </div>
          <div className="l">Acquittées</div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <span className="card-title">Chiffrement &amp; données sensibles</span>
          <ul className="modal-benefits" style={{ marginTop: "0.75rem" }}>
            <li>AES-256-GCM au repos (secrets 2FA, jetons OAuth)</li>
            <li>Clé : ENCRYPTION_KEY ou AUTH_SECRET (min. 16 car.)</li>
            <li>Documents KYC isolés sur disque (dossier non versionné)</li>
          </ul>
        </div>
        <div className="card">
          <span className="card-title">Anti-fraude IA</span>
          <ul className="modal-benefits" style={{ marginTop: "0.75rem" }}>
            <li>Scoring à la connexion, inscription et réservation</li>
            <li>Signaux : IP, vélocité, montants, user-agent</li>
            <li>Enrichissement OpenAI si OPENAI_API_KEY configurée</li>
          </ul>
        </div>
        <div className="card">
          <span className="card-title">Géofencing</span>
          <ul className="modal-benefits" style={{ marginTop: "0.75rem" }}>
            <li>Zones auto-créées autour des agences (80 km)</li>
            <li>Alertes si sortie de zone pendant location en cours</li>
            <li>API POST /api/security/location</li>
          </ul>
        </div>
        <div className="card">
          <span className="card-title">RGPD / CCPA</span>
          <ul className="modal-benefits" style={{ marginTop: "0.75rem" }}>
            <li>Consentements granulaires (/compte/confidentialite)</li>
            <li>Export portabilité &amp; demande de suppression</li>
            <li>Journal des consentements (audit)</li>
          </ul>
        </div>
        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <span className="card-title">Alertes actives</span>
          <div className="table-wrap" style={{ marginTop: "0.75rem" }}>
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Gravité</th>
                  <th>Titre</th>
                  <th>Utilisateur</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {alerts
                  .filter((a) => !a.acknowledged)
                  .slice(0, 20)
                  .map((a) => (
                    <tr key={a.id}>
                      <td>{formatDate(a.createdAt)}</td>
                      <td>{a.type}</td>
                      <td>{a.severity}</td>
                      <td>{a.title}</td>
                      <td>{a.userEmail ?? "—"}</td>
                      <td>
                        <button
                          type="button"
                          className="text-xs text-emerald-700"
                          onClick={() => void ack(a.id)}
                        >
                          Acquitter
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <AuditLogsPanel active={active} />
    </AdminPanelShell>
  );
}
