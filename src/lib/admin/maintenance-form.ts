import type { RevisionTrackingRow } from "@/lib/admin/types";

export const WORK_ORDER_TYPES = [
  "revision",
  "constructeur",
  "pneus",
  "freins",
  "batterie",
  "autre",
] as const;

export type WorkOrderType = (typeof WORK_ORDER_TYPES)[number];

export const WORK_ORDER_TYPE_LABELS: Record<WorkOrderType, string> = {
  revision: "Révision périodique",
  constructeur: "Rappel constructeur",
  pneus: "Pneumatiques",
  freins: "Freinage",
  batterie: "Batterie / électrique",
  autre: "Autre intervention",
};

export type WorkOrderFormState = {
  vehicleId: string;
  supplierId: string;
  title: string;
  type: WorkOrderType;
  scheduledAt: string;
  estimatedCost: string;
  notes: string;
  setVehicleMaintenance: boolean;
};

export const WORK_ORDER_TEMPLATES: {
  id: string;
  label: string;
  description: string;
  icon: string;
  type: WorkOrderType;
  title: string;
  daysOffset: number;
}[] = [
  {
    id: "revision",
    label: "Révision",
    description: "Vidange, filtres, contrôles",
    icon: "fa-oil-can",
    type: "revision",
    title: "Révision périodique",
    daysOffset: 2,
  },
  {
    id: "pneus",
    label: "Pneus",
    description: "Montage ou équilibrage",
    icon: "fa-circle",
    type: "pneus",
    title: "Intervention pneumatiques",
    daysOffset: 1,
  },
  {
    id: "freins",
    label: "Freins",
    description: "Plaquettes ou disques",
    icon: "fa-compact-disc",
    type: "freins",
    title: "Contrôle freinage",
    daysOffset: 1,
  },
  {
    id: "constructeur",
    label: "Constructeur",
    description: "Campagne officielle",
    icon: "fa-industry",
    type: "constructeur",
    title: "Rappel constructeur",
    daysOffset: 3,
  },
];

export function defaultScheduledAt(daysFromNow = 1): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setMinutes(0, 0, 0);
  return toDatetimeLocal(d);
}

export function toDatetimeLocal(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function emptyWorkOrderForm(): WorkOrderFormState {
  return {
    vehicleId: "",
    supplierId: "",
    title: "",
    type: "revision",
    scheduledAt: defaultScheduledAt(1),
    estimatedCost: "",
    notes: "",
    setVehicleMaintenance: true,
  };
}

export function workOrderFormFromRevision(row: RevisionTrackingRow): WorkOrderFormState {
  const form = emptyWorkOrderForm();
  form.vehicleId = row.vehicleId;
  form.title =
    row.urgency === "overdue" || row.urgency === "immobilized"
      ? `Révision urgente — ${row.label}`
      : `Révision — ${row.label}`;
  form.type = "revision";
  form.scheduledAt = defaultScheduledAt(row.urgency === "overdue" ? 0 : 1);
  form.setVehicleMaintenance =
    row.urgency === "overdue" || row.urgency === "immobilized" || row.status === "maintenance";
  return form;
}

export function applyWorkOrderTemplate(
  form: WorkOrderFormState,
  templateId: string,
): WorkOrderFormState {
  const t = WORK_ORDER_TEMPLATES.find((x) => x.id === templateId);
  if (!t) return form;
  return {
    ...form,
    type: t.type,
    title: form.title || t.title,
    scheduledAt: defaultScheduledAt(t.daysOffset),
  };
}

export type WorkOrderFormErrors = Partial<Record<keyof WorkOrderFormState, string>>;

export function validateWorkOrderForm(form: WorkOrderFormState): WorkOrderFormErrors {
  const errors: WorkOrderFormErrors = {};
  if (!form.vehicleId) errors.vehicleId = "Sélectionnez un véhicule.";
  if (!form.title.trim()) errors.title = "Titre requis.";
  if (form.title.trim().length > 120) errors.title = "120 caractères maximum.";
  if (!form.scheduledAt) {
    errors.scheduledAt = "Date planifiée requise.";
  } else if (Number.isNaN(new Date(form.scheduledAt).getTime())) {
    errors.scheduledAt = "Date invalide.";
  }
  if (form.estimatedCost.trim()) {
    const n = Number(form.estimatedCost);
    if (!Number.isFinite(n) || n < 0) errors.estimatedCost = "Montant invalide.";
  }
  return errors;
}

export function buildWorkOrderPayload(form: WorkOrderFormState) {
  const cost = form.estimatedCost.trim() ? Number(form.estimatedCost) : undefined;
  return {
    vehicleId: form.vehicleId,
    supplierId: form.supplierId || undefined,
    title: form.title.trim(),
    type: form.type,
    scheduledAt: new Date(form.scheduledAt).toISOString(),
    estimatedCost: cost,
    notes: form.notes.trim() || undefined,
    setVehicleMaintenance: form.setVehicleMaintenance,
  };
}
