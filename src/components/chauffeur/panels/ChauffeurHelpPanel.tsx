"use client";

import Link from "next/link";
import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { chauffeurPanelMeta } from "../chauffeur-data";

const FAQ = [
  {
    q: "Comment démarrer une mission ?",
    a: "Depuis le tableau de bord ou Missions, passez le statut : Assignée → En route → En service → Terminée.",
  },
  {
    q: "Quand suis-je rémunéré ?",
    a: "Les gains apparaissent dans Revenus après clôture de la mission par le client.",
  },
  {
    q: "Puis-je refuser une mission ?",
    a: "Contactez la centrale via le support si vous ne pouvez pas honorer une course assignée.",
  },
];

export function ChauffeurHelpPanel({ active }: { active: boolean }) {
  const meta = chauffeurPanelMeta.help;

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-help"
      tag={meta.tag}
      title={meta.label}
      subtitle="Assistance dédiée aux chauffeurs partenaires GoRide."
    >
      <div className="ch-grid-2">
        <div className="ch-card">
          <div className="ch-card-head"><h3>Contact rapide</h3></div>
          <div className="ch-card-body" style={{ display: "grid", gap: "0.65rem" }}>
            <Link href="/support?tab=chat" className="ch-btn ch-btn-gold">
              <i className="fas fa-comments" /> Chat support
            </Link>
            <Link href="/support?tab=phone" className="ch-btn ch-btn-ghost">
              <i className="fas fa-phone" /> Ligne chauffeur 24/7
            </Link>
            <Link href="/nos-services/chauffeur-premium" className="ch-btn ch-btn-ghost">
              Charte service premium
            </Link>
          </div>
        </div>
        <div className="ch-card">
          <div className="ch-card-head"><h3>FAQ</h3></div>
          <div className="ch-card-body">
            {FAQ.map((item) => (
              <details
                key={item.q}
                style={{
                  marginBottom: "0.65rem",
                  borderBottom: "1px solid var(--ch-border-subtle)",
                  paddingBottom: "0.65rem",
                }}
              >
                <summary style={{ cursor: "pointer", fontWeight: 600, fontSize: "0.88rem" }}>
                  {item.q}
                </summary>
                <p style={{ marginTop: "0.4rem", fontSize: "0.85rem", color: "var(--ch-muted)" }}>
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}

