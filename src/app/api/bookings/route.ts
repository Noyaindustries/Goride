import { NextRequest, NextResponse } from "next/server";
import { BookingStatus, PaymentMethod, type BookingKind } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import type { RentalType } from "@/lib/booking-options";
import { parseAdditionalServicesFromBody } from "@/lib/additional-services/parse";
import { parseInsuranceFromBody } from "@/lib/insurance/parse";
import { parseRoadsideAssistanceFromBody } from "@/lib/roadside-assistance/parse";
import { parseVehicleOptionsFromBody } from "@/lib/vehicle-options/parse";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/security/audit";
import { assessFraudRisk } from "@/lib/security/fraud";
import { securityContextFromRequest } from "@/lib/security/request-context";
import {
  bookingRequiresAdminApproval,
  canInitiateBookingPayment,
} from "@/lib/booking/admin-validation";
import { shouldAutoConfirmBooking } from "@/lib/booking/reservation-config";
import { createSingleBooking } from "@/lib/booking/create-booking";
import { computeFullBookingQuote } from "@/lib/pricing/full-quote";
import { bookingKindLabel } from "@/lib/booking/reservation-rules";
import { summarizeBookingPromotions } from "@/lib/promotions/booking-summary";
import { completeBookingPaymentFromStripeWebhook } from "@/lib/booking/stripe-payment-complete";
import { isObjectId } from "@/lib/security/object-id";
import { isAuthorizedPaymentWebhook, paymentWebhookSecret } from "@/lib/security/webhook-auth";
import { CURRENT_RENTAL_TERMS_VERSION } from "@/lib/legal/versions";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const bookings = await prisma.booking.findMany({
      where: { userId: user.id },
      include: { vehicle: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      bookings.map((b) => {
        const promo = summarizeBookingPromotions(b);
        return {
          id: b.id,
          vehicleId: b.vehicleId,
          bookingGroupId: b.bookingGroupId,
          vehicleBrand: b.vehicle.brand,
          vehicleModel: b.vehicle.model,
          agencyCity: b.pickupCity ?? b.vehicle.city,
          startDate: b.startDate.toISOString(),
          endDate: b.endDate.toISOString(),
          status: b.status,
          confirmationType: b.confirmationType,
          adminValidatedAt: b.adminValidatedAt?.toISOString() ?? null,
          awaitingAdminValidation: bookingRequiresAdminApproval(b),
          canPayDeposit: canInitiateBookingPayment(b),
          bookingKind: b.bookingKind,
          bookingKindLabel: bookingKindLabel(b.bookingKind),
          groupSize: b.groupSize,
          seriesId: b.seriesId,
          freeModificationsUsed: b.freeModificationsUsed,
          flexibleEligible: b.flexibleEligible,
          totalPrice: b.totalPrice,
          currency: b.currency,
          discountAmount: promo.discountAmount,
          promoCode: promo.promoCode,
          promotionLabels: promo.labels,
          loyaltyPointsEarned: promo.loyaltyPointsEarned,
        };
      }),
    );
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = await request.json();
    const {
      vehicleId,
      startDate,
      endDate,
      pickupNotes,
      rentalType,
      durationDays,
      durationHours,
      bookingKind,
      groupSize,
      youngDriver,
      driverAge,
      travelZone,
      pickupLabel,
      pickupAddress,
      pickupCity,
      promoCode,
      pointsToRedeem,
    } = body as {
      vehicleId: string;
      startDate: string;
      endDate: string;
      pickupNotes?: string;
      rentalType?: RentalType;
      durationDays?: number;
      durationHours?: number;
      bookingKind?: BookingKind;
      groupSize?: number;
      youngDriver?: boolean;
      driverAge?: number;
      travelZone?: import("@/lib/booking-options").TravelZone;
      pickupLabel?: string;
      pickupAddress?: string;
      pickupCity?: string;
      promoCode?: string;
      pointsToRedeem?: number;
      vehicleOptions?: unknown;
      acceptedTermsVersion?: string;
    };

    if (body.acceptedTermsVersion !== CURRENT_RENTAL_TERMS_VERSION) {
      return NextResponse.json(
        {
          error:
            "Vous devez accepter les Conditions Générales de Location en vigueur avant de réserver.",
        },
        { status: 400 },
      );
    }

    const vehicleOptions = parseVehicleOptionsFromBody(body);
    const additionalServices = parseAdditionalServicesFromBody(body);
    const insurance = parseInsuranceFromBody(body);
    const roadsideAssistance = parseRoadsideAssistanceFromBody(body);

    const start = new Date(startDate);
    const end = new Date(endDate);

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable." }, { status: 404 });
    }

    const pickupLocation =
      pickupLabel || pickupAddress || pickupCity
        ? {
            label: pickupLabel ?? "",
            address: pickupAddress ?? "",
            city: pickupCity ?? "",
          }
        : undefined;

    const quotePreview = await computeFullBookingQuote(
      {
        vehicleId: vehicle.id,
        category: vehicle.category,
        basePricePerDay: vehicle.pricePerDay,
        currency: vehicle.currency,
        agencyCity: pickupCity ?? vehicle.city,
        rentalType: rentalType ?? "journaliere",
        durationDays: durationDays ?? 1,
        durationHours: durationHours ?? 1,
        start,
        end,
        travelZone,
        pickupLocation: pickupLocation ?? null,
        youngDriver,
        driverAge,
        vehicleOptions,
        additionalServices,
        insurance,
        roadsideAssistance,
      },
      { userId: user.id, promoCode, pointsToRedeem },
    );
    const total = quotePreview.finalTotal;

    const sec = securityContextFromRequest(request);
    const fraud = await assessFraudRisk({
      userId: user.id,
      email: user.email,
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      action: "booking",
      amount: total,
    });
    if (fraud.blocked) {
      return NextResponse.json(
        { error: "Réservation bloquée — activité suspecte détectée." },
        { status: 403 },
      );
    }

    const resolvedKind = bookingKind ?? undefined;
    const forceValidated = resolvedKind === "group" && (groupSize ?? 0) >= 8;

    const result = await createSingleBooking(user, {
      userId: user.id,
      vehicleId,
      start,
      end,
      pickupNotes,
      rentalType,
      durationDays,
      durationHours,
      bookingKind: resolvedKind,
      groupSize,
      autoConfirm: forceValidated ? false : shouldAutoConfirmBooking(user),
      youngDriver,
      driverAge,
      travelZone,
      pickupLocation,
      promoCode,
      pointsToRedeem,
      vehicleOptions,
      additionalServices,
      insurance,
      roadsideAssistance,
    });

    await writeAuditLog({
      userId: user.id,
      actorEmail: user.email,
      action: "booking_created",
      resource: "booking",
      resourceId: result.id,
      ipAddress: sec.ipAddress,
      metadata: {
        totalPrice: result.totalPrice,
        fraudScore: fraud.riskScore,
        bookingKind: result.bookingKind,
        groupSize,
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors de la réservation";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  if (!paymentWebhookSecret()) {
    return NextResponse.json(
      { error: "Webhook paiement non configuré." },
      { status: 503 },
    );
  }

  if (!isAuthorizedPaymentWebhook(request)) {
    const sec = securityContextFromRequest(request);
    await writeAuditLog({
      action: "admin_action",
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      success: false,
      metadata: { kind: "payment_webhook_rejected" },
    });
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  const body = (await request.json()) as {
    bookingId?: string;
    stripeSessionId?: string;
    paymentMethodId?: string | null;
    depositAmount?: number | string | null;
  };

  if (!isObjectId(body.bookingId) || !body.stripeSessionId?.trim()) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  if (body.stripeSessionId.length > 256) {
    return NextResponse.json({ error: "Paramètres invalides" }, { status: 400 });
  }

  const result = await completeBookingPaymentFromStripeWebhook({
    bookingId: body.bookingId,
    stripeSessionId: body.stripeSessionId.trim(),
    paymentMethodId: body.paymentMethodId,
  });

  if (!result.ok) {
    return NextResponse.json({ error: "Paiement non validé par Stripe." }, { status: 400 });
  }

  return NextResponse.json({ ok: true, updated: result.updated });
}
