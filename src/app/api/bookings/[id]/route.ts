import { NextRequest, NextResponse } from "next/server";
import { requireCurrentUser } from "@/lib/auth";
import { modifyBookingDates } from "@/lib/booking/modify-booking";
import { canModifyBookingFree } from "@/lib/booking/reservation-rules";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const booking = await prisma.booking.findFirst({
      where: { id, userId: user.id },
      include: { vehicle: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
    }

    const modification = canModifyBookingFree({
      startDate: booking.startDate,
      status: booking.status,
      freeModificationsUsed: booking.freeModificationsUsed,
      flexibleEligible: booking.flexibleEligible,
    });

    return NextResponse.json({
      id: booking.id,
      vehicleId: booking.vehicleId,
      startDate: booking.startDate.toISOString(),
      endDate: booking.endDate.toISOString(),
      status: booking.status,
      bookingKind: booking.bookingKind,
      groupSize: booking.groupSize,
      freeModificationsUsed: booking.freeModificationsUsed,
      flexibleEligible: booking.flexibleEligible,
      canModifyFree: modification.allowed,
      modifyReason: modification.reason,
      totalPrice: booking.totalPrice,
      currency: booking.currency,
    });
  } catch {
    return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireCurrentUser();
    const { id } = await params;
    const body = (await request.json()) as { startDate?: string; endDate?: string };

    if (!body.startDate || !body.endDate) {
      return NextResponse.json(
        { error: "startDate et endDate sont requis." },
        { status: 400 },
      );
    }

    const updated = await modifyBookingDates(user, id, body.startDate, body.endDate);
    return NextResponse.json(updated);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Modification impossible.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
