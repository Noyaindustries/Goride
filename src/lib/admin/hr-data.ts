import type { ChauffeurOnlineStatus, ChauffeurMissionStatus, BookingStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { bookingHasChauffeurService } from "@/lib/chauffeur/booking-has-chauffeur";
import type { ChauffeurRequestDetails } from "@/lib/additional-services/types";
import {
  attachUsersToBookings,
  findBookingsWithSafeRelations,
  type BookingWithSafeRelations,
} from "@/lib/admin/safe-booking-queries";

type BookingWithChauffeurMission = BookingWithSafeRelations & {
  chauffeurMission: { id: string } | null;
};

export type AdminHrChauffeurRow = {
  id: string;
  name: string;
  email: string;
  onlineStatus: ChauffeurOnlineStatus;
  rating: number;
  totalMissions: number;
  languages: string[];
  serviceZones: string[];
  activeMissions: number;
  photoUrl: string | null;
  attachmentCount: number;
};

export type AdminHrPendingBooking = {
  id: string;
  clientName: string;
  clientEmail: string;
  vehicleLabel: string;
  agencyName: string;
  status: BookingStatus;
  startDate: string;
  endDate: string;
  totalPrice: number;
  currency: string;
  chauffeurRequest: ChauffeurRequestDetails | null;
};

export type AdminHrMissionRow = {
  id: string;
  bookingId: string;
  chauffeurId: string;
  chauffeurName: string;
  clientName: string;
  vehicleLabel: string;
  status: ChauffeurMissionStatus;
  scheduledStart: string;
  scheduledEnd: string;
  pickupLabel: string | null;
  destinationLabel: string | null;
};

export type AdminHrPayload = {
  chauffeurs: AdminHrChauffeurRow[];
  pendingAssignments: AdminHrPendingBooking[];
  missions: AdminHrMissionRow[];
  counts: {
    chauffeursTotal: number;
    chauffeursOnline: number;
    pendingAssignments: number;
    activeMissions: number;
  };
};

function extractChauffeurRequest(services: unknown): ChauffeurRequestDetails | null {
  if (!Array.isArray(services)) return null;
  for (const item of services) {
    if (
      typeof item === "object" &&
      item !== null &&
      "id" in item &&
      (item as { id: string }).id === "professional_chauffeur"
    ) {
      const req = (item as { chauffeurRequest?: ChauffeurRequestDetails }).chauffeurRequest;
      return req ?? { missionType: "transfer" };
    }
  }
  return null;
}

export async function fetchAdminHr(): Promise<AdminHrPayload> {
  const [chauffeurUsers, bookings, missionsRaw] = await Promise.all([
    prisma.user.findMany({
      where: { role: "chauffeur" },
      include: { chauffeurProfile: true },
      orderBy: { name: "asc" },
    }),
    findBookingsWithSafeRelations(
      {
        where: {
          status: { in: ["en_attente", "confirmee", "en_cours"] },
        },
        orderBy: { startDate: "asc" },
        take: 300,
      },
      { chauffeurMission: { select: { id: true } } },
    ) as Promise<BookingWithChauffeurMission[]>,
    prisma.chauffeurMission.findMany({
      include: {
        chauffeur: { select: { name: true } },
        booking: {
          include: {
            vehicle: { select: { brand: true, model: true } },
          },
        },
      },
      orderBy: { scheduledStart: "desc" },
      take: 80,
    }),
  ]);

  const missionsWithUsers = await attachUsersToBookings(
    missionsRaw.map((m) => m.booking),
  );
  const bookingById = new Map(missionsWithUsers.map((b) => [b.id, b]));
  const missions = missionsRaw.map((m) => ({
    ...m,
    booking: bookingById.get(m.bookingId)!,
  }));

  const activeMissionCounts = await prisma.chauffeurMission.groupBy({
    by: ["chauffeurId"],
    where: { status: { in: ["assigned", "en_route", "en_service"] } },
    _count: { id: true },
  });
  const activeByChauffeur = new Map(
    activeMissionCounts.map((r) => [r.chauffeurId, r._count.id]),
  );

  const chauffeurs: AdminHrChauffeurRow[] = chauffeurUsers.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    onlineStatus: u.chauffeurProfile?.onlineStatus ?? "offline",
    rating: u.chauffeurProfile?.rating ?? 5,
    totalMissions: u.chauffeurProfile?.totalMissions ?? 0,
    languages: u.chauffeurProfile?.languages ?? [],
    serviceZones: u.chauffeurProfile?.serviceZones ?? [],
    activeMissions: activeByChauffeur.get(u.id) ?? 0,
    photoUrl: u.chauffeurProfile?.photoUrl ?? null,
    attachmentCount: u.chauffeurProfile?.attachmentUrls?.length ?? 0,
  }));

  const pendingAssignments: AdminHrPendingBooking[] = bookings
    .filter(
      (b) =>
        bookingHasChauffeurService(b.selectedAdditionalServices) && !b.chauffeurMission,
    )
    .map((b) => ({
      id: b.id,
      clientName: b.user.name,
      clientEmail: b.user.email,
      vehicleLabel: `${b.vehicle.brand} ${b.vehicle.model}`,
      agencyName: `GoRide ${b.pickupCity ?? b.vehicle.city}`,
      status: b.status,
      startDate: b.startDate.toISOString(),
      endDate: b.endDate.toISOString(),
      totalPrice: b.totalPrice,
      currency: b.currency,
      chauffeurRequest: extractChauffeurRequest(b.selectedAdditionalServices),
    }));

  const missionRows: AdminHrMissionRow[] = missions.map((m) => ({
    id: m.id,
    bookingId: m.bookingId,
    chauffeurId: m.chauffeurId,
    chauffeurName: m.chauffeur.name,
    clientName: m.clientName ?? m.booking.user.name,
    vehicleLabel: `${m.booking.vehicle.brand} ${m.booking.vehicle.model}`,
    status: m.status,
    scheduledStart: m.scheduledStart.toISOString(),
    scheduledEnd: m.scheduledEnd.toISOString(),
    pickupLabel: m.pickupLabel,
    destinationLabel: m.destinationLabel,
  }));

  return {
    chauffeurs,
    pendingAssignments,
    missions: missionRows,
    counts: {
      chauffeursTotal: chauffeurs.length,
      chauffeursOnline: chauffeurs.filter((c) => c.onlineStatus === "available").length,
      pendingAssignments: pendingAssignments.length,
      activeMissions: missionRows.filter((m) =>
        ["assigned", "en_route", "en_service"].includes(m.status),
      ).length,
    },
  };
}
