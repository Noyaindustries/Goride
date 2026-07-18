import type { BookingKind } from "@prisma/client";
import type { RentalType, TravelZone } from "@/lib/booking-options";
import type { AdditionalServiceSelection } from "@/lib/additional-services/types";
import type { InsuranceSelection } from "@/lib/insurance/types";
import type { RoadsideAssistanceSelection } from "@/lib/roadside-assistance/types";
import type { VehicleOptionSelection } from "@/lib/vehicle-options/types";

export const MAX_ADVANCE_MONTHS = 12;
export const LAST_MINUTE_THRESHOLD_HOURS = 24;
export const ADVANCE_MIN_DAYS = 7;
export const FREE_MODIFICATIONS_MAX = 2;
export const FREE_MODIFICATION_MIN_HOURS_BEFORE_START = 48;
export const GROUP_MIN_SIZE = 2;
export const GROUP_MAX_SIZE = 15;
export const RECURRING_MIN_OCCURRENCES = 2;
export const RECURRING_MAX_OCCURRENCES = 12;

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export type ReservationRulesPayload = {
  maxAdvanceMonths: number;
  lastMinuteThresholdHours: number;
  advanceMinDays: number;
  freeModificationsMax: number;
  freeModificationMinHoursBeforeStart: number;
  groupMinSize: number;
  groupMaxSize: number;
  recurringMinOccurrences: number;
  recurringMaxOccurrences: number;
};

export function getReservationRules(): ReservationRulesPayload {
  return {
    maxAdvanceMonths: MAX_ADVANCE_MONTHS,
    lastMinuteThresholdHours: LAST_MINUTE_THRESHOLD_HOURS,
    advanceMinDays: ADVANCE_MIN_DAYS,
    freeModificationsMax: FREE_MODIFICATIONS_MAX,
    freeModificationMinHoursBeforeStart: FREE_MODIFICATION_MIN_HOURS_BEFORE_START,
    groupMinSize: GROUP_MIN_SIZE,
    groupMaxSize: GROUP_MAX_SIZE,
    recurringMinOccurrences: RECURRING_MIN_OCCURRENCES,
    recurringMaxOccurrences: RECURRING_MAX_OCCURRENCES,
  };
}

export function maxAdvanceDate(from = new Date()): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + MAX_ADVANCE_MONTHS);
  return d;
}

export function maxAdvanceDateInput(from = new Date()): string {
  return maxAdvanceDate(from).toISOString().slice(0, 10);
}

export function classifyBookingKind(start: Date, now = new Date()): BookingKind {
  const hoursUntilStart = (start.getTime() - now.getTime()) / MS_PER_HOUR;
  const daysUntilStart = (start.getTime() - now.getTime()) / MS_PER_DAY;

  if (hoursUntilStart <= LAST_MINUTE_THRESHOLD_HOURS && hoursUntilStart >= 0) {
    return "last_minute";
  }
  if (daysUntilStart >= ADVANCE_MIN_DAYS) {
    return "advance";
  }
  return "standard";
}

export type ValidateReservationInput = {
  start: Date;
  end: Date;
  bookingKind?: BookingKind;
  groupSize?: number;
  occurrenceCount?: number;
};

export type ValidateReservationResult = {
  ok: boolean;
  errors: string[];
  resolvedKind: BookingKind;
  flags: {
    isLastMinute: boolean;
    isAdvance: boolean;
    isFlexible: boolean;
  };
};

