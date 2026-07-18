import type { RentalType } from "@/lib/booking-options";
import { HOURS_PER_DAY } from "@/lib/format";

export function isRentalType(value: string): value is RentalType {
  return value === "horaire" || value === "journaliere";
}

export function normalizeVehicleRentalType(value: string | null | undefined): RentalType {
  return value === "journaliere" ? "journaliere" : "horaire";
}

/** Convertit le montant saisi dans le formulaire admin vers le tarif horaire stocké en base. */
export function storedHourlyRateFromFormPrice(
  formPrice: number,
  rentalType: RentalType,
): number {
  if (rentalType === "journaliere") {
    return Math.max(1, formPrice / HOURS_PER_DAY);
  }
  return formPrice;
}

/** Affiche le tarif stocké dans l'unité choisie pour le formulaire admin. */
export function formPriceFromStoredHourlyRate(
  storedHourlyRate: number,
  rentalType: RentalType,
): number {
  if (rentalType === "journaliere") {
    return Math.round((storedHourlyRate * HOURS_PER_DAY) / 1000) * 1000;
  }
  return storedHourlyRate;
}

export function rentalPriceUnitLabel(rentalType: RentalType): string {
  return rentalType === "journaliere" ? "/ jour" : "/ h";
}
