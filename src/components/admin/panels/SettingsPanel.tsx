"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminPanelShell } from "../AdminPanelShell";
import type { PlatformSettingsSnapshot } from "@/lib/admin/platform-settings";
import type { PlatformEditableConfig } from "@/lib/admin/platform-settings-editor";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import { FooterSettingsEditor } from "./FooterSettingsEditor";
import { HomeBannersEditor } from "./HomeBannersEditor";
import { PlatformSettingsEditor } from "./PlatformSettingsEditor";
import { SettingsSectionNav } from "./SettingsSectionNav";
import { VehicleCategoriesEditor } from "./VehicleCategoriesEditor";
import { ZoneTariffsEditor } from "./ZoneTariffsEditor";

type SettingsPanelProps = {
  active: boolean;
};

type SettingsResponse = PlatformSettingsSnapshot & {
  counts: { agencies: number; vehicles: number; campaigns: number };
  editable: PlatformEditableConfig;
};

function StatusPill({ ok, label }: { ok: boolean; label: string }) {
  return <span className={`badge ${ok ? "active" : "danger"}`}>{label}</span>;
}

export function SettingsPanel({ active }: SettingsPanelProps) {
  const [data, setData] = useState<SettingsResponse | null>(null);
  const [form, setForm] = useState<PlatformEditableConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/settings");
      if (!res.ok) throw new Error("Accès refusé");
      const json = (await res.json()) as SettingsResponse;
      setData(json);
      setForm(json.editable);
    } catch {
      const msg = "Impossible de charger les paramètres.";
      toast.error(msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  async function save(next: PlatformEditableConfig): Promise<boolean> {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const json = (await res.json()) as { error?: string; editable?: PlatformEditableConfig };
      if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
      if (json.editable) setForm(json.editable);
      const msg = "Paramètres enregistrés en base de données.";
      toastOnSuccess(msg);
      setMessage(msg);
      window.dispatchEvent(new Event("goride-branding-updated"));
      await load();
      return true;
    } catch (err) {
      setError(toastOnError(err));
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminPanelShell
      active={active}
      id="panel-settings"
      tag="Paramètres"
      icon="fa-sliders"
      title="Paramètres plateforme"
      subtitle="Configuration métier persistée · intégrations via .env"
      actions={
        <button type="button" className="btn btn-outline" onClick={() => void load()} disabled={loading}>
          Actualiser
        </button>
      }
    >
      {loading && !data ? <p className="card-sub">Chargement…</p> : null}
      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" style={{ marginBottom: "1rem" }}>
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          className="rounded-lg px-3 py-2 text-sm"
          style={{ marginBottom: "1rem", background: "rgba(76,175,80,0.12)", color: "var(--success)" }}
        >
          {message}
        </p>
      ) : null}

      <SettingsSectionNav active={active} />

      <HomeBannersEditor active={active} />

      <FooterSettingsEditor active={active} />

      <PlatformSettingsEditor
        active={active}
        form={form}
        loading={loading}
        saving={saving}
        onFormChange={setForm}
        onSave={save}
      />

      <ZoneTariffsEditor active={active} />

      <VehicleCategoriesEditor active={active} />

      <div className="grid-2" style={{ marginBottom: "1.25rem" }}>
        <div className="card">
          <span className="card-title">Intégrations</span>
          <p className="card-sub" style={{ marginTop: "0.35rem" }}>
            État des services (sans exposer de secrets)
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "0.75rem" }}>
            <StatusPill ok={data?.integrations.database ?? false} label="Base de données" />
            <StatusPill ok={data?.integrations.auth ?? false} label="Auth (AUTH_SECRET)" />
            <StatusPill ok={data?.integrations.stripe ?? false} label="Stripe" />
            <StatusPill ok={data?.integrations.stripeWebhook ?? false} label="Webhook Stripe" />
            <StatusPill ok={data?.integrations.openai ?? false} label="OpenAI (IA)" />
          </div>
          <p className="card-sub" style={{ marginTop: "0.75rem" }}>
            Site : {data?.integrations.siteUrl ?? "—"} · {data?.integrations.adminCount ?? 0} admin(s) (
            <code>ADMIN_EMAILS</code>)
          </p>
        </div>

        <div className="card">
          <span className="card-title">Inventaire plateforme</span>
          <div className="mini-stat-row" style={{ marginTop: "0.75rem" }}>
            <div className="mini-stat">
              <div className="n">{data?.counts.agencies ?? "—"}</div>
              <div className="l">Agences</div>
            </div>
            <div className="mini-stat">
              <div className="n">{data?.counts.vehicles ?? "—"}</div>
              <div className="l">Véhicules</div>
            </div>
            <div className="mini-stat">
              <div className="n">{data?.counts.campaigns ?? "—"}</div>
              <div className="l">Campagnes promo</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <span className="card-title">Réservation (aperçu)</span>
          <ul className="modal-benefits" style={{ marginTop: "0.75rem" }}>
            <li>Acompte : {data?.booking.depositRatePercent ?? 30} %</li>
            <li>
              Chauffeur : {data?.booking.chauffeurPricePerHour?.toLocaleString("fr-FR") ?? "—"} FCFA/h ·{" "}
              {data?.booking.chauffeurPricePerDay?.toLocaleString("fr-FR") ?? "—"} FCFA/j
            </li>
            <li>Tarification : à l&apos;heure (catalogue véhicules)</li>
            <li>Types : {data?.booking.rentalTypes.join(" · ") ?? "—"}</li>
            <li>Zones : {data?.booking.travelZones.join(" · ") ?? "—"}</li>
          </ul>
        </div>
        <div className="card">
          <span className="card-title">Finance (aperçu)</span>
          <ul className="modal-benefits" style={{ marginTop: "0.75rem" }}>
            <li>
              Devise : <strong>FCFA ({data?.finance.currency ?? "XOF"})</strong>
            </li>
            <li>TVA : {data?.finance.vatRatePercent ?? 18} %</li>
            <li>Exports comptable / TVA · PDF factures depuis Finances</li>
          </ul>
        </div>
        <div className="card">
          <span className="card-title">Variables d&apos;environnement</span>
          <p className="card-sub" style={{ marginTop: "0.75rem" }}>
            Clés serveur : <code>DATABASE_URL</code>, <code>AUTH_SECRET</code>,{" "}
            <code>ADMIN_EMAILS</code>, <code>STRIPE_SECRET_KEY</code>, <code>SITE_URL</code>.
            Les règles métier ci-dessus sont stockées en base (<code>platform_configs</code>).
          </p>
        </div>
      </div>
    </AdminPanelShell>
  );
}
