"use client";

import { useCallback, useEffect, useState } from "react";
import {
  HOME_BANNER_PLACEMENTS,
  HOME_BANNER_PLACEMENT_LABELS,
  type HomeBannerPlacement,
} from "@/lib/public/home-banners";
import {
  OPEN_HOME_BANNER_EDITOR_EVENT,
  type HomeBannerFormRow,
} from "@/lib/admin/home-banner-editor";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { HomeBannerFloatModal } from "./HomeBannerFloatModal";

function emptyRow(placement: HomeBannerPlacement): HomeBannerFormRow {
  return {
    placement,
    title: "",
    subtitle: "",
    imageUrl: "",
    linkHref: "",
    linkLabel: "",
    isActive: true,
  };
}

export function HomeBannersEditor({ active }: { active: boolean }) {
  const [rows, setRows] = useState<HomeBannerFormRow[]>(
    HOME_BANNER_PLACEMENTS.map((p) => emptyRow(p)),
  );
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editorRow, setEditorRow] = useState<HomeBannerFormRow | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/home-banners");
      if (!res.ok) throw new Error("Chargement impossible");
      const json = (await res.json()) as {
        banners: Array<{
          placement: string;
          title: string;
          subtitle: string | null;
          imageUrl: string | null;
          linkHref: string | null;
          linkLabel: string | null;
          isActive: boolean;
        }>;
      };
      const byPlacement = new Map(json.banners.map((b) => [b.placement, b]));
      setRows(
        HOME_BANNER_PLACEMENTS.map((placement) => {
          const row = byPlacement.get(placement);
          if (!row) return emptyRow(placement);
          return {
            placement,
            title: row.title ?? "",
            subtitle: row.subtitle ?? "",
            imageUrl: row.imageUrl ?? "",
            linkHref: row.linkHref ?? "",
            linkLabel: row.linkLabel ?? "",
            isActive: row.isActive,
          };
        }),
      );
    } catch (err) {
      toastOnError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  const openEditor = useCallback(
    (placement?: HomeBannerPlacement) => {
      const target = placement ?? HOME_BANNER_PLACEMENTS[0];
      const existing = rows.find((r) => r.placement === target) ?? emptyRow(target);
      setEditorRow({ ...existing });
      setModalOpen(true);
    },
    [rows],
  );

  useEffect(() => {
    if (!active) return;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ placement?: HomeBannerPlacement }>).detail;
      openEditor(detail?.placement);
    };
    window.addEventListener(OPEN_HOME_BANNER_EDITOR_EVENT, handler);
    return () => window.removeEventListener(OPEN_HOME_BANNER_EDITOR_EVENT, handler);
  }, [active, openEditor]);

  function handleEditorChange(next: HomeBannerFormRow) {
    if (editorRow && next.placement !== editorRow.placement) {
      const fromList = rows.find((r) => r.placement === next.placement) ?? emptyRow(next.placement);
      setEditorRow(fromList);
      return;
    }
    setEditorRow(next);
  }

  async function saveEditor() {
    if (!editorRow) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/home-banners", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          placement: editorRow.placement,
          title: editorRow.title,
          subtitle: editorRow.subtitle || null,
          imageUrl: editorRow.imageUrl || null,
          linkHref: editorRow.linkHref || null,
          linkLabel: editorRow.linkLabel || null,
          isActive: editorRow.isActive,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Enregistrement impossible");
      toastOnSuccess(`Bannière « ${HOME_BANNER_PLACEMENT_LABELS[editorRow.placement]} » enregistrée.`);
      setModalOpen(false);
      setEditorRow(null);
      await load();
    } catch (err) {
      toastOnError(err);
    } finally {
      setSaving(false);
    }
  }

  const activeCount = rows.filter((r) => r.isActive && r.title.trim()).length;

  return (
    <>
      <div
        id="settings-home-banners"
        className="card card-elevated admin-settings-section"
        style={{ marginBottom: "1.25rem" }}
      >
        <div className="card-header">
          <div>
            <span className="card-title">Bannières page d&apos;accueil</span>
            <span className="card-sub">
              {activeCount} bannière{activeCount > 1 ? "s" : ""} active(s) sur {HOME_BANNER_PLACEMENTS.length}{" "}
              emplacements
            </span>
          </div>
          <button type="button" className="btn btn-gold" onClick={() => openEditor()}>
            <i className="fas fa-plus" aria-hidden /> Ajouter / modifier une bannière
          </button>
        </div>

        <div className="admin-banner-list">
          {loading ? <p className="card-sub admin-bookings-empty">Chargement…</p> : null}
          {!loading
            ? rows.map((row) => {
                const configured = Boolean(row.title.trim() || row.imageUrl.trim());
                return (
                  <article
                    key={row.placement}
                    id={`settings-banner-${row.placement}`}
                    className="admin-banner-list-item admin-settings-section"
                  >
                    <div className="admin-banner-list-item__main">
                      <span className="admin-banner-list-item__placement">
                        {HOME_BANNER_PLACEMENT_LABELS[row.placement]}
                      </span>
                      <span className="admin-banner-list-item__title">
                        {row.title.trim() || "Non configurée"}
                      </span>
                      {row.subtitle ? (
                        <span className="admin-table-sub">{row.subtitle}</span>
                      ) : null}
                    </div>
                    <div className="admin-banner-list-item__meta">
                      <span className={`badge ${row.isActive && configured ? "active" : "pending"}`}>
                        {row.isActive ? (configured ? "Active" : "Activée · vide") : "Masquée"}
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => openEditor(row.placement)}
                      >
                        Modifier
                      </button>
                    </div>
                  </article>
                );
              })
            : null}
        </div>
      </div>

      <HomeBannerFloatModal
        open={modalOpen}
        row={editorRow}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditorRow(null);
        }}
        onChange={handleEditorChange}
        onSave={() => void saveEditor()}
      />
    </>
  );
}
