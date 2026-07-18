import { NextRequest, NextResponse } from "next/server";
import type { RecurrenceFrequency } from "@prisma/client";
import { requireCurrentUser } from "@/lib/auth";
import { createRecurringBookings } from "@/lib/booking/create-recurring";
import type { RentalType } from "@/lib/booking-options";
import { prismaErrorResponse } from "@/lib/api-handler";
import { securityContextFromRequest } from "@/lib/security/request-context";
import { writeAuditLog } from "@/lib/security/audit";

export async function POST(request: NextRequest) {
  try {
    const user = await requireCurrentUser();
    const body = (await request.json()) as {
      vehicleId?: string;
      startDate?: string;
      endDate?: string;
      frequency?: RecurrenceFrequency;
      occurrenceCount?: number;
      pickupNotes?: string;
      rentalType?: RentalType;
      durationDays?: number;
      durationHours?: number;
    };

    if (!body.vehicleId || !body.startDate || !body.endDate || !body.frequency) {
      return NextResponse.json({ error: "Paramètres incomplets." }, { status: 400 });
    }

    const result = await createRecurringBookings(user, {
      vehicleId: body.vehicleId,
      startDate: body.startDate,
      endDate: body.endDate,
      frequency: body.frequency,
      occurrenceCount: body.occurrenceCount ?? 2,
      pickupNotes: body.pickupNotes,
      rentalType: body.rentalType,
      durationDays: body.durationDays,
      durationHours: body.durationHours,
    });

    const sec = securityContextFromRequest(request);
    await writeAuditLog({
      userId: user.id,
      actorEmail: user.email,
      action: "booking_created",
      resource: "booking_series",
      resourceId: result.seriesId,
      ipAddress: sec.ipAddress,
      metadata: { count: result.count, frequency: body.frequency },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message !== "Authentification requise") {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return prismaErrorResponse(error, "api/bookings/recurring");
  }
}
