import { NextResponse } from "next/server";
import { requireCurrentUser, toPublicUser } from "@/lib/auth";
import { buildUserDashboardData } from "@/lib/compte/user-dashboard";
import {
  bookingRequiresAdminApproval,
  canInitiateBookingPayment,
} from "@/lib/booking/admin-validation";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireCurrentUser();
    const bookings = await prisma.booking.findMany({
      where: { userId: user.id },
      include: { vehicle: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const [alertsCount] = await Promise.all([
      prisma.availabilityAlert.count({
        where: { userId: user.id, status: "active" },
      }),
    ]);

    const mapped = bookings.map((b) => ({
      id: b.id,
      status: b.status,
      startDate: b.startDate.toISOString(),
      endDate: b.endDate.toISOString(),
      vehicleBrand: b.vehicle.brand,
      vehicleModel: b.vehicle.model,
      agencyCity: b.pickupCity ?? b.vehicle.city,
      totalPrice: b.totalPrice,
      currency: b.currency,
      awaitingAdminValidation: bookingRequiresAdminApproval(b),
      canPayDeposit: canInitiateBookingPayment(b),
    }));

    const data = buildUserDashboardData(mapped, {
      identityStatus: user.identityStatus,
      twoFactorEnabled: user.twoFactorEnabled,
      loyaltyPoints: user.loyaltyPoints,
      referralCode: user.referralCode,
      profileType: user.profileType,
      phoneVerified: user.phoneVerified,
      alertsCount,
      activeProfileId: user.activeProfileId,
    });

    return NextResponse.json({
      user: toPublicUser(user),
      dashboard: data,
    });
  } catch {
    return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  }
}
