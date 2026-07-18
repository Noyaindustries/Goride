import type { AdminPromoCampaignRow } from "@/components/admin/admin-types";
import { KIND_LABELS } from "@/lib/admin/promotions-panel-data";

export const PROMO_KINDS = ["standard", "flash", "corporate", "referral"] as const;
export type PromoFormKind = (typeof PROMO_KINDS)[number];
export type PromoFormDiscountType = "percent" | "fixed";

export type PromoFormState = {
  code: string;
  kind: PromoFormKind;
  title: string;
  description: string;
  discountType: PromoFormDiscountType;
  discountValue: string;
  minBookingAmount: string;
  maxDiscount: string;
  maxRedemptions: string;
  validFrom: string;
  validUntil: string;
  flashEndsAt: string;
  isActive: boolean;
  organizationId: string;
};

export type PromoFormPreview = {
  code: string;
  title: string;
  discountLabel: string;
  kindLabel: string;
  conditions: string[];
  statusLabel: string;
  statusTone: "active" | "pending" | "inactive";
  sampleSaving: string | null;
};

export const KIND_HINTS: Record<PromoFormKind, string> = {
  standard: "Code public classique, utilisable par tous les clients éligibles.",
  flash: "Offre limitée dans le temps — définissez une date de fin flash.",
  corporate: "Réservé aux membres d’une organisation (ID MongoDB).",
  referral: "Parrainage : une seule utilisation par filleul en général.",
};

export type PromoTemplate = {
  id: string;
  label: string;
  description: string;
  icon: string;
  patch: Partial<PromoFormState>;
};

export const PROMO_TEMPLATES: PromoTemplate[] = [
  {
    id: "welcome",
    label: "Bienvenue −15 %",
    description: "Remise % sans plafond court",
    icon: "fa-gift",
    patch: {
      kind: "standard",
      discountType: "percent",
      discountValue: "15",
      title: "Bienvenue GoRide",
      description: "−15 % sur votre première location.",
      minBookingAmount: "",
      maxDiscount: "25000",
      maxRedemptions: "500",
    },
  },
  {
    id: "flash",
    label: "Flash 24 h",
    description: "Urgence + fin demain",
    icon: "fa-bolt",
    patch: {
      kind: "flash",
      discountType: "percent",
      discountValue: "20",
      title: "Offre flash 24 h",
      description: "−20 % pendant 24 heures seulement.",
      maxRedemptions: "100",
    },
  },
  {
    id: "fixed",
    label: "5 000 XOF offerts",
    description: "Montant fixe + minimum",
    icon: "fa-coins",
    patch: {
      kind: "standard",
      discountType: "fixed",
      discountValue: "5000",
      title: "5 000 XOF de réduction",
      description: "Remise fixe sur le montant de la location.",
      minBookingAmount: "20000",
      maxDiscount: "",
    },
  },
  {
    id: "corporate",
    label: "Corporate −10 %",
    description: "Contrat entreprise",
    icon: "fa-building",
    patch: {
      kind: "corporate",
      discountType: "percent",
      discountValue: "10",
      title: "Tarif entreprise",
      description: "Réservé aux collaborateurs inscrits.",
    },
  },
];

export function emptyPromoForm(): PromoFormState {
  return {
    code: "",
    kind: "standard",
    title: "",
    description: "",
    discountType: "percent",
    discountValue: "10",
    minBookingAmount: "",
    maxDiscount: "",
    maxRedemptions: "",
    validFrom: "",
    validUntil: "",
    flashEndsAt: "",
    isActive: true,
    organizationId: "",
  };
}

