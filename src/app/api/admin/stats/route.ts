import { NextRequest, NextResponse } from "next/server";
import {
  BookingStatus,
  PaymentStatus,
  VehicleStatus,
} from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { bookingRequiresAdminApproval } from "@/lib/booking/admin-validation";
import { DEFAULT_CURRENCY } from "@/lib/currency";
import { periodStart, type AdminPeriod } from "@/lib/admin-period";
import { appCorsPreflight, withAppCors } from "@/lib/http/app-cors";
import { prisma } from "@/lib/prisma";

function parsePeriod(value: string | null): AdminPeriod {
  if (value === "today" || value === "month") return value;
  return "week";
}

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const period = parsePeriod(request.nextUrl.searchParams.get("period"));
    const since = periodStart(period);

    const [vehicles, bookings, payments, periodPayments, users] = await Promise.all([
      prisma.vehicle.findMany(),
      prisma.booking.findMany(),
      prisma.payment.findMany({ where: { status: PaymentStatus.paye } }),
      prisma.payment.findMany({
        where: {
          status: PaymentStatus.paye,
          OR: [{ paidAt: { gte: since } }, { paidAt: null, createdAt: { gte: since } }],
        },
      }),
      prisma.user.count(),
    ]);

    const occupiedStatuses: VehicleStatus[] = [
      VehicleStatus.reserve,
      VehicleStatus.en_location,
    ];
    const occupiedCount = vehicles.filter((v) => occupiedStatuses.includes(v.status)).length;
    const occupancyRate =
      vehicles.length > 0 ? Math.round((occupiedCount / vehicles.length) * 1000) / 10 : 0;

    const periodBookings = bookings.filter((b) => b.createdAt >= since).length;

    return withAppCors(
      request,
      NextResponse.json({
        totalVehicles: vehicles.length,
        availableVehicles: vehicles.filter((v) => v.status === VehicleStatus.disponible).length,
        activeRentals: bookings.filter((b) => b.status === BookingStatus.en_cours).length,
        pendingBookings: bookings.filter((b) => bookingRequiresAdminApproval(b)).length,
        totalRevenue: payments.reduce((sum, p) => sum + p.amount, 0),
        periodRevenue: periodPayments.reduce((sum, p) => sum + p.amount, 0),
        periodBookings,
        totalUsers: users,
        maintenanceVehicles: vehicles.filter((v) => v.status === VehicleStatus.maintenance).length,
        occupancyRate,
        currency: DEFAULT_CURRENCY,
        period,
      }),
    );
  } catch {
    return withAppCors(request, NextResponse.json(null, { status: 403 }));
  }
}

export function OPTIONS(request: NextRequest) {
  return appCorsPreflight(request);
}
