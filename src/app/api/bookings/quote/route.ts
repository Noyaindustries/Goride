import { NextRequest, NextResponse } from "next/server";
import { VehicleStatus } from "@prisma/client";
import { hasBookingOverlap } from "@/lib/bookings";
import { getBookingConfirmationMode } from "@/lib/booking/reservation-config";
import { classifyBookingKind, validateReservationWindow } from "@/lib/booking/reservation-rules";
import { buildQuoteInput, parseQuoteQuery } from "@/lib/pricing/parse-request";
import { computeFullBookingQuote } from "@/lib/pricing/full-quote";
import { isDynamicPricingEnabled } from "@/lib/pricing/config";
import { isPromotionsEnabled } from "@/lib/promotions/config";
import { getCurrentUser } from "@/lib/auth";
import { prismaErrorResponse } from "@/lib/api-handler";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const vehicleId = searchParams.get("vehicleId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    if (!vehicleId || !startDate || !endDate) {
      return NextResponse.json(
        { error: "vehicleId, startDate et endDate sont requis." },
        { status: 400 },
      );
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    if (end <= start) {
      return NextResponse.json({ error: "Période invalide." }, { status: 400 });
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: vehicleId },
    });
    if (!vehicle) {
      return NextResponse.json({ error: "Véhicule introuvable." }, { status: 404 });
    }

    const options = parseQuoteQuery(searchParams);
    const user = await getCurrentUser();

    const fleetAvailable = vehicle.status === VehicleStatus.disponible;
    const overlap = await hasBookingOverlap(vehicleId, start, end);
    const breakdown = await computeFullBookingQuote(await buildQuoteInput(vehicle, start, end, options), {
      userId: user?.id,
      promoCode: options.promoCode,
      pointsToRedeem: options.pointsToRedeem,
    });

    const validation = validateReservationWindow({ start, end });

    return NextResponse.json({
      available: fleetAvailable && !overlap && validation.ok,
      fleetAvailable,
      hasOverlap: overlap,
      currency: vehicle.currency,
      confirmationMode: getBookingConfirmationMode(),
      bookingKind: validation.resolvedKind,
      flags: validation.flags,
      validationErrors: validation.errors,
      breakdown,
      promotions: breakdown.promotions,
      dynamicPricingEnabled: isDynamicPricingEnabled(),
      promotionsEnabled: isPromotionsEnabled(),
      refreshedAt: new Date().toISOString(),
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/bookings/quote");
  }
}
