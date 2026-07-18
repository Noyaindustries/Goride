"use client";

import { useEffect, useState } from "react";
import { ChauffeurPanelShell } from "../ChauffeurPanelShell";
import type { ChauffeurProfilePayload } from "@/lib/chauffeur/profile";
import { chauffeurPanelMeta } from "../chauffeur-data";
import { notifyApiResponse } from "@/lib/action-feedback";

type Props = {
  active: boolean;
  data: ChauffeurProfilePayload | null;
  onSaved: () => void;
};

export function ChauffeurProfilePanel({ active, data, onSaved }: Props) {
  const meta = chauffeurPanelMeta.profile;
  const [bio, setBio] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [yearsExperience, setYearsExperience] = useState(0);
  const [languages, setLanguages] = useState("");
  const [zones, setZones] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) return;
    setBio(data.profile.bio ?? "");
    setLicenseNumber(data.profile.licenseNumber ?? "");
    setYearsExperience(data.profile.yearsExperience);
    setLanguages(data.profile.languages.join(", "));
    setZones(data.profile.serviceZones.join(", "));
  }, [data]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/chauffeur/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bio,
          licenseNumber,
          yearsExperience,
          languages: languages.split(",").map((s) => s.trim()).filter(Boolean),
          serviceZones: zones.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (await notifyApiResponse(res, { successMessage: "Profil chauffeur mis à jour." })) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <ChauffeurPanelShell
      active={active}
      id="ch-panel-profile"
      tag={meta.tag}
      title={meta.label}
      subtitle="Votre carte professionnelle visible par la centrale et les clients premium."
    >
      <form onSubmit={handleSave} className="ch-grid-2">
        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Identité</h3>
          </div>
          <div className="ch-card-body ch-form-grid">
            <p style={{ fontSize: "0.88rem", color: "var(--ch-muted)" }}>
              <strong style={{ color: "var(--ch-text)" }}>{data?.user.name}</strong>
              <br />
              {data?.user.email}
              <br />
              {data?.user.phone ?? "Téléphone non renseigné"}
            </p>
            <div className="ch-field">
              <label htmlFor="ch-license">N° permis professionnel</label>
              <input
                id="ch-license"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="Ex. SN-2024-XXXX"
              />
            </div>
            <div className="ch-field">
              <label htmlFor="ch-exp">Années d&apos;expérience</label>
              <input
                id="ch-exp"
                type="number"
                min={0}
                max={50}
                value={yearsExperience}
                onChange={(e) => setYearsExperience(Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Présentation</h3>
          </div>
          <div className="ch-card-body ch-form-grid">
            <div className="ch-field">
              <label htmlFor="ch-bio">Bio courte</label>
              <textarea
                id="ch-bio"
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Expérience hôtellerie, langues, style de conduite…"
              />
            </div>
            <div className="ch-field">
              <label htmlFor="ch-lang">Langues (séparées par des virgules)</label>
              <input id="ch-lang" value={languages} onChange={(e) => setLanguages(e.target.value)} />
            </div>
            <div className="ch-field">
              <label htmlFor="ch-zones">Zones de service</label>
              <input id="ch-zones" value={zones} onChange={(e) => setZones(e.target.value)} />
            </div>
            <button type="submit" className="ch-btn ch-btn-gold" disabled={saving}>
              {saving ? "Enregistrement…" : "Enregistrer le profil"}
            </button>
          </div>
        </div>
      </form>
    </ChauffeurPanelShell>
  );
}


