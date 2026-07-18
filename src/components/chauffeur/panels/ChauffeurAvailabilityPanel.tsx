"use client";

import type { ChauffeurOnlineStatus } from "@prisma/client";
import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { chauffeurPanelMeta } from "../chauffeur-data";

const OPTIONS: {
  status: ChauffeurOnlineStatus;
  icon: string;
  label: string;
  desc: string;
}[] = [
  { status: "available", icon: "fa-circle-check", label: "Disponible", desc: "Prêt pour de nouvelles missions" },
  { status: "busy", icon: "fa-steering-wheel", label: "En mission", desc: "Course en cours" },
  { status: "break", icon: "fa-mug-hot", label: "Pause", desc: "Indisponible temporairement" },
  { status: "offline", icon: "fa-moon", label: "Hors ligne", desc: "Fin de service" },
];

type Props = {
  active: boolean;
  current: ChauffeurOnlineStatus;
  onChange: (status: ChauffeurOnlineStatus) => void;
  saving: boolean;
};

export function ChauffeurAvailabilityPanel({ active, current, onChange, saving }: Props) {
  const meta = chauffeurPanelMeta.availability;

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-availability"
      tag={meta.tag}
      title={meta.label}
      subtitle="Contrôlez votre visibilité auprès de la centrale GoRide en temps réel."
    >
      <div className="ch-avail-grid">
        {OPTIONS.map((opt) => (
          <button
            key={opt.status}
            type="button"
            disabled={saving}
            className={`ch-avail-option${current === opt.status ? " selected" : ""}`}
            onClick={() => onChange(opt.status)}
          >
            <span className="ch-avail-icon">
              <i className={`fas ${opt.icon}`} aria-hidden />
            </span>
            <strong>{opt.label}</strong>
            <span>{opt.desc}</span>
          </button>
        ))}
      </div>

      <div className="ch-card" style={{ marginTop: "1.5rem" }}>
        <div className="ch-card-head">
          <h3>Conseils premium</h3>
        </div>
        <div className="ch-card-body" style={{ fontSize: "0.88rem", color: "var(--ch-muted)", lineHeight: 1.6 }}>
          <p>
            Maintenez le statut <strong style={{ color: "var(--ch-gold)" }}>Disponible</strong> lorsque vous
            êtes en tenue, véhicule prêt et dans votre zone de service.
          </p>
          <p style={{ marginTop: "0.75rem" }}>
            Passez en <strong>Pause</strong> entre deux missions longues pour préserver la qualité de service
            attendue par nos clients VIP.
          </p>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}


