import { NextResponse } from "next/server";
import { BookingStatus, VehicleStatus } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import {
  removeBookingCalendarBlock,
  syncVehicleCalendarBlocks,
} from "@/lib/calendar/blocks";
import { isCheckinEnabled } from "@/lib/checkin/config";
import { isCheckoutEnabled } from "@/lib/checkout/config";
import { initFuelAtPickup } from "@/lib/rental/session";
import { prisma } from "@/lib/prisma";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string; action: string }> }
) {
  try {
    const user = await requireCurrentUser();
    const { id, action } = await params;
    const booking = await prisma.booking.findUnique({
      where: { id },
      include: { vehicle: true },
    });

    if (!booking || booking.userId !== user.id) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    if (action === "start") {
      if (isCheckinEnabled()) {
        return NextResponse.json(
          {
            error: "Utilisez le check-in digital pour la prise en main.",
            checkinUrl: `/reservations/${id}/prise-en-main`,
          },
          { status: 400 },
        );
      }
      if (booking.status !== BookingStatus.confirmee) {
        return NextResponse.json(
          { error: "La réservation doit être confirmée" },
          { status: 400 }
        );
      }
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({
          where: { id },
          data: { status: BookingStatus.en_cours },
        });
        await tx.vehicle.update({
          where: { id: booking.vehicleId },
          data: { status: VehicleStatus.en_location },
        });
      });
      await syncVehicleCalendarBlocks(booking.vehicleId);
      await initFuelAtPickup(id, booking.vehicle);
    } else if (action === "complete") {
      if (isCheckoutEnabled()) {
        return NextResponse.json(
          {
            error: "Utilisez le check-out digital pour le retour du véhicule.",
            checkoutUrl: `/reservations/${id}/retour`,
          },
          { status: 400 },
        );
      }
      if (booking.status !== BookingStatus.en_cours) {
        return NextResponse.json(
          { error: "Aucune location en cours" },
          { status: 400 }
        );
      }
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({
          where: { id },
          data: { status: BookingStatus.terminee },
        });
        await tx.vehicle.update({
          where: { id: booking.vehicleId },
          data: { status: VehicleStatus.disponible },
        });
      });
      await removeBookingCalendarBlock(id);
      await syncVehicleCalendarBlocks(booking.vehicleId);
    } else if (action === "cancel") {
      if (
        booking.status === BookingStatus.en_cours ||
        booking.status === BookingStatus.terminee
      ) {
        return NextResponse.json(
          { error: "Impossible d'annuler cette réservation" },
          { status: 400 }
        );
      }
      await prisma.$transaction(async (tx) => {
        await tx.booking.update({
          where: { id },
          data: { status: BookingStatus.annulee },
        });
        await tx.vehicle.update({
          where: { id: booking.vehicleId },
          data: { status: VehicleStatus.disponible },
        });
      });
      await removeBookingCalendarBlock(id);
      await syncVehicleCalendarBlocks(booking.vehicleId);
    } else {
      return NextResponse.json({ error: "Action inconnue" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}
