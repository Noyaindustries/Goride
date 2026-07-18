import { NextRequest, NextResponse } from "next/server";
import { PaymentStatus } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import { completeBookingGroupPaymentFromWaveWebhook } from "@/lib/booking/wave-group-payment-complete";
import { completeBookingPaymentFromWaveWebhook } from "@/lib/booking/wave-payment-complete";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      bookingId?: string;
      bookingGroupId?: string;
      sessionId?: string;
    };

    if (body.bookingGroupId) {
      const bookings = await prisma.booking.findMany({
        where: { bookingGroupId: body.bookingGroupId, userId: user.id },
        select: { id: true },
      });
      if (bookings.length < 2) {
        return NextResponse.json({ error: "Groupe introuvable." }, { status: 404 });
      }

      const pending = await prisma.payment.findFirst({
        where: {
          bookingId: { in: bookings.map((b) => b.id) },
          status: PaymentStatus.en_attente,
          methodDetail: "wave_ci",
        },
        select: { stripeSessionId: true },
      });

      const waveSessionId = body.sessionId ?? pending?.stripeSessionId;
      if (!waveSessionId) {
        return NextResponse.json({ error: "Session Wave introuvable." }, { status: 400 });
      }

      const result = await completeBookingGroupPaymentFromWaveWebhook({
        bookingGroupId: body.bookingGroupId,
        waveSessionId,
      });

      if (!result.ok) {
        return NextResponse.json({ error: result.reason, updated: 0 }, { status: 400 });
      }

      return NextResponse.json({ ok: true, updated: result.updated });
    }

    if (!body.bookingId) {
      return NextResponse.json({ error: "bookingId ou bookingGroupId requis." }, { status: 400 });
    }

    const booking = await prisma.booking.findFirst({
      where: { id: body.bookingId, userId: user.id },
      select: { id: true },
    });
    if (!booking) {
      return NextResponse.json({ error: "Réservation introuvable." }, { status: 404 });
    }

    const pending = await prisma.payment.findFirst({
      where: {
        bookingId: body.bookingId,
        status: PaymentStatus.en_attente,
        methodDetail: "wave_ci",
      },
      select: { stripeSessionId: true },
    });

    const waveSessionId = body.sessionId ?? pending?.stripeSessionId;
    if (!waveSessionId) {
      return NextResponse.json({ error: "Session Wave introuvable." }, { status: 400 });
    }

    const result = await completeBookingPaymentFromWaveWebhook({
      bookingId: body.bookingId,
      waveSessionId,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.reason, updated: false }, { status: 400 });
    }

    return NextResponse.json({ ok: true, updated: result.updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Vérification impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
