import { NextRequest, NextResponse } from "next/server";
import { BookingKind } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import { createBookingBatch } from "@/lib/booking/create-booking-batch";
import type { RentalType } from "@/lib/booking-options";
import { shouldAutoConfirmBooking } from "@/lib/booking/reservation-config";
import { CURRENT_RENTAL_TERMS_VERSION } from "@/lib/legal/versions";
import { parseAdditionalServicesFromBody } from "@/lib/additional-services/parse";
import { parseInsuranceFromBody } from "@/lib/insurance/parse";
import { parseRoadsideAssistanceFromBody } from "@/lib/roadside-assistance/parse";
import { parseVehicleOptionsFromBody } from "@/lib/vehicle-options/parse";
import { assessFraudRisk } from "@/lib/security/fraud";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = await request.json();
    const {
      vehicleIds,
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
      vehicleIds?: string[];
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

    if (!Array.isArray(vehicleIds) || vehicleIds.length < 2) {
      return NextResponse.json(
        { error: "Sélectionnez au moins 2 véhicules." },
        { status: 400 },
      );
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      return NextResponse.json({ error: "Dates invalides." }, { status: 400 });
    }

    const pickupLocation =
      pickupLabel || pickupAddress || pickupCity
        ? {
            label: pickupLabel ?? "",
            address: pickupAddress ?? "",
            city: pickupCity ?? "",
          }
        : undefined;

    const sec = securityContextFromRequest(request);
    const fraud = await assessFraudRisk({
      userId: user.id,
      email: user.email,
      ipAddress: sec.ipAddress,
      userAgent: sec.userAgent,
      action: "booking",
      amount: 0,
    });
    if (fraud.blocked) {
      return NextResponse.json(
        { error: "Réservation bloquée — activité suspecte détectée." },
        { status: 403 },
      );
    }

    const resolvedKind = bookingKind ?? undefined;
    const forceValidated = resolvedKind === "group" && (groupSize ?? 0) >= 8;

    const result = await createBookingBatch(user, vehicleIds, {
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
      vehicleOptions: parseVehicleOptionsFromBody(body),
      additionalServices: parseAdditionalServicesFromBody(body),
      insurance: parseInsuranceFromBody(body),
      roadsideAssistance: parseRoadsideAssistanceFromBody(body),
    });

    await writeAuditLog({
      userId: user.id,
      actorEmail: user.email,
      action: "booking_created",
      resource: "booking_group",
      resourceId: result.bookingGroupId,
      ipAddress: sec.ipAddress,
      metadata: {
        vehicleCount: result.bookings.length,
        totalPrice: result.totalPrice,
        bookingIds: result.bookings.map((b) => b.id),
      },
    });

    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Erreur lors de la réservation groupée";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
