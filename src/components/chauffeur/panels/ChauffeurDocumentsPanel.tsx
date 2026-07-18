"use client";

import Link from "next/link";
import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import { chauffeurPanelMeta } from "../chauffeur-data";
import type { ChauffeurProfilePayload } from "@/lib/chauffeur/profile";

const CHECKLIST = [
  { id: "license", label: "Permis professionnel valide", icon: "fa-id-card" },
  { id: "insurance", label: "Assurance responsabilité civile pro", icon: "fa-shield-halved" },
  { id: "medical", label: "Visite médicale à jour", icon: "fa-heart-pulse" },
  { id: "kyc", label: "Identité vérifiée (KYC)", icon: "fa-user-check" },
];

type Props = {
  active: boolean;
  profile: ChauffeurProfilePayload | null;
};

export function ChauffeurDocumentsPanel({ active, profile }: Props) {
  const meta = chauffeurPanelMeta.documents;
  const kycOk = profile?.user.identityStatus === "verifie";
  const licenseOk = profile?.user.licenseVerified ?? false;

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-documents"
      tag={meta.tag}
      title={meta.label}
      subtitle="Documents requis pour le service chauffeur premium GoRide."
    >
      <div className="ch-grid-2">
        <div className="ch-card">
          <div className="ch-card-head"><h3>Checklist conformité</h3></div>
          <div className="ch-card-body">
            <ul style={{ listStyle: "none", display: "grid", gap: "0.75rem" }}>
              {CHECKLIST.map((item) => {
                const done =
                  item.id === "kyc"
                    ? kycOk
                    : item.id === "license"
                      ? licenseOk || Boolean(profile?.profile.licenseNumber)
                      : false;
                return (
                  <li
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.65rem",
                      fontSize: "0.88rem",
                      color: done ? "var(--ch-success)" : "var(--ch-muted)",
                    }}
                  >
                    <i className={`fas ${item.icon}`} aria-hidden />
                    {item.label}
                    {done ? <i className="fas fa-check" style={{ marginLeft: "auto" }} /> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="ch-card">
          <div className="ch-card-head"><h3>Permis enregistré</h3></div>
          <div className="ch-card-body ch-form-grid">
            <p style={{ fontSize: "0.88rem", color: "var(--ch-muted)" }}>
              {profile?.profile.licenseNumber
                ? `N° ${profile.profile.licenseNumber}`
                : "Aucun numéro enregistré — complétez votre profil pro."}
            </p>
            <Link href="/compte/identite" className="ch-btn ch-btn-gold">
              Compléter le KYC
            </Link>
          </div>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}

