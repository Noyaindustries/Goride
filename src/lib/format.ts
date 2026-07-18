const CATEGORY_LABELS: Record<string, string> = {
  economique: "Économique",
  compacte: "Compacte",
  suv: "SUV",
  premium: "Premium",
  luxe: "Luxe",
  electrique: "Électrique",
};

const FUEL_LABELS: Record<string, string> = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  electrique: "Électrique",
};

const STATUS_LABELS: Record<string, string> = {
  en_attente: "En attente",
  confirmee: "Confirmée",
  en_cours: "En cours",
  terminee: "Terminée",
  annulee: "Annulée",
};

const VEHICLE_STATUS_LABELS: Record<string, string> = {
  disponible: "Disponible",
  reserve: "Réservé",
  en_location: "En location",
  maintenance: "En maintenance",
  hors_service: "Hors service",
};

const DAMAGE_STATUS_LABELS: Record<string, string> = {
  signale: "Signalé",
  en_reparation: "En réparation",
  resolu: "Résolu",
};

const TRANSMISSION_LABELS: Record<string, string> = {
  manuelle: "Manuelle",
  automatique: "Automatique",
};

export function formatCategory(
  category: string,
  labels?: Record<string, string>,
): string {
  return labels?.[category] ?? CATEGORY_LABELS[category] ?? category.replace(/_/g, " ");
}

export function formatFuel(fuel: string): string {
  return FUEL_LABELS[fuel] ?? fuel;
}

export function formatStatus(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function formatBookingStatus(
  status: string,
  opts?: { awaitingAdminValidation?: boolean },
): string {
  if (opts?.awaitingAdminValidation) {
    return "En attente de validation";
  }
  return formatStatus(status);
}

export function formatVehicleStatus(status: string): string {
  return VEHICLE_STATUS_LABELS[status] ?? status;
}

export function formatDamageStatus(status: string): string {
  return DAMAGE_STATUS_LABELS[status] ?? status;
}

export function formatTransmission(transmission: string): string {
  return TRANSMISSION_LABELS[transmission] ?? transmission;
}

export function formatMileage(km: number): string {
  return new Intl.NumberFormat("fr-FR").format(km) + " km";
}

export function maskLicensePlate(plate: string): string {
  const parts = plate.split("-");
  if (parts.length >= 3) {
    return `${parts[0]}-•••-${parts[parts.length - 1]}`;
  }
  return "•••••••";
}

import {
  CURRENCY_DISPLAY_LABEL,
  DEFAULT_CURRENCY,
  normalizeDisplayCurrency,
} from "@/lib/currency";

export const HOURS_PER_DAY = 24;

/** Le champ `pricePerDay` en base correspond au tarif horaire du véhicule. */
export function resolveHourlyRate(storedPrice: number): number {
  return storedPrice;
}

/** @deprecated Utiliser `resolveHourlyRate` — les tarifs véhicule sont horaires. */
export function hourlyPriceFromDaily(storedPrice: number): number {
  return resolveHourlyRate(storedPrice);
}

export function formatHourlyPrice(
  hourlyRate: number,
  currency = DEFAULT_CURRENCY,
): string {
  return formatPrice(resolveHourlyRate(hourlyRate), currency);
}

/** Affiche le tarif stocké selon le créneau du véhicule (heure ou jour). */
export function formatVehicleListingPrice(
  storedHourlyRate: number,
  rentalType: "horaire" | "journaliere",
  currency = DEFAULT_CURRENCY,
): string {
  const amount =
    rentalType === "journaliere"
      ? Math.round(resolveHourlyRate(storedHourlyRate) * HOURS_PER_DAY)
      : resolveHourlyRate(storedHourlyRate);
  return formatPrice(amount, currency);
}

/** Montant déjà en EUR (module admin finance). */
export function formatEuro(amount: number): string {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPrice(amount: number, currency = DEFAULT_CURRENCY): string {
  const code = normalizeDisplayCurrency(currency);
  if (code === "EUR") {
    return formatEuro(amount);
  }
  if (code === DEFAULT_CURRENCY) {
    const formatted = new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: 0,
    }).format(Math.round(amount));
    return `${formatted} ${CURRENCY_DISPLAY_LABEL}`;
  }
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: code,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(value: string | number): string {
  const timestamp = typeof value === "string" ? new Date(value).getTime() : value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(timestamp));
}

export function formatDateTime(value: string | number): string {
  const timestamp = typeof value === "string" ? new Date(value).getTime() : value;
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(timestamp));
}

export function toDateInputValue(timestamp: number): string {
  return new Date(timestamp).toISOString().split("T")[0];
}

export function toDateTimeInputValue(timestamp: number): string {
  const date = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Date seule (YYYY-MM-DD) ou datetime-local (YYYY-MM-DDTHH:mm). */
export function parseDateInput(value: string): number {
  if (value.includes("T")) {
    return new Date(value).getTime();
  }
  return new Date(value + "T12:00:00").getTime();
}

export function parseDateTimeInput(value: string): number {
  if (!value) return Number.NaN;
  if (value.includes("T")) {
    return new Date(value).getTime();
  }
  return new Date(`${value}T09:00:00`).getTime();
}

export function normalizeDateTimeInput(value: string): string {
  if (!value) return "";
  if (value.includes("T")) return value;
  return `${value}T09:00`;
}
