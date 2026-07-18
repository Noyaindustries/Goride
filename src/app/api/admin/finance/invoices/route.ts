import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { generateInvoiceNumber } from "@/lib/checkout/invoice";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json()) as { bookingId?: string };
    if (!body.bookingId) {
      return NextResponse.json({ error: "bookingId requis" }, { status: 400 });
    }

    const booking = await prisma.booking.findUnique({
      where: { id: body.bookingId },
      include: { user: { select: { name: true, email: true } } },
    });
    if (!booking) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    if (booking.invoiceNumber) {
      return NextResponse.json({
        ok: true,
        invoiceNumber: booking.invoiceNumber,
        reference: `#${booking.invoiceNumber}`,
      });
    }

    const invoiceNumber = generateInvoiceNumber(booking.id);
    await prisma.booking.update({
      where: { id: booking.id },
      data: { invoiceNumber },
    });

    return NextResponse.json({
      ok: true,
      invoiceNumber,
      reference: `#${invoiceNumber}`,
      customerName: booking.user.name ?? booking.user.email,
    });
  } catch {
    return NextResponse.json({ error: "Émission impossible" }, { status: 400 });
  }
}
