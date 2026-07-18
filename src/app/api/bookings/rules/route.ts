import { NextResponse } from "next/server";
import { getReservationRules } from "@/lib/booking/reservation-rules";
import { getBookingConfirmationMode } from "@/lib/booking/reservation-config";

export async function GET() {
  return NextResponse.json({
    ...getReservationRules(),
    confirmationMode: getBookingConfirmationMode(),
  });
}