export function validateReservationWindow(
  input: ValidateReservationInput,
  now = new Date(),
): ValidateReservationResult {
  const errors: string[] = [];
  const { start, end } = input;

  if (end <= start) {
    errors.push("La date de fin doit être postérieure au départ.");
  }

  if (start < now) {
    errors.push("Le départ ne peut pas être dans le passé.");
  }

  const maxAdvance = maxAdvanceDate(now);
  if (start > maxAdvance) {
    errors.push(`La réservation est limitée à ${MAX_ADVANCE_MONTHS} mois à l'avance.`);
  }

  let resolvedKind = input.bookingKind ?? classifyBookingKind(start, now);

  if (resolvedKind === "group") {
    const size = input.groupSize ?? 0;
    if (size < GROUP_MIN_SIZE || size > GROUP_MAX_SIZE) {
      errors.push(`Le groupe doit compter entre ${GROUP_MIN_SIZE} et ${GROUP_MAX_SIZE} personnes.`);
    }
  }

  if (resolvedKind === "recurring") {
    const count = input.occurrenceCount ?? 0;
    if (count < RECURRING_MIN_OCCURRENCES || count > RECURRING_MAX_OCCURRENCES) {
      errors.push(
        `La récurrence accepte entre ${RECURRING_MIN_OCCURRENCES} et ${RECURRING_MAX_OCCURRENCES} occurrences.`,
      );
    }
  }

  if (resolvedKind === "last_minute") {
    const hours = (start.getTime() - now.getTime()) / MS_PER_HOUR;
    if (hours > LAST_MINUTE_THRESHOLD_HOURS) {
      resolvedKind = classifyBookingKind(start, now);
    }
  }

  if (resolvedKind === "advance") {
    const days = (start.getTime() - now.getTime()) / MS_PER_DAY;
    if (days < ADVANCE_MIN_DAYS) {
      resolvedKind = classifyBookingKind(start, now);
    }
  }

  const isLastMinute = resolvedKind === "last_minute";
  const isAdvance = resolvedKind === "advance";
  const isFlexible = resolvedKind !== "last_minute";

  return {
    ok: errors.length === 0,
    errors,
    resolvedKind,
    flags: { isLastMinute, isAdvance, isFlexible },
  };
}

export function canModifyBookingFree(params: {
  startDate: Date;
  status: string;
  freeModificationsUsed: number;
  flexibleEligible: boolean;
  now?: Date;
}): { allowed: boolean; reason?: string } {
  const now = params.now ?? new Date();
  if (!params.flexibleEligible) {
    return { allowed: false, reason: "Cette réservation n'est pas modifiable gratuitement." };
  }
  if (params.status !== "en_attente" && params.status !== "confirmee") {
    return { allowed: false, reason: "Seules les réservations actives peuvent être modifiées." };
  }
  if (params.freeModificationsUsed >= FREE_MODIFICATIONS_MAX) {
    return { allowed: false, reason: `Limite de ${FREE_MODIFICATIONS_MAX} modifications gratuites atteinte.` };
  }
  const hoursBefore = (params.startDate.getTime() - now.getTime()) / MS_PER_HOUR;
  if (hoursBefore < FREE_MODIFICATION_MIN_HOURS_BEFORE_START) {
    return {
      allowed: false,
      reason: `Modification gratuite possible jusqu'à ${FREE_MODIFICATION_MIN_HOURS_BEFORE_START} h avant le départ.`,
    };
  }
  return { allowed: true };
}

export function bookingKindLabel(kind: BookingKind): string {
  const labels: Record<BookingKind, string> = {
    standard: "Standard",
    advance: "À l'avance",
    last_minute: "Dernière minute",
    recurring: "Récurrente",
    group: "Groupe",
  };
  return labels[kind] ?? kind;
}

export type CreateBookingParams = {
  userId: string;
  vehicleId: string;
  start: Date;
  end: Date;
  pickupNotes?: string;
  rentalType?: RentalType;
  durationDays?: number;
  durationHours?: number;
  bookingKind?: BookingKind;
  groupSize?: number;
  seriesId?: string;
  autoConfirm: boolean;
  youngDriver?: boolean;
  driverAge?: number;
  travelZone?: TravelZone;
  pickupLocation?: { label: string; address: string; city: string };
  promoCode?: string;
  pointsToRedeem?: number;
  vehicleOptions?: VehicleOptionSelection[];
  additionalServices?: AdditionalServiceSelection[];
  insurance?: InsuranceSelection;
  roadsideAssistance?: RoadsideAssistanceSelection;
  bookingGroupId?: string;
  /** Ne pas réappliquer code promo / points (réservation groupée). */
  skipPromotions?: boolean;
};