export function toDatetimeLocal(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function promoFormFromRow(row: AdminPromoCampaignRow): PromoFormState {
  return {
    code: row.code,
    kind: row.kind as PromoFormKind,
    title: row.title,
    description: row.description ?? "",
    discountType: row.discountType as PromoFormDiscountType,
    discountValue: String(row.discountValue),
    minBookingAmount: row.minBookingAmount != null ? String(row.minBookingAmount) : "",
    maxDiscount: row.maxDiscount != null ? String(row.maxDiscount) : "",
    maxRedemptions: row.maxRedemptions != null ? String(row.maxRedemptions) : "",
    validFrom: toDatetimeLocal(row.validFrom),
    validUntil: toDatetimeLocal(row.validUntil),
    flashEndsAt: toDatetimeLocal(row.flashEndsAt),
    isActive: row.isActive,
    organizationId: row.organizationId ?? "",
  };
}

function parseNum(value: string): number | null {
  if (!value.trim()) return null;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : null;
}

export function validatePromoForm(form: PromoFormState): Record<string, string> {
  const errors: Record<string, string> = {};
  const code = form.code.trim();

  if (!code) errors.code = "Le code est obligatoire.";
  else if (code.length < 3) errors.code = "Minimum 3 caractères.";
  else if (!/^[A-Z0-9_-]+$/.test(code)) {
    errors.code = "Lettres majuscules, chiffres, tirets et underscores uniquement.";
  }

  if (!form.title.trim()) errors.title = "Le titre est obligatoire.";

  const value = parseNum(form.discountValue);
  if (value == null || value <= 0) errors.discountValue = "Valeur de remise invalide.";
  else if (form.discountType === "percent" && value > 100) {
    errors.discountValue = "Le pourcentage ne peut pas dépasser 100 %.";
  }

  const minAmt = parseNum(form.minBookingAmount);
  if (form.minBookingAmount && minAmt == null) {
    errors.minBookingAmount = "Montant minimum invalide.";
  }

  const maxDisc = parseNum(form.maxDiscount);
  if (form.maxDiscount && maxDisc == null) {
    errors.maxDiscount = "Plafond invalide.";
  }

  const maxRed = form.maxRedemptions ? Number.parseInt(form.maxRedemptions, 10) : null;
  if (form.maxRedemptions && (maxRed == null || maxRed < 1)) {
    errors.maxRedemptions = "Nombre d’utilisations invalide.";
  }

  if (form.kind === "flash" && !form.flashEndsAt) {
    errors.flashEndsAt = "Indiquez la fin de l’offre flash.";
  }

  if (form.kind === "corporate" && !form.organizationId.trim()) {
    errors.organizationId = "L’ID organisation est requis pour le corporate.";
  }

  const from = form.validFrom ? new Date(form.validFrom) : null;
  const until = form.validUntil ? new Date(form.validUntil) : null;
  if (from && until && from.getTime() > until.getTime()) {
    errors.validUntil = "La date de fin doit être après le début.";
  }

  if (form.flashEndsAt && until) {
    const flash = new Date(form.flashEndsAt);
    if (flash.getTime() > until.getTime()) {
      errors.flashEndsAt = "La fin flash ne peut pas dépasser la validité globale.";
    }
  }

  return errors;
}

export function buildPromoFormPayload(form: PromoFormState) {
  return {
    code: form.code.trim().toUpperCase(),
    kind: form.kind,
    title: form.title.trim(),
    description: form.description.trim() || undefined,
    discountType: form.discountType,
    discountValue: Number.parseFloat(form.discountValue),
    minBookingAmount: form.minBookingAmount ? Number.parseFloat(form.minBookingAmount) : null,
    maxDiscount: form.maxDiscount ? Number.parseFloat(form.maxDiscount) : null,
    maxRedemptions: form.maxRedemptions ? Number.parseInt(form.maxRedemptions, 10) : null,
    validFrom: form.validFrom ? new Date(form.validFrom).toISOString() : null,
    validUntil: form.validUntil ? new Date(form.validUntil).toISOString() : null,
    flashEndsAt: form.flashEndsAt ? new Date(form.flashEndsAt).toISOString() : null,
    isActive: form.isActive,
    organizationId: form.organizationId.trim() || null,
  };
}

function formatXof(amount: number): string {
  return `${Math.round(amount).toLocaleString("fr-FR")} XOF`;
}

export function buildPromoPreview(form: PromoFormState, now = Date.now()): PromoFormPreview {
  const code = form.code.trim().toUpperCase() || "CODE_PROMO";
  const title = form.title.trim() || "Titre de la campagne";
  const value = parseNum(form.discountValue) ?? 0;
  const minAmt = parseNum(form.minBookingAmount);
  const maxDisc = parseNum(form.maxDiscount);

  const discountLabel =
    form.discountType === "percent"
      ? `−${value} %`
      : `−${formatXof(value)}`;

  const conditions: string[] = [];
  if (minAmt != null && minAmt > 0) {
    conditions.push(`Commande min. ${formatXof(minAmt)}`);
  }
  if (maxDisc != null && maxDisc > 0 && form.discountType === "percent") {
    conditions.push(`Plafond ${formatXof(maxDisc)}`);
  }
  if (form.maxRedemptions) {
    conditions.push(`Max. ${form.maxRedemptions} utilisation(s)`);
  }
  if (form.kind === "flash" && form.flashEndsAt) {
    conditions.push(`Flash jusqu’au ${new Date(form.flashEndsAt).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`);
  } else if (form.validUntil) {
    conditions.push(`Valable jusqu’au ${new Date(form.validUntil).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}`);
  }

  let statusLabel = form.isActive ? "Active" : "Inactive";
  let statusTone: PromoFormPreview["statusTone"] = form.isActive ? "active" : "inactive";

  const endMs = form.kind === "flash" && form.flashEndsAt
    ? new Date(form.flashEndsAt).getTime()
    : form.validUntil
      ? new Date(form.validUntil).getTime()
      : null;

  if (form.isActive && endMs != null && endMs < now) {
    statusLabel = "Expirée";
    statusTone = "inactive";
  } else if (form.isActive && endMs != null && endMs - now < 7 * 24 * 60 * 60 * 1000) {
    statusLabel = "Expire bientôt";
    statusTone = "pending";
  }

  const sampleBase = 50_000;
  let sampleSaving: string | null = null;
  if (value > 0 && (minAmt == null || sampleBase >= minAmt)) {
    let saving =
      form.discountType === "percent"
        ? (sampleBase * value) / 100
        : value;
    if (maxDisc != null && maxDisc > 0) saving = Math.min(saving, maxDisc);
    sampleSaving = `Sur ${formatXof(sampleBase)} → économie ~${formatXof(saving)}`;
  }

  return {
    code,
    title,
    discountLabel,
    kindLabel: KIND_LABELS[form.kind] ?? form.kind,
    conditions,
    statusLabel,
    statusTone,
    sampleSaving,
  };
}

export function generatePromoCode(kind: PromoFormKind): string {
  const prefix =
    kind === "flash" ? "FLASH" : kind === "corporate" ? "PRO" : kind === "referral" ? "PARRAIN" : "GO";
  const n = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${n}`;
}

export function defaultFlashEnd(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setMinutes(0, 0, 0);
  return toDatetimeLocal(d.toISOString());
}

export function applyPromoTemplate(
  current: PromoFormState,
  template: PromoTemplate,
): PromoFormState {
  const next = { ...current, ...template.patch };
  if (template.id === "flash" && !next.flashEndsAt) {
    next.flashEndsAt = defaultFlashEnd();
  }
  if (!next.code && template.id !== "corporate") {
    next.code = generatePromoCode(next.kind);
  }
  return next;
}
