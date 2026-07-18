import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { bookingRequiresAdminApproval } from "@/lib/booking/admin-validation";
import { summarizeBookingPromotions } from "@/lib/promotions/booking-summary";
import { findBookingsWithSafeRelations } from "@/lib/admin/safe-booking-queries";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const bookings = await findBookingsWithSafeRelations({
      orderBy: { createdAt: "desc" },
    });

    return withAppCors(
      request,
      NextResponse.json(
        bookings.map((b) => {
          const promo = summarizeBookingPromotions(b);
          return {
            id: b.id,
            customerName: b.user.name ?? b.user.email,
            customerEmail: b.user.email,
            vehicleLabel: `${b.vehicle.brand} ${b.vehicle.model}`,
            vehicleCategory: b.vehicle.category,
            agencyCity: b.pickupCity ?? b.vehicle.city,
            status: b.status,
            confirmationType: b.confirmationType,
            adminValidatedAt: b.adminValidatedAt?.toISOString() ?? null,
            needsAdminValidation: bookingRequiresAdminApproval(b),
            totalPrice: b.totalPrice,
            currency: b.currency,
            startDate: b.startDate.toISOString(),
            endDate: b.endDate.toISOString(),
            createdAt: b.createdAt.toISOString(),
            discountAmount: promo.discountAmount,
            promoCode: promo.promoCode,
            promotionLabels: promo.labels,
          };
        }),
      ),
    );
  } catch {
    return withAppCors(request, NextResponse.json(null, { status: 403 }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
