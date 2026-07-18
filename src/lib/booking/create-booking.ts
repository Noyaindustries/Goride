import { BookingKind, BookingStatus, VehicleStatus } from "@prisma/client";
import type { User } from "@prisma/client";
import type { RentalType } from "@/lib/booking-options";
import { hasBookingOverlap } from "@/lib/bookings";
import { computeFullBookingQuote } from "@/lib/pricing/full-quote";
import { applyPromotionsOnBookingCreate } from "@/lib/promotions/finalize";
import { prisma } from "@/lib/prisma";
import {
  getBookingConfirmationMode,
  shouldAutoConfirmBooking,
} from "@/lib/booking/reservation-config";
import { validateReservationWindow, type CreateBookingParams } from "@/lib/booking/reservation-rules";
import { syncVehicleCalendarBlocks, upsertBookingCalendarBlock } from "@/lib/calendar/blocks";
import { sendPushToUser } from "@/lib/security/web-push";
import { resolveVehicleHourlyRateForTravelZone } from "@/lib/fleet/vehicle-zone-pricing";
import { vehicleSupportsTravelZone } from "@/lib/fleet/service-zones";

export type CreatedBookingResult = {
  id: string;
  status: BookingStatus;
  totalPrice: number;
  bookingKind: BookingKind;
  confirmationType: string;
  autoConfirmed: boolean;
};

export async function createSingleBooking(
  user: User,
  params: CreateBookingParams & { skipOverlapCheck?: boolean },
): Promise<CreatedBookingResult> {
  const validation = validateReservationWindow({
    start: params.start,
    end: params.end,
    bookingKind: params.bookingKind,
    groupSize: params.groupSize,
  });

  if (!validation.ok) {
    throw new Error(validation.errors[0] ?? "Réservation invalide.");
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.vehicleId },
  });
  if (!vehicle || vehicle.status !== VehicleStatus.disponible) {
    throw new Error("Ce véhicule n'est pas disponible.");
  }

  if (
    !params.skipOverlapCheck &&
    (await hasBookingOverlap(params.vehicleId, params.start, params.end))
  ) {
    throw new Error("Ce véhicule est déjà réservé sur cette période.");
  }

  if (params.travelZone && !vehicleSupportsTravelZone(vehicle, params.travelZone)) {
    throw new Error("Ce véhicule n'est pas disponible pour la zone de déplacement choisie.");
  }

  const rentalType = params.rentalType ?? "journaliere";
  const zonePrice = params.travelZone
    ? await resolveVehicleHourlyRateForTravelZone(vehicle, params.travelZone)
    : { hourlyRate: vehicle.pricePerDay, label: "Tarif catalogue" };

  const fullQuote = await computeFullBookingQuote(
    {
      vehicleId: vehicle.id,
      category: vehicle.category,
      basePricePerDay: zonePrice.hourlyRate,
      currency: vehicle.currency,
      agencyCity: vehicle.city,
      rentalType,
      durationDays: params.durationDays ?? 1,
      durationHours: params.durationHours ?? 1,
      start: params.start,
      end: params.end,
      travelZone: params.travelZone,
      pickupLocation: params.pickupLocation ?? null,
      youngDriver: params.youngDriver,
      driverAge: params.driverAge,
      vehicleOptions: params.vehicleOptions,
      additionalServices: params.additionalServices,
      insurance: params.insurance,
      roadsideAssistance: params.roadsideAssistance,
    },
    {
      userId: user.id,
      promoCode: params.promoCode,
      pointsToRedeem: params.pointsToRedeem,
    },
  );
  const total = fullQuote.finalTotal;
  const pricing = fullQuote;

  const confirmationType = getBookingConfirmationMode();
  const autoConfirm = params.autoConfirm ?? shouldAutoConfirmBooking(user);
  const initialStatus = autoConfirm ? BookingStatus.confirmee : BookingStatus.en_attente;
  const bookingKind = params.bookingKind ?? validation.resolvedKind;

  const booking = await prisma.$transaction(async (tx) => {
    const created = await tx.booking.create({
      data: {
        userId: user.id,
        vehicleId: params.vehicleId,
        pickupCity: vehicle.city,
        seriesId: params.seriesId,
        startDate: params.start,
        endDate: params.end,
        totalPrice: total,
        currency: vehicle.currency,
        pickupNotes: params.pickupNotes,
        rentalType,
        bookingKind,
        confirmationType,
        adminValidatedAt: autoConfirm ? new Date() : undefined,
        groupSize: params.groupSize,
        flexibleEligible: validation.flags.isFlexible,
        status: initialStatus,
        pricingSnapshot: pricing,
        promoCode: fullQuote.promotions.promoCodeApplied ?? undefined,
        discountAmount: fullQuote.promotions.totalDiscount,
        loyaltyPointsUsed: fullQuote.promotions.pointsRedeemed,
        cashbackAmount: fullQuote.promotions.cashbackEstimated,
        promotionSnapshot: fullQuote.promotions,
        selectedVehicleOptions:
          params.vehicleOptions && params.vehicleOptions.length > 0
            ? params.vehicleOptions
            : undefined,
        selectedInsurance: params.insurance ?? undefined,
        selectedAdditionalServices:
          params.additionalServices && params.additionalServices.length > 0
            ? params.additionalServices
            : undefined,
        selectedRoadsideAssistance: params.roadsideAssistance ?? undefined,
        bookingGroupId: params.bookingGroupId,
      },
    });
    if (!params.seriesId) {
      await tx.vehicle.update({
        where: { id: params.vehicleId },
        data: { status: VehicleStatus.reserve },
      });
    }
    return created;
  });

  if (!params.skipPromotions) {
    await applyPromotionsOnBookingCreate({
      userId: user.id,
      bookingId: booking.id,
      promotionSnapshot: fullQuote.promotions,
    });
  }

  await upsertBookingCalendarBlock({
    vehicleId: params.vehicleId,
    bookingId: booking.id,
    startAt: params.start,
    endAt: params.end,
  });
  await syncVehicleCalendarBlocks(params.vehicleId);

  if (autoConfirm) {
    void sendPushToUser(user.id, {
      title: "Réservation confirmée",
      body: "Votre réservation est confirmée. Réglez l'acompte pour finaliser.",
      url: "/compte/reservations",
      tag: `booking-${booking.id}`,
    }).catch(() => undefined);
  }

  return {
    id: booking.id,
    status: booking.status,
    totalPrice: booking.totalPrice,
    bookingKind: booking.bookingKind,
    confirmationType,
    autoConfirmed: autoConfirm,
  };
}
