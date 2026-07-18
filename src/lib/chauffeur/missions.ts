import {
  ChauffeurMissionStatus,
  type ChauffeurMission,
  type Prisma,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getChauffeurRates } from "@/lib/admin/platform-config";
import { bookingHasChauffeurService } from "@/lib/chauffeur/booking-has-chauffeur";
import type { ChauffeurRequestDetails } from "@/lib/additional-services/types";
import { formatChauffeurRequestForNotes } from "@/lib/additional-services/pricing";
import type { ChauffeurMissionRow } from "@/lib/chauffeur/types";

const missionInclude = {
  booking: {
    include: {
      vehicle: { select: { brand: true, model: true, category: true, city: true } },
      user: { select: { name: true } },
    },
  },
} satisfies Prisma.ChauffeurMissionInclude;

function mapMission(m: Prisma.ChauffeurMissionGetPayload<{ include: typeof missionInclude }>): ChauffeurMissionRow {
  return {
    id: m.id,
    bookingId: m.bookingId,
    status: m.status,
    clientName: m.clientName ?? m.booking.user.name,
    vehicleName: `${m.booking.vehicle.brand} ${m.booking.vehicle.model}`,
    vehicleCategory: m.booking.vehicle.category,
    pickupLabel: m.pickupLabel ?? `GoRide ${m.booking.pickupCity ?? m.booking.vehicle.city}`,
    destinationLabel: m.destinationLabel ?? m.booking.navDestinationLabel ?? "—",
    scheduledStart: m.scheduledStart.toISOString(),
    scheduledEnd: m.scheduledEnd.toISOString(),
    earnings: m.earnings,
    currency: m.booking.currency,
    agencyName: `GoRide ${m.booking.pickupCity ?? m.booking.vehicle.city}`,
    bookingStatus: m.booking.status,
  };
}

export async function listChauffeurMissions(chauffeurId: string): Promise<ChauffeurMissionRow[]> {
  const missions = await prisma.chauffeurMission.findMany({
    where: { chauffeurId },
    include: missionInclude,
    orderBy: { scheduledStart: "asc" },
    take: 100,
  });
  return missions.map(mapMission);
}

export async function getChauffeurMission(
  chauffeurId: string,
  missionId: string,
): Promise<ChauffeurMissionRow | null> {
  const m = await prisma.chauffeurMission.findFirst({
    where: { id: missionId, chauffeurId },
    include: missionInclude,
  });
  return m ? mapMission(m) : null;
}

const STATUS_FLOW: Record<ChauffeurMissionStatus, ChauffeurMissionStatus[]> = {
  assigned: ["en_route", "annulee"],
  en_route: ["en_service", "annulee"],
  en_service: ["terminee", "annulee"],
  terminee: [],
  annulee: [],
};

export function canTransitionMission(
  from: ChauffeurMissionStatus,
  to: ChauffeurMissionStatus,
): boolean {
  return STATUS_FLOW[from].includes(to);
}

export async function updateMissionStatus(
  chauffeurId: string,
  missionId: string,
  status: ChauffeurMissionStatus,
): Promise<ChauffeurMission> {
  const existing = await prisma.chauffeurMission.findFirst({
    where: { id: missionId, chauffeurId },
  });
  if (!existing) throw new Error("Mission introuvable");
  if (!canTransitionMission(existing.status, status)) {
    throw new Error("Transition de statut invalide");
  }

  const now = new Date();
  const data: Prisma.ChauffeurMissionUpdateInput = { status };
  if (status === "en_service" && !existing.startedAt) data.startedAt = now;
  if (status === "terminee") {
    data.completedAt = now;
    await prisma.chauffeurProfile.updateMany({
      where: { userId: chauffeurId },
      data: {
        totalMissions: { increment: 1 },
        totalEarnings: { increment: existing.earnings },
      },
    });
  }

  return prisma.chauffeurMission.update({
    where: { id: missionId },
    data,
  });
}

/** Estime les gains chauffeur à partir des tarifs plateforme et de la durée. */
async function estimateMissionEarnings(start: Date, end: Date): Promise<number> {
  const rates = await getChauffeurRates();
  const hours = Math.max(1, (end.getTime() - start.getTime()) / (1000 * 60 * 60));
  if (hours >= 8) {
    const days = Math.ceil(hours / 24);
    return Math.round(rates.pricePerDay * days * 0.72);
  }
  return Math.round(rates.pricePerHour * hours * 0.72);
}

/** Crée une mission pour une réservation avec option chauffeur (assignation). */
export async function assignMissionFromBooking(
  chauffeurId: string,
  bookingId: string,
): Promise<ChauffeurMission> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { user: true, vehicle: { select: { city: true } } },
  });
  if (!booking) throw new Error("Réservation introuvable");
  if (!bookingHasChauffeurService(booking.selectedAdditionalServices)) {
    throw new Error("Cette réservation n'inclut pas le service chauffeur");
  }

  const chauffeurRequest = extractChauffeurRequest(booking.selectedAdditionalServices);
  const earnings = await estimateMissionEarnings(booking.startDate, booking.endDate);
  const pickupLabel =
    chauffeurRequest?.pickupDetail?.trim() ||
    `GoRide ${booking.pickupCity ?? booking.vehicle.city}`;
  const destinationLabel =
    chauffeurRequest?.destinationDetail?.trim() ||
    booking.navDestinationLabel ||
    undefined;
  const notes = chauffeurRequest
    ? formatChauffeurRequestForNotes(chauffeurRequest)
    : undefined;

  return prisma.chauffeurMission.upsert({
    where: { bookingId },
    create: {
      chauffeurId,
      bookingId,
      clientName: booking.user.name,
      pickupLabel,
      destinationLabel,
      scheduledStart: booking.startDate,
      scheduledEnd: booking.endDate,
      earnings,
      notes,
    },
    update: { chauffeurId, earnings, pickupLabel, destinationLabel, notes },
  });
}

function extractChauffeurRequest(services: unknown): ChauffeurRequestDetails | null {
  if (!Array.isArray(services)) return null;
  for (const item of services) {
    if (
      typeof item === "object" &&
      item !== null &&
      "id" in item &&
      (item as { id: string }).id === "professional_chauffeur"
    ) {
      return (item as { chauffeurRequest?: ChauffeurRequestDetails }).chauffeurRequest ?? null;
    }
  }
  return null;
}

export { mapMission, missionInclude };
