"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FleetVehicleFormState } from "./FleetVehicleFloatModal";
import {
  buildFleetFormSavePayload,
  canAutosaveToServer,
  clearFleetFormDraft,
  fleetFormSnapshot,
  loadFleetFormDraft,
  saveFleetFormDraft,
  type FleetFormAutosaveStatus,
} from "@/lib/admin/fleet-form-draft";
import { toast } from "@/lib/toast";

const AUTOSAVE_MS = 1_500;

type UseFleetVehicleFormAutosaveOptions = {
  active: boolean;
  showForm: boolean;
  form: FleetVehicleFormState;
  editingId: string | null;
  draftVehicleId: string | null;
  setDraftVehicleId: (id: string | null) => void;
  setEditingId: (id: string | null) => void;
  setError: (message: string | null) => void;
  onReload: () => void;
};

export function useFleetVehicleFormAutosave({
  active,
  showForm,
  form,
  editingId,
  draftVehicleId,
  setDraftVehicleId,
  setEditingId,
  setError,
  onReload,
}: UseFleetVehicleFormAutosaveOptions) {
  const [autosaveStatus, setAutosaveStatus] = useState<FleetFormAutosaveStatus>("idle");
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const lastSnapshotRef = useRef("");
  const persistInFlightRef = useRef(false);

  const vehicleId = editingId ?? draftVehicleId;

  const persistNow = useCallback(
    async (options?: { silent?: boolean; reload?: boolean }) => {
      const silent = options?.silent ?? false;
      const reload = options?.reload ?? false;

      if (!showForm || !active) return false;

      const snapshot = fleetFormSnapshot(form, editingId, draftVehicleId);
      if (snapshot === lastSnapshotRef.current && silent) {
        return true;
      }

      if (persistInFlightRef.current) return false;
      persistInFlightRef.current = true;
      setAutosaveStatus("saving");

      saveFleetFormDraft({
        form,
        editingId,
        draftVehicleId,
        savedAt: new Date().toISOString(),
      });

      if (vehicleId && !draftVehicleId) {
        setAutosaveStatus("saved");
        setLastSavedAt(new Date());
        lastSnapshotRef.current = snapshot;
        persistInFlightRef.current = false;
        if (!silent) {
          toast.info("Brouillon local enregistré. Cliquez sur Mettre à jour pour appliquer les changements.");
        }
        return true;
      }

      const payload = buildFleetFormSavePayload(form);
      let ok = true;
      let persistedId = vehicleId;

      try {
        if (vehicleId) {
          const res = await fetch(`/api/admin/vehicles/${vehicleId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          if (!res.ok) {
            const body = (await res.json().catch(() => null)) as { error?: string } | null;
            const msg = body?.error ?? "Sauvegarde impossible.";
            setAutosaveStatus("error");
            if (!silent) {
              setError(msg);
              toast.error(msg);
            }
            ok = false;
          }
        } else if (canAutosaveToServer(form)) {
          const res = await fetch("/api/admin/vehicles", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, asDraft: true }),
          });
          const body = (await res.json().catch(() => null)) as {
            id?: string;
            error?: string;
          } | null;
          if (!res.ok || !body?.id) {
            const msg = body?.error ?? "Brouillon impossible.";
            setAutosaveStatus("error");
            if (!silent) {
              setError(msg);
              toast.error(msg);
            }
            ok = false;
          } else {
            persistedId = body.id;
            setDraftVehicleId(body.id);
            setEditingId(body.id);
          }
        } else {
          setAutosaveStatus("saved");
          setLastSavedAt(new Date());
          lastSnapshotRef.current = snapshot;
          persistInFlightRef.current = false;
          if (!silent) toast.info("Brouillon local enregistré (complétez marque, modèle et tarif pour le serveur).");
          return true;
        }

        if (ok) {
          lastSnapshotRef.current = fleetFormSnapshot(
            form,
            persistedId ?? editingId,
            persistedId ?? draftVehicleId,
          );
          setAutosaveStatus("saved");
          setLastSavedAt(new Date());
          if (!silent) toast.success("Enregistré.");
          if (reload) onReload();
        }
      } catch {
        setAutosaveStatus("error");
        if (!silent) toast.error("Erreur réseau lors de la sauvegarde.");
        ok = false;
      }

      persistInFlightRef.current = false;
      return ok;
    },
    [
      active,
      showForm,
      form,
      editingId,
      draftVehicleId,
      vehicleId,
      setDraftVehicleId,
      setEditingId,
      setError,
      onReload,
    ],
  );

  useEffect(() => {
    if (!showForm || !active) return;
    const timer = window.setTimeout(() => {
      void persistNow({ silent: true });
    }, AUTOSAVE_MS);
    return () => window.clearTimeout(timer);
  }, [showForm, active, form, editingId, draftVehicleId, persistNow]);

  const restoreDraft = useCallback((): FleetVehicleFormState | null => {
    const envelope = loadFleetFormDraft();
    if (!envelope) return null;
    if (envelope.draftVehicleId) setDraftVehicleId(envelope.draftVehicleId);
    if (envelope.editingId) setEditingId(envelope.editingId);
    lastSnapshotRef.current = fleetFormSnapshot(
      envelope.form,
      envelope.editingId,
      envelope.draftVehicleId,
    );
    setLastSavedAt(envelope.savedAt ? new Date(envelope.savedAt) : null);
    setAutosaveStatus("saved");
    return envelope.form;
  }, [setDraftVehicleId, setEditingId]);

  const clearDraft = useCallback(() => {
    clearFleetFormDraft();
    lastSnapshotRef.current = "";
    setAutosaveStatus("idle");
    setLastSavedAt(null);
  }, []);

  return {
    autosaveStatus,
    lastSavedAt,
    persistNow,
    restoreDraft,
    clearDraft,
  };
}
