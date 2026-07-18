import { NextRequest, NextResponse } from "next/server";
import { BookingStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import {
  approveBookingByAdmin,
  bookingRequiresAdminApproval,
  rejectBookingByAdmin,
} from "@/lib/booking/admin-validation";
import { deleteAdminBooking } from "@/lib/admin/delete-booking";
import { prisma } from "@/lib/prisma";

const ALLOWED: BookingStatus[] = [
  BookingStatus.en_attente,
  BookingStatus.confirmee,
  BookingStatus.en_cours,
  BookingStatus.terminee,
  BookingStatus.annulee,
];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const body = (await request.json()) as {
      status?: BookingStatus;
      action?: "approve" | "reject";
      reason?: string;
    };

    if (body.action === "approve") {
      const booking = await approveBookingByAdmin(id);
      return NextResponse.json({
        id: booking.id,
        status: booking.status,
        adminValidatedAt: booking.adminValidatedAt?.toISOString() ?? null,
        needsAdminValidation: bookingRequiresAdminApproval(booking),
      });
    }

    if (body.action === "reject") {
      await rejectBookingByAdmin(id, body.reason);
      return NextResponse.json({ id, status: BookingStatus.annulee });
    }

    const { status } = body;
    if (!status || !ALLOWED.includes(status)) {
      return NextResponse.json({ error: "Statut invalide" }, { status: 400 });
    }

    const existing = await prisma.booking.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    if (bookingRequiresAdminApproval(existing) && status === BookingStatus.confirmee) {
      const booking = await approveBookingByAdmin(id);
      return NextResponse.json({
        id: booking.id,
        status: booking.status,
        adminValidatedAt: booking.adminValidatedAt?.toISOString() ?? null,
        needsAdminValidation: false,
      });
    }

    const booking = await prisma.booking.update({
      where: { id },
      data: { status },
    });

    return NextResponse.json({ id: booking.id, status: booking.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Mise à jour impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdmin();
    const { id } = await params;
    const result = await deleteAdminBooking(id);
    if (!("ok" in result)) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Suppression impossible";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
