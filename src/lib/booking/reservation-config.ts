import type { User } from "@prisma/client";

export type BookingConfirmationMode = "instant" | "validated";

export function getBookingConfirmationMode(): BookingConfirmationMode {
  const raw =
    typeof window === "undefined"
      ? process.env.BOOKING_CONFIRMATION_MODE
      : process.env.NEXT_PUBLIC_BOOKING_CONFIRMATION_MODE ??
        process.env.BOOKING_CONFIRMATION_MODE;
  if (raw === "instant") return "instant";
  return "validated";
}

/** Réservation confirmée immédiatement (sans validation manuelle admin). */
export function shouldAutoConfirmBooking(user: Pick<User, "identityStatus" | "licenseVerified">): boolean {
  if (getBookingConfirmationMode() === "validated") return false;
  if (process.env.BOOKING_INSTANT_ALWAYS === "true") return true;
  return user.identityStatus === "verifie" && user.licenseVerified;
}

export function confirmationModeLabel(mode: BookingConfirmationMode): string {
  return mode === "instant" ? "Confirmation instantanée" : "Validation par l'agence";
}
