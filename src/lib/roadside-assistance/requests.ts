import type { RoadsideAssistIncidentType } from "@/lib/roadside-assistance/catalog";
import {
  isRoadsideAssistanceEnabled,
  isRoadsidePackageSubscribed,
} from "@/lib/roadside-assistance/catalog";
import { normalizeRoadsideAssistanceSelection } from "@/lib/roadside-assistance/pricing";
import type { RoadsideAssistRequestDto } from "@/lib/roadside-assistance/types";
import { findActiveRentalBooking } from "@/lib/rental/session";
import { prisma } from "@/lib/prisma";

type RequestStatus = "pending" | "dispatched" | "resolved" | "cancelled";

const ACTIVE_STATUSES: RequestStatus[] = ["pending", "dispatched"];

type RoadsideRequestRow = {
  id: string;
  incidentType: RoadsideAssistIncidentType;
  status: RequestStatus;
  latitude: number;
  longitude: number;
  notes: string | null;
  caseRef: string | null;
  createdAt: Date;
};

const roadsideDb = prisma as typeof prisma & {
  roadsideAssistRequest: {
    findMany: (args: object) => Promise<RoadsideRequestRow[]>;
    findFirst: (args: object) => Promise<RoadsideRequestRow | null>;
    create: (args: object) => Promise<RoadsideRequestRow>;
  };
};

function toDto(row: RoadsideRequestRow): RoadsideAssistRequestDto {
  return {
    id: row.id,
    incidentType: row.incidentType,
    status: row.status,
    latitude: row.latitude,
    longitude: row.longitude,
    notes: row.notes,
    caseRef: row.caseRef,
    createdAt: row.createdAt.toISOString(),
  };
}

function generateCaseRef(): string {
  const n = Math.floor(100_000 + Math.random() * 900_000);
  return `AR-${n}`;
}

export async function listRoadsideAssistRequests(
  userId: string,
  bookingId: string,
): Promise<RoadsideAssistRequestDto[]> {
  const booking = await findActiveRentalBooking(userId, bookingId);
  if (!booking) return [];

  const rows = await roadsideDb.roadsideAssistRequest.findMany({
    where: { bookingId },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return rows.map(toDto);
}

export async function createRoadsideAssistRequest(
  userId: string,
  bookingId: string,
  params: {
    incidentType: RoadsideAssistIncidentType;
    latitude: number;
    longitude: number;
    notes?: string;
  },
): Promise<RoadsideAssistRequestDto> {
  if (!isRoadsideAssistanceEnabled()) {
    throw new Error("L'assistance routière n'est pas disponible.");
  }

  const booking = await findActiveRentalBooking(userId, bookingId);
  if (!booking) {
    throw new Error("Aucune location active pour cette réservation.");
  }

  const selection = normalizeRoadsideAssistanceSelection(
    (booking as { selectedRoadsideAssistance?: unknown }).selectedRoadsideAssistance,
  );
  if (!isRoadsidePackageSubscribed(selection)) {
    throw new Error(
      "Assistance routière 24/7 non souscrite sur cette réservation. Contactez l'agence.",
    );
  }

  const open = await roadsideDb.roadsideAssistRequest.findFirst({
    where: { bookingId, status: { in: ACTIVE_STATUSES } },
  });
  if (open) {
    throw new Error(
      `Une demande est déjà en cours (réf. ${open.caseRef ?? open.id.slice(-6)}).`,
    );
  }

  if (
    !Number.isFinite(params.latitude) ||
    !Number.isFinite(params.longitude) ||
    Math.abs(params.latitude) > 90 ||
    Math.abs(params.longitude) > 180
  ) {
    throw new Error("Position GPS invalide.");
  }

  const created = await roadsideDb.roadsideAssistRequest.create({
    data: {
      bookingId,
      userId,
      incidentType: params.incidentType,
      status: "pending",
      latitude: params.latitude,
      longitude: params.longitude,
      notes: params.notes?.trim() || undefined,
      caseRef: generateCaseRef(),
    },
  });

  return toDto(created);
}
