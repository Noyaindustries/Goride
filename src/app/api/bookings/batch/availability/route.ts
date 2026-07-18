import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import type { RentalType } from "@/lib/booking-options";
import { checkBatchAvailability } from "@/lib/booking/batch-availability";
import { parseAdditionalServicesFromBody } from "@/lib/additional-services/parse";
import { parseInsuranceFromBody } from "@/lib/insurance/parse";
import { parseRoadsideAssistanceFromBody } from "@/lib/roadside-assistance/parse";
import { parseVehicleOptionsFromBody } from "@/lib/vehicle-options/parse";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const {
    vehicleIds,
    startDate,
    endDate,
    rentalType,
    durationDays,
    durationHours,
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
    startDate?: string;
    endDate?: string;
    rentalType?: RentalType;
    durationDays?: number;
    durationHours?: number;
    youngDriver?: boolean;
    driverAge?: number;
    travelZone?: import("@/lib/booking-options").TravelZone;
    pickupLabel?: string;
    pickupAddress?: string;
    pickupCity?: string;
    promoCode?: string;
    pointsToRedeem?: number;
  };

  if (!Array.isArray(vehicleIds) || vehicleIds.length < 2) {
    return NextResponse.json(
      { error: "Au moins 2 véhicules requis." },
      { status: 400 },
    );
  }

  const start = new Date(startDate ?? "");
  const end = new Date(endDate ?? "");
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return NextResponse.json({ error: "Dates invalides." }, { status: 400 });
  }

  const user = await getCurrentUser();
  const pickupLocation =
    pickupLabel || pickupAddress || pickupCity
      ? {
          label: pickupLabel ?? "",
          address: pickupAddress ?? "",
          city: pickupCity ?? "",
        }
      : null;

  const result = await checkBatchAvailability({
    vehicleIds,
    start,
    end,
    rentalType: rentalType ?? "journaliere",
    durationDays: durationDays ?? 1,
    durationHours: durationHours ?? 1,
    youngDriver,
    driverAge,
    travelZone,
    pickupLocation,
    userId: user?.id,
    promoCode,
    pointsToRedeem,
    vehicleOptions: parseVehicleOptionsFromBody(body),
    additionalServices: parseAdditionalServicesFromBody(body),
    insurance: parseInsuranceFromBody(body),
    roadsideAssistance: parseRoadsideAssistanceFromBody(body),
  });

  return NextResponse.json(result);
}
