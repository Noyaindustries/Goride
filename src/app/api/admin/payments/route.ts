import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { findPaymentsWithSafeBooking } from "@/lib/admin/safe-booking-queries";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const payments = await findPaymentsWithSafeBooking({
      orderBy: { createdAt: "desc" },
    });

    return withAppCors(
      request,
      NextResponse.json(
        payments.map((p) => ({
          id: p.id,
          amount: p.amount,
          currency: p.currency,
          status: p.status,
          method: p.method,
          customerName: p.booking.user.name,
          vehicleLabel: `${p.booking.vehicle.brand} ${p.booking.vehicle.model}`,
          paidAt: p.paidAt?.toISOString() ?? null,
          createdAt: p.createdAt.toISOString(),
        })),
      ),
    );
  } catch {
    return withAppCors(request, NextResponse.json({ error: "Accès refusé" }, { status: 403 }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
