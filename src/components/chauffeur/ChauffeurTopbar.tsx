"use client";

import Link from "next/link";
import { chauffeurPanelMeta, type ChauffeurPanel } from "./chauffeur-data";

type Props = {
  activePanel: ChauffeurPanel;
  onMenuToggle: () => void;
  menuOpen: boolean;
  onRefresh?: () => void;
};

export function ChauffeurTopbar({ activePanel, onMenuToggle, menuOpen, onRefresh }: Props) {
  const meta = chauffeurPanelMeta[activePanel];

  return (
    <header className="ch-topbar">
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <button
          type="button"
          className="ch-menu-btn"
          aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={menuOpen}
          onClick={onMenuToggle}
        >
          <i className={`fas ${menuOpen ? "fa-xmark" : "fa-bars"}`} />
        </button>
        <div>
          <div className="ch-breadcrumb">{meta.breadcrumb}</div>
          <h1 className="ch-topbar-title">{meta.label}</h1>
        </div>
      </div>

      <div className="ch-topbar-actions">
        {onRefresh ? (
          <button type="button" className="ch-btn ch-btn-ghost" onClick={onRefresh}>
            <i className="fas fa-rotate" aria-hidden /> Actualiser
          </button>
        ) : null}
        <Link href="/" className="ch-btn ch-btn-ghost">
          Site public
        </Link>
        <Link href="/compte" className="ch-btn ch-btn-gold">
          Mon compte
        </Link>
      </div>
    </header>
  );
}


