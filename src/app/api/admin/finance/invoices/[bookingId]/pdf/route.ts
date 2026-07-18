import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { buildBookingInvoicePdf } from "@/lib/admin/invoice-pdf";
import { generateInvoiceNumber } from "@/lib/checkout/invoice";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ bookingId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    await requireAdmin();
    const { bookingId } = await context.params;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        user: { select: { name: true, email: true } },
        vehicle: {
          select: { brand: true, model: true, licensePlate: true, city: true, address: true },
        },
      },
    });

    if (!booking) {
      return NextResponse.json({ error: "Réservation introuvable" }, { status: 404 });
    }

    if (!booking.invoiceNumber) {
      const invoiceNumber = generateInvoiceNumber(booking.id);
      await prisma.booking.update({
        where: { id: booking.id },
        data: { invoiceNumber },
      });
      booking.invoiceNumber = invoiceNumber;
    }

    const pdf = await buildBookingInvoicePdf(booking);
    const filename = `facture-${booking.invoiceNumber}.pdf`;

    return new NextResponse(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Export PDF impossible" }, { status: 400 });
  }
}
