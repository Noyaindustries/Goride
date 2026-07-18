import { NextRequest, NextResponse } from "next/server";
import { VehicleStatus } from "@prisma/client";
import { hasBookingOverlap } from "@/lib/bookings";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { getCurrentUser } from "@/lib/auth";
import { buildQuoteInput } from "@/lib/pricing/parse-request";
import { parseAdditionalServicesFromBody } from "@/lib/additional-services/parse";
import { parseInsuranceFromBody } from "@/lib/insurance/parse";
import { parseRoadsideAssistanceFromBody } from "@/lib/roadside-assistance/parse";
import { parseVehicleOptionsFromBody } from "@/lib/vehicle-options/parse";
import { computeFullBookingQuote } from "@/lib/pricing/full-quote";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { vehicleId, startDate, endDate } = body;
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (end <= start) {
    return NextResponse.json({
      available: false,
      totalHours: 0,
      hourlyRate: 0,
      estimatedPrice: 0,
      currency: DEFAULT_CURRENCY,
    });
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: vehicleId },
  });
  if (!vehicle || vehicle.status !== VehicleStatus.disponible) {
    return NextResponse.json({
      available: false,
      totalHours: 0,
      hourlyRate: 0,
      estimatedPrice: 0,
      currency: vehicle?.currency ?? DEFAULT_CURRENCY,
    });
  }

  const options = {
    rentalType: (body.rentalType as import("@/lib/booking-options").RentalType) ?? "journaliere",
    durationDays: Number(body.durationDays ?? 1),
    durationHours: Number(body.durationHours ?? 1),
    youngDriver: Boolean(body.youngDriver),
    driverAge: body.driverAge != null ? Number(body.driverAge) : undefined,
    pickupLabel: body.pickupLabel as string | undefined,
    pickupAddress: body.pickupAddress as string | undefined,
    pickupCity: body.pickupCity as string | undefined,
    travelZone: body.travelZone as import("@/lib/booking-options").TravelZone | undefined,
    promoCode: body.promoCode as string | undefined,
    pointsToRedeem: body.pointsToRedeem != null ? Number(body.pointsToRedeem) : undefined,
    vehicleOptions: parseVehicleOptionsFromBody(body),
    additionalServices: parseAdditionalServicesFromBody(body),
    insurance: parseInsuranceFromBody(body),
    roadsideAssistance: parseRoadsideAssistanceFromBody(body),
  };

  const user = await getCurrentUser();
  const overlap = await hasBookingOverlap(vehicleId, start, end);
  const breakdown = await computeFullBookingQuote(await buildQuoteInput(vehicle, start, end, options), {
    userId: user?.id,
    promoCode: options.promoCode,
    pointsToRedeem: options.pointsToRedeem,
  });

  return NextResponse.json({
    available: !overlap,
    totalHours: breakdown.billableHours,
    hourlyRate: breakdown.adjustedHourlyRate,
    estimatedPrice: breakdown.finalTotal,
    currency: vehicle.currency,
    breakdown,
    promotions: breakdown.promotions,
  });
}
