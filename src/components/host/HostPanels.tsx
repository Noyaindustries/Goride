"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChauffeurPanelShell } from "@/components/chauffeur/ChauffeurPanelShell";
import { hostPanelMeta } from "./host-data";
import type { HostBookingRow, HostDashboardPayload, HostVehicleRow } from "@/lib/host/types";
import { LISTING_STATUS_LABELS } from "@/lib/host/vehicle-listing";
import { formatPrice, formatDate } from "@/lib/format";
import { notifyApiResponse } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import { ADMIN_FUEL_TYPES, ADMIN_TRANSMISSIONS } from "@/lib/admin/admin-vehicle-options";
import { useFleetCategories } from "@/hooks/useFleetCategories";
import { DEFAULT_GORIDE_CITY } from "@/lib/platform/cities";

const emptyForm = () => ({
  city: DEFAULT_GORIDE_CITY,
  brand: "",
  model: "",
  year: new Date().getFullYear(),
  category: "economique",
  transmission: "automatique",
  fuelType: "essence",
  seats: 5,
  doors: 5,
  pricePerDay: 35000,
  mileage: 0,
  fuelLevel: 100,
  licensePlate: "",
  description: "",
});

export function HostOverviewPanel({
  active,
  data,
  onPublish,
  onVehicles,
}: {
  active: boolean;
  data: HostDashboardPayload | null;
  onPublish: () => void;
  onVehicles: () => void;
}) {
  const meta = hostPanelMeta.overview;
  const s = data?.stats;

  return (
    <ChauffeurPanelShell
      active={active}
      id="host-panel-overview"
      tag={meta.tag}
      title="Louez votre véhicule sur GoRide"
      subtitle="Publiez votre annonce, recevez des réservations et suivez vos revenus depuis ce tableau de bord."
      actions={
        <button type="button" className="ch-btn ch-btn-gold" onClick={onPublish}>
          <i className="fas fa-plus" /> Nouvelle annonce
        </button>
      }
    >
      <div className="ch-kpi-grid">
        <div className="ch-kpi">
          <div className="ch-kpi-icon gold"><i className="fas fa-car" /></div>
          <div className="ch-kpi-value">{s?.totalVehicles ?? 0}</div>
          <p className="ch-kpi-label">Véhicules déposés</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon green"><i className="fas fa-signal" /></div>
          <div className="ch-kpi-value">{s?.onlineVehicles ?? 0}</div>
          <p className="ch-kpi-label">En ligne</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon amber"><i className="fas fa-clock" /></div>
          <div className="ch-kpi-value">{s?.pendingReview ?? 0}</div>
          <p className="ch-kpi-label">En validation</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-icon blue"><i className="fas fa-coins" /></div>
          <div className="ch-kpi-value">{s ? formatPrice(s.monthEarnings, "XOF") : "—"}</div>
          <p className="ch-kpi-label">Revenus ce mois</p>
        </div>
      </div>

      <div className="ch-grid-2">
        <div className="ch-card">
          <div className="ch-card-head">
            <h3>Dernières réservations</h3>
            <span className="ch-badge assigned">{s?.activeBookings ?? 0} actives</span>
          </div>
          <div className="ch-card-body">
            {data?.recentBookings.length ? (
              <ul style={{ listStyle: "none", display: "grid", gap: "0.65rem", fontSize: "0.88rem" }}>
                {data.recentBookings.map((b) => (
                  <li key={b.id} style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                    <span>
                      <strong>{b.vehicleLabel}</strong>
                      <br />
                      <span style={{ color: "var(--ch-muted)" }}>{b.clientName}</span>
                    </span>
                    <span style={{ color: "var(--ch-gold-bright)", fontWeight: 600 }}>
                      {formatPrice(b.hostEarnings, b.currency)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p style={{ color: "var(--ch-muted)" }}>Aucune réservation pour le moment.</p>
            )}
          </div>
        </div>
        <div className="ch-card">
          <div className="ch-card-head"><h3>Vos annonces</h3></div>
          <div className="ch-card-body">
            <button type="button" className="ch-btn ch-btn-ghost" style={{ width: "100%", marginBottom: "0.75rem" }} onClick={onVehicles}>
              Gérer mes véhicules
            </button>
            <p style={{ fontSize: "0.85rem", color: "var(--ch-muted)", lineHeight: 1.55 }}>
              Chaque annonce est vérifiée par notre équipe avant publication sur le catalogue public.
              Tarif horaire en FCFA, commission GoRide 25 %.
            </p>
          </div>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}

function VehicleCard({
  v,
  onAction,
}: {
  v: HostVehicleRow;
  onAction: (id: string, action: "submit" | "retire") => void;
}) {
  return (
    <article className="host-vehicle-card">
      {v.imageUrl ? (
        <img src={v.imageUrl} alt="" />
      ) : (
        <div style={{ width: 100, height: 72, background: "var(--ch-surface-solid)", borderRadius: 8 }} />
      )}
      <div>
        <h4 style={{ fontWeight: 600 }}>
          {v.brand} {v.model} · {v.year}
        </h4>
        <p style={{ fontSize: "0.8rem", color: "var(--ch-muted)", marginTop: "0.25rem" }}>
          {v.agencyCity} · {formatPrice(v.pricePerDay, "XOF")}/h · {v.licensePlate}
        </p>
        <span className={`host-listing-badge ${v.listingStatus}`}>
          {LISTING_STATUS_LABELS[v.listingStatus]}
        </span>
        {v.listingNote ? (
          <p style={{ fontSize: "0.75rem", color: "var(--ch-danger)", marginTop: "0.35rem" }}>{v.listingNote}</p>
        ) : null}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
        {(v.listingStatus === "brouillon" || v.listingStatus === "refuse") && (
          <button type="button" className="ch-btn ch-btn-gold ch-btn-sm" onClick={() => onAction(v.id, "submit")}>
            Soumettre
          </button>
        )}
        {(v.listingStatus === "publie" || v.listingStatus === "en_attente") && (
          <button type="button" className="ch-btn ch-btn-ghost ch-btn-sm" onClick={() => onAction(v.id, "retire")}>
            Retirer
          </button>
        )}
      </div>
    </article>
  );
}

export function HostVehiclesPanel({
  active,
  vehicles,
  onAction,
  onPublish,
}: {
  active: boolean;
  vehicles: HostVehicleRow[];
  onAction: (id: string, action: "submit" | "retire") => void;
  onPublish: () => void;
}) {
  const meta = hostPanelMeta.vehicles;
  return (
    <ChauffeurPanelShell
      active={active}
      id="host-panel-vehicles"
      tag={meta.tag}
      title={meta.label}
      subtitle="Suivez le statut de chaque annonce : brouillon, validation, en ligne ou retirée."
      actions={
        <button type="button" className="ch-btn ch-btn-gold" onClick={onPublish}>
          Ajouter un véhicule
        </button>
      }
    >
      {vehicles.length ? (
        <div className="host-vehicle-grid">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} v={v} onAction={onAction} />
          ))}
        </div>
      ) : (
        <div className="ch-empty">
          <div className="ch-empty-icon"><i className="fas fa-car-side" /></div>
          <p>Vous n&apos;avez pas encore déposé de véhicule.</p>
          <button type="button" className="ch-btn ch-btn-gold" style={{ marginTop: "1rem" }} onClick={onPublish}>
            Créer ma première annonce
          </button>
        </div>
      )}
    </ChauffeurPanelShell>
  );
}

export function HostPublishPanel({
  active,
  onCreated,
}: {
  active: boolean;
  onCreated: () => void;
}) {
  const meta = hostPanelMeta.publish;
  const { categories } = useFleetCategories(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/host/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const created = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !created.id) {
        toast.error(created.error ?? "Création impossible.");
        return;
      }
      const submit = await fetch(`/api/host/vehicles/${created.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "submit" }),
      });
      if (await notifyApiResponse(submit, { successMessage: "Annonce envoyée pour validation." })) {
        setForm(emptyForm());
        onCreated();
      }
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof ReturnType<typeof emptyForm>, value: string | number) =>
    setForm((f) => ({ ...f, [key]: value }));

  return (
    <ChauffeurPanelShell
      active={active}
      id="host-panel-publish"
      tag={meta.tag}
      title={meta.label}
      subtitle="Renseignez les informations de votre véhicule. Après validation, il apparaîtra sur le catalogue GoRide."
    >
      <form onSubmit={handleSubmit} className="ch-card">
        <div className="ch-card-body host-form-grid cols-2">
          <div className="ch-field">
            <label>Immatriculation</label>
            <input value={form.licensePlate} onChange={(e) => set("licensePlate", e.target.value.toUpperCase())} required />
          </div>
          <div className="ch-field">
            <label>Marque</label>
            <input value={form.brand} onChange={(e) => set("brand", e.target.value)} required />
          </div>
          <div className="ch-field">
            <label>Modèle</label>
            <input value={form.model} onChange={(e) => set("model", e.target.value)} required />
          </div>
          <div className="ch-field">
            <label>Année</label>
            <input type="number" value={form.year} onChange={(e) => set("year", Number(e.target.value))} required />
          </div>
          <div className="ch-field">
            <label>Tarif horaire (FCFA)</label>
            <input type="number" value={form.pricePerDay} onChange={(e) => set("pricePerDay", Number(e.target.value))} required />
          </div>
          <div className="ch-field">
            <label>Catégorie</label>
            <select
              value={form.category}
              onChange={(e) => set("category", e.target.value)}
              style={{ width: "100%", padding: "0.7rem", borderRadius: 10, background: "#000", color: "#fff", border: "1px solid var(--ch-border-subtle)" }}
            >
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="ch-field">
            <label>Transmission</label>
            <select
              value={form.transmission}
              onChange={(e) => set("transmission", e.target.value)}
              style={{ width: "100%", padding: "0.7rem", borderRadius: 10, background: "#000", color: "#fff", border: "1px solid var(--ch-border-subtle)" }}
            >
              {ADMIN_TRANSMISSIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="ch-field">
            <label>Carburant</label>
            <select
              value={form.fuelType}
              onChange={(e) => set("fuelType", e.target.value)}
              style={{ width: "100%", padding: "0.7rem", borderRadius: 10, background: "#000", color: "#fff", border: "1px solid var(--ch-border-subtle)" }}
            >
              {ADMIN_FUEL_TYPES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
          </div>
          <div className="ch-field">
            <label>Kilométrage</label>
            <input type="number" value={form.mileage} onChange={(e) => set("mileage", Number(e.target.value))} />
          </div>
          <div className="ch-field" style={{ gridColumn: "1 / -1" }}>
            <label>Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} />
          </div>
          <button type="submit" className="ch-btn ch-btn-gold" disabled={saving} style={{ gridColumn: "1 / -1" }}>
            {saving ? "Publication…" : "Créer et envoyer en validation"}
          </button>
        </div>
      </form>
    </ChauffeurPanelShell>
  );
}

export function HostBookingsPanel({
  active,
  bookings,
}: {
  active: boolean;
  bookings: HostBookingRow[];
}) {
  const meta = hostPanelMeta.bookings;
  return (
    <ChauffeurPanelShell active={active} id="host-panel-bookings" tag={meta.tag} title={meta.label} subtitle="Réservations effectuées sur vos véhicules.">
      <div className="ch-mission-list">
        {bookings.length ? (
          bookings.map((b) => (
            <article key={b.id} className="ch-mission">
              <div className="ch-mission-info">
                <h4>{b.vehicleLabel}</h4>
                <div className="ch-mission-meta">
                  <span><i className="fas fa-user" /> {b.clientName}</span>
                  <span><i className="fas fa-calendar" /> {formatDate(b.startDate)} → {formatDate(b.endDate)}</span>
                </div>
              </div>
              <div className="ch-mission-side">
                <div className="ch-mission-earnings">{formatPrice(b.hostEarnings, b.currency)}</div>
                <span className={`ch-badge ${b.status === "terminee" ? "terminee" : "assigned"}`}>{b.status}</span>
              </div>
            </article>
          ))
        ) : (
          <div className="ch-empty">
            <p>Aucune réservation sur vos véhicules.</p>
          </div>
        )}
      </div>
    </ChauffeurPanelShell>
  );
}

export function HostEarningsPanel({
  active,
  data,
}: {
  active: boolean;
  data: {
    totalEarnings: number;
    monthEarnings: number;
    completedBookings: number;
    byMonth: { month: string; amount: number }[];
  } | null;
}) {
  const meta = hostPanelMeta.earnings;
  const maxBar = Math.max(...(data?.byMonth.map((m) => m.amount) ?? [1]), 1);
  return (
    <ChauffeurPanelShell active={active} id="host-panel-earnings" tag={meta.tag} title={meta.label} subtitle="75 % du montant location vous revient (hors options).">
      <div className="ch-kpi-grid">
        <div className="ch-kpi">
          <div className="ch-kpi-value">{data ? formatPrice(data.totalEarnings, "XOF") : "—"}</div>
          <p className="ch-kpi-label">Total</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-value">{data ? formatPrice(data.monthEarnings, "XOF") : "—"}</div>
          <p className="ch-kpi-label">Ce mois</p>
        </div>
        <div className="ch-kpi">
          <div className="ch-kpi-value">{data?.completedBookings ?? 0}</div>
          <p className="ch-kpi-label">Locations terminées</p>
        </div>
      </div>
      {data?.byMonth.length ? (
        <div className="ch-card">
          <div className="ch-card-body">
            <div className="ch-earn-bars">
              {data.byMonth.map((m) => (
                <div key={m.month} className="ch-earn-bar-wrap">
                  <div className="ch-earn-bar" style={{ height: `${Math.max(8, (m.amount / maxBar) * 100)}%` }} />
                  <span className="ch-earn-bar-label">{m.month.slice(5)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </ChauffeurPanelShell>
  );
}

export function HostProfilePanel({ active }: { active: boolean }) {
  const meta = hostPanelMeta.profile;
  return (
    <ChauffeurPanelShell active={active} id="host-panel-profile" tag={meta.tag} title={meta.label} subtitle="Identité et conformité pour publier sur la plateforme.">
      <div className="ch-card">
        <div className="ch-card-body" style={{ fontSize: "0.9rem", color: "var(--ch-muted)", lineHeight: 1.6 }}>
          <p>Complétez votre <Link href="/compte/identite" style={{ color: "var(--ch-gold)" }}>vérification d&apos;identité (KYC)</Link> pour accélérer la validation de vos annonces.</p>
          <p style={{ marginTop: "0.75rem" }}>Documents requis : permis de conduire valide, carte grise, assurance du véhicule.</p>
          <p style={{ marginTop: "0.75rem" }}>Support hôte : <Link href="/support" style={{ color: "var(--ch-gold)" }}>centre d&apos;aide</Link></p>
        </div>
      </div>
    </ChauffeurPanelShell>
  );
}


