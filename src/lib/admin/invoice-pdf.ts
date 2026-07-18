import type { Booking, User, Vehicle } from "@prisma/client";
import { formatDate, formatPrice } from "@/lib/format";
import { generateInvoiceNumber } from "@/lib/checkout/invoice";

type BookingForInvoice = Booking & {
  user: Pick<User, "name" | "email">;
  vehicle: Pick<Vehicle, "brand" | "model" | "licensePlate" | "city" | "address">;
};

function collectPdfBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.end();
  });
}

export async function buildBookingInvoicePdf(booking: BookingForInvoice): Promise<Buffer> {
  const { default: PDFDocument } = await import("pdfkit");
  const invoiceNumber = booking.invoiceNumber ?? generateInvoiceNumber(booking.id);
  const issuedAt = new Date();
  const customerName = booking.user.name ?? booking.user.email;
  const vehicleLabel = `${booking.vehicle.brand} ${booking.vehicle.model}`;
  const paid = booking.status === "terminee";

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  doc.fontSize(20).fillColor("#059669").text("GoRide — Facture", { align: "left" });
  doc.moveDown(0.5);
  doc.fontSize(11).fillColor("#18181b");
  doc.text(`N° ${invoiceNumber}`);
  doc.text(`Émise le ${formatDate(issuedAt.toISOString())}`);
  doc.moveDown();

  doc.fontSize(12).text("Client", { underline: true });
  doc.fontSize(10).text(customerName);
  doc.text(booking.user.email);
  doc.moveDown();

  doc.fontSize(12).text("Location", { underline: true });
  doc.fontSize(10).text(`Véhicule : ${vehicleLabel} (${booking.vehicle.licensePlate})`);
  const pickupCity = booking.pickupCity ?? booking.vehicle.city;
  doc.text(`Point de retrait : GoRide — ${pickupCity}${booking.vehicle.address ? ` · ${booking.vehicle.address}` : ""}`);
  doc.text(`Période : ${formatDate(booking.startDate.toISOString())} → ${formatDate(booking.endDate.toISOString())}`);
  doc.moveDown();

  doc.fontSize(12).text("Montants", { underline: true });
  doc.fontSize(10);
  doc.text(`Montant total : ${formatPrice(booking.totalPrice, booking.currency)}`);
  if (booking.discountAmount > 0) {
    doc.text(`Remise : −${formatPrice(booking.discountAmount, booking.currency)}`);
  }
  if (booking.promoCode) {
    doc.text(`Code promo : ${booking.promoCode}`);
  }
  doc.moveDown();

  doc
    .fontSize(10)
    .fillColor(paid ? "#065f46" : "#92400e")
    .text(paid ? "Statut : Payée / terminée" : `Statut réservation : ${booking.status.replace("_", " ")}`);

  doc.moveDown(2);
  doc.fontSize(8).fillColor("#71717a").text("Document généré par GoRide Admin.", { align: "center" });

  return collectPdfBuffer(doc);
}
