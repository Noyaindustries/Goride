"use client";

import { useMemo, useState } from "react";
import { useZoneTariffs } from "@/hooks/useZoneTariffs";
import { notifyApiResponse } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";
import {
  SERVICE_ZONE_OPTIONS,
  serviceZoneLabel,
  type ServiceZone,
} from "@/lib/fleet/service-zones";
import type { RentalType } from "@/lib/booking-options";
import { ADMIN_VEHICLE_RENTAL_TYPES } from "@/lib/admin/admin-vehicle-options";

type ZoneTariffsEditorProps = {
  active: boolean;
};

type NewTariffForm = {
  zone: ServiceZone;
  label: string;
  pricePerDay: string;
  defaultRentalType: RentalType;
};

export function ZoneTariffsEditor({ active }: ZoneTariffsEditorProps) {
  const { tariffs, loading, refresh } = useZoneTariffs();
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editRentalType, setEditRentalType] = useState<RentalType>("horaire");
  const [newTariff, setNewTariff] = useState<NewTariffForm>({
    zone: "abidjan",
    label: "",
    pricePerDay: "",
    defaultRentalType: "horaire",
  });

  const byZone = useMemo(() => {
    const map: Record<ServiceZone, typeof tariffs> = { abidjan: [], hors_abidjan: [] };
    for (const t of tariffs) {
      map[t.zone].push(t);
    }
    return map;
  }, [tariffs]);

  if (!active) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const label = newTariff.label.trim();
    const price = Number(newTariff.pricePerDay);
    if (label.length < 2) {
      toast.error("Indiquez un libellé.");
      return;
    }
    if (!Number.isFinite(price) || price < 1000) {
      toast.error("Tarif invalide.");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/admin/zone-tariffs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        zone: newTariff.zone,
        label,
        pricePerDay: price,
        defaultRentalType: newTariff.defaultRentalType,
      }),
    });
    setSaving(false);
    if (await notifyApiResponse(res, { successMessage: "Grille tarifaire créée." })) {
      setNewTariff({ zone: "abidjan", label: "", pricePerDay: "", defaultRentalType: "horaire" });
      void refresh();
    }
  }

  function startEdit(
    id: string,
    label: string,
    pricePerDay: number,
    defaultRentalType: RentalType,
  ) {
    setEditingId(id);
    setEditLabel(label);
    setEditPrice(String(pricePerDay));
    setEditRentalType(defaultRentalType);
  }

  async function handleSaveEdit(id: string) {
    const price = Number(editPrice);
    if (editLabel.trim().length < 2 || !Number.isFinite(price) || price < 1000) {
      toast.error("Libellé ou tarif invalide.");
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/admin/zone-tariffs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: editLabel.trim(),
        pricePerDay: price,
        defaultRentalType: editRentalType,
      }),
    });
    setSaving(false);
    if (await notifyApiResponse(res, { successMessage: "Grille mise à jour." })) {
      setEditingId(null);
      void refresh();
    }
  }

  async function handleDelete(id: string, label: string) {
    if (!window.confirm(`Supprimer la grille « ${label} » ?`)) return;
    const res = await fetch(`/api/admin/zone-tariffs/${id}`, { method: "DELETE" });
    if (await notifyApiResponse(res, { successMessage: "Grille supprimée." })) {
      void refresh();
    }
  }

  return (
    <div id="settings-zone-tariffs" className="card" style={{ marginBottom: "1.25rem" }}>
      <span className="card-title">Tarifs Abidjan &amp; hors Abidjan</span>
      <p className="card-sub" style={{ marginTop: "0.35rem" }}>
        Créez des grilles réutilisables lors de l&apos;ajout de véhicules. Le tarif est en FCFA par
        heure (comme le catalogue).
      </p>

      <form
        onSubmit={(e) => void handleCreate(e)}
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
          gap: "0.5rem",
          marginTop: "1rem",
          alignItems: "end",
        }}
      >
        <label className="admin-field">
          <span>Zone</span>
          <select
            className="admin-select"
            value={newTariff.zone}
            onChange={(e) =>
              setNewTariff((p) => ({ ...p, zone: e.target.value as ServiceZone }))
            }
          >
            {SERVICE_ZONE_OPTIONS.map((z) => (
              <option key={z.value} value={z.value}>
                {z.label}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-field">
          <span>Libellé</span>
          <input
            className="admin-select"
            value={newTariff.label}
            onChange={(e) => setNewTariff((p) => ({ ...p, label: e.target.value }))}
            placeholder="Ex. SUV Abidjan"
          />
        </label>
        <label className="admin-field">
          <span>Tarif / h (FCFA)</span>
          <input
            className="admin-select"
            type="number"
            min={1000}
            step={1000}
            value={newTariff.pricePerDay}
            onChange={(e) => setNewTariff((p) => ({ ...p, pricePerDay: e.target.value }))}
          />
        </label>
        <label className="admin-field">
          <span>Créneau</span>
          <select
            className="admin-select"
            value={newTariff.defaultRentalType}
            onChange={(e) =>
              setNewTariff((p) => ({
                ...p,
                defaultRentalType: e.target.value as RentalType,
              }))
            }
          >
            {ADMIN_VEHICLE_RENTAL_TYPES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-gold" disabled={saving}>
          {saving ? "…" : "Créer la grille"}
        </button>
      </form>

      {loading ? (
        <p className="card-sub" style={{ marginTop: "1rem" }}>
          Chargement…
        </p>
      ) : (
        SERVICE_ZONE_OPTIONS.map((zone) => (
          <div key={zone.value} style={{ marginTop: "1.25rem" }}>
            <h3 className="card-title" style={{ fontSize: "1rem" }}>
              {serviceZoneLabel(zone.value)}
            </h3>
            {byZone[zone.value].length === 0 ? (
              <p className="card-sub">Aucune grille pour cette zone.</p>
            ) : (
              <table className="admin-table" style={{ width: "100%", marginTop: "0.5rem" }}>
                <thead>
                  <tr>
                    <th>Libellé</th>
                    <th>Tarif / h</th>
                    <th>Créneau</th>
                    <th>Véhicules</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {byZone[zone.value].map((t) => {
                    const isEditing = editingId === t.id;
                    return (
                      <tr key={t.id}>
                        <td>
                          {isEditing ? (
                            <input
                              className="admin-select"
                              value={editLabel}
                              onChange={(e) => setEditLabel(e.target.value)}
                            />
                          ) : (
                            t.label
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <input
                              className="admin-select"
                              type="number"
                              min={1000}
                              step={1000}
                              value={editPrice}
                              onChange={(e) => setEditPrice(e.target.value)}
                            />
                          ) : (
                            `${t.pricePerDay.toLocaleString("fr-FR")} FCFA`
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <select
                              className="admin-select"
                              value={editRentalType}
                              onChange={(e) =>
                                setEditRentalType(e.target.value as RentalType)
                              }
                            >
                              {ADMIN_VEHICLE_RENTAL_TYPES.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            t.defaultRentalType
                          )}
                        </td>
                        <td>{t.vehicleCount ?? 0}</td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          {isEditing ? (
                            <>
                              <button
                                type="button"
                                className="admin-btn"
                                disabled={saving}
                                onClick={() => void handleSaveEdit(t.id)}
                              >
                                Enregistrer
                              </button>
                              <button
                                type="button"
                                className="admin-btn"
                                style={{ marginLeft: "0.35rem" }}
                                onClick={() => setEditingId(null)}
                              >
                                Annuler
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="admin-btn"
                                onClick={() =>
                                  startEdit(t.id, t.label, t.pricePerDay, t.defaultRentalType)
                                }
                              >
                                Modifier
                              </button>
                              <button
                                type="button"
                                className="admin-btn"
                                style={{ marginLeft: "0.35rem", color: "var(--danger)" }}
                                disabled={(t.vehicleCount ?? 0) > 0}
                                onClick={() => void handleDelete(t.id, t.label)}
                              >
                                Supprimer
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        ))
      )}
    </div>
  );
}
