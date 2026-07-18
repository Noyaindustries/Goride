"use client";

import { useState } from "react";
import { useFleetCategories } from "@/hooks/useFleetCategories";
import { notifyApiResponse } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

type VehicleCategoriesEditorProps = {
  active: boolean;
};

export function VehicleCategoriesEditor({ active }: VehicleCategoriesEditorProps) {
  const { categories, loading, refresh } = useFleetCategories(true);
  const [label, setLabel] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editSortOrder, setEditSortOrder] = useState("");

  if (!active) return null;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = label.trim();
    if (trimmed.length < 2) {
      toast.error("Indiquez un libellé (2 caractères minimum).");
      return;
    }
    setSaving(true);
    const res = await fetch("/api/admin/vehicle-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: trimmed }),
    });
    setSaving(false);
    if (await notifyApiResponse(res, { successMessage: "Catégorie créée." })) {
      setLabel("");
      void refresh();
    }
  }

  function startEdit(slug: string, catLabel: string, sortOrder: number) {
    setEditingSlug(slug);
    setEditLabel(catLabel);
    setEditSortOrder(String(sortOrder));
  }

  function cancelEdit() {
    setEditingSlug(null);
    setEditLabel("");
    setEditSortOrder("");
  }

  async function handleSaveEdit(slug: string) {
    const trimmed = editLabel.trim();
    if (trimmed.length < 2) {
      toast.error("Libellé : 2 caractères minimum.");
      return;
    }
    const sortOrder = editSortOrder.trim() === "" ? undefined : Number(editSortOrder);
    if (sortOrder !== undefined && (!Number.isFinite(sortOrder) || sortOrder < 0)) {
      toast.error("Ordre d'affichage invalide.");
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/admin/vehicle-categories/${encodeURIComponent(slug)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: trimmed,
        ...(sortOrder !== undefined ? { sortOrder } : {}),
      }),
    });
    setSaving(false);
    if (await notifyApiResponse(res, { successMessage: "Catégorie mise à jour." })) {
      cancelEdit();
      void refresh();
    }
  }

  async function handleDelete(slug: string, catLabel: string) {
    if (
      !window.confirm(
        `Supprimer la catégorie « ${catLabel} » ?\n\nImpossible si des véhicules l'utilisent encore.`,
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/vehicle-categories/${encodeURIComponent(slug)}`, {
      method: "DELETE",
    });
    if (await notifyApiResponse(res, { successMessage: "Catégorie supprimée." })) {
      void refresh();
    }
  }

  return (
    <div id="settings-categories" className="card" style={{ marginBottom: "1.25rem" }}>
      <span className="card-title">Catégories véhicules</span>
      <p className="card-sub" style={{ marginTop: "0.35rem" }}>
        Gérez les catégories proposées à la création de véhicules et dans les filtres du catalogue.
      </p>

      <form
        onSubmit={(e) => void handleCreate(e)}
        className="admin-fleet-categories-form"
        style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "1rem" }}
      >
        <input
          className="admin-select"
          type="text"
          placeholder="Nouvelle catégorie (ex. Utilitaire)"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          maxLength={64}
          style={{ flex: "1 1 200px", minWidth: 180 }}
        />
        <button type="submit" className="btn btn-gold" disabled={saving}>
          {saving ? "…" : "Ajouter"}
        </button>
      </form>

      {loading ? (
        <p className="card-sub" style={{ marginTop: "1rem" }}>
          Chargement…
        </p>
      ) : categories.length === 0 ? (
        <p className="card-sub" style={{ marginTop: "1rem" }}>
          Aucune catégorie.
        </p>
      ) : (
        <table className="admin-table" style={{ marginTop: "1rem", width: "100%" }}>
          <thead>
            <tr>
              <th>Libellé</th>
              <th>Identifiant</th>
              <th>Ordre</th>
              <th>Véhicules</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => {
              const isEditing = editingSlug === c.slug;
              return (
                <tr key={c.slug}>
                  <td className="bold">
                    {isEditing ? (
                      <input
                        className="admin-select"
                        type="text"
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        maxLength={64}
                        style={{ width: "100%", minWidth: 140 }}
                      />
                    ) : (
                      c.label
                    )}
                  </td>
                  <td>
                    <code style={{ fontSize: "0.8rem" }}>{c.slug}</code>
                  </td>
                  <td>
                    {isEditing ? (
                      <input
                        className="admin-select"
                        type="number"
                        min={0}
                        max={9999}
                        value={editSortOrder}
                        onChange={(e) => setEditSortOrder(e.target.value)}
                        style={{ width: 72 }}
                        title="Ordre d'affichage (plus petit = plus haut)"
                      />
                    ) : (
                      c.sortOrder
                    )}
                  </td>
                  <td>{c.vehicleCount ?? 0}</td>
                  <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          className="admin-btn"
                          disabled={saving}
                          onClick={() => void handleSaveEdit(c.slug)}
                        >
                          Enregistrer
                        </button>
                        <button
                          type="button"
                          className="admin-btn"
                          style={{ marginLeft: "0.35rem" }}
                          onClick={cancelEdit}
                        >
                          Annuler
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          className="admin-btn"
                          onClick={() => startEdit(c.slug, c.label, c.sortOrder)}
                        >
                          Modifier
                        </button>
                        <button
                          type="button"
                          className="admin-btn"
                          style={{ marginLeft: "0.35rem", color: "var(--danger)" }}
                          disabled={(c.vehicleCount ?? 0) > 0}
                          title={
                            (c.vehicleCount ?? 0) > 0
                              ? "Réassignez les véhicules avant suppression"
                              : "Supprimer"
                          }
                          onClick={() => void handleDelete(c.slug, c.label)}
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
  );
}
