import type { FleetVehicleFormState } from "@/components/admin/panels/FleetVehicleFloatModal";
import { DEFAULT_GORIDE_CITY } from "@/lib/platform/cities";

const STORAGE_KEY = "goride-admin-fleet-vehicle-draft";

export type FleetFormAutosaveStatus = "idle" | "saving" | "saved" | "error";

export type FleetFormDraftEnvelope = {
  form: FleetVehicleFormState;
  editingId: string | null;
  draftVehicleId: string | null;
  savedAt: string;
};

export function saveFleetFormDraft(envelope: FleetFormDraftEnvelope): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    /* quota dépassé */
  }
}

export function loadFleetFormDraft(): FleetFormDraftEnvelope | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as FleetFormDraftEnvelope;
    if (!parsed?.form || typeof parsed.form !== "object") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearFleetFormDraft(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function hasFleetFormDraftContent(form: FleetVehicleFormState): boolean {
  return Boolean(
    form.brand.trim() ||
      form.model.trim() ||
      form.licensePlate.trim() ||
      form.description.trim() ||
      form.imageUrls.length > 0,
  );
}

/** Champs minimum pour créer un brouillon serveur (auto-sauvegarde). */
export function canAutosaveToServer(form: FleetVehicleFormState): boolean {
  return Boolean(form.brand.trim() && form.model.trim() && form.pricePerDay >= 1000);
}

export function buildFleetFormSavePayload(form: FleetVehicleFormState) {
  return {
    ...form,
    city: form.city?.trim() || DEFAULT_GORIDE_CITY,
    brand: form.brand.trim(),
    model: form.model.trim(),
    licensePlate: form.licensePlate.trim(),
    description: form.description.trim() || null,
    imageUrls: form.imageUrls,
    pricePerDay: form.pricePerDay,
    customAbidjanPrice: form.useCustomAbidjanPrice
      ? form.customAbidjanPrice ?? form.pricePerDay
      : form.customAbidjanPrice,
    customHorsAbidjanPrice: form.useCustomHorsAbidjanPrice
      ? form.customHorsAbidjanPrice ?? form.pricePerDay
      : form.customHorsAbidjanPrice,
  };
}

export function fleetFormSnapshot(
  form: FleetVehicleFormState,
  editingId: string | null,
  draftVehicleId: string | null,
): string {
  return JSON.stringify({ form, editingId, draftVehicleId });
}
