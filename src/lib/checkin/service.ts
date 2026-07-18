import { randomBytes } from "crypto";
import {
  BookingStatus,
  CheckinStep,
  VehicleHistoryType,
  VehicleStatus,
  type RentalCheckin,
} from "@prisma/client";
import { syncVehicleCalendarBlocks } from "@/lib/calendar/blocks";
import { CHECKIN_CONFIG, isCheckinEnabled, siteUrl } from "@/lib/checkin/config";
import { buildRentalContractHtml } from "@/lib/checkin/contract";
import {
  checklistComplete,
  mergeChecklist,
  parseChecklistPayload,
} from "@/lib/checkin/inspection";
import { buildVehicleTutorialSteps, tutorialProgressFromJson } from "@/lib/checkin/tutorial";
import type { CheckinPublicState } from "@/lib/checkin/types";
import { initFuelAtPickup } from "@/lib/rental/session";
import { prisma } from "@/lib/prisma";

function mediaUrl(relative: string): string {
  return `/api/checkin/media?f=${encodeURIComponent(relative)}`;
}

function generateAccessToken(): string {
  return randomBytes(32).toString("base64url");
}

function generateBluetoothPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function getBookingForCheckin(bookingId: string, userId: string) {
  return prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: {
      user: true,
      vehicle: true,
      checkin: true,
      payments: { where: { status: "paye" }, take: 1 },
    },
  });
}

export async function ensureRentalCheckin(bookingId: string): Promise<RentalCheckin> {
  const existing = await prisma.rentalCheckin.findUnique({ where: { bookingId } });
  if (existing) return existing;

  const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
  if (!booking) throw new Error("Réservation introuvable");

  const keyExpiresAt = new Date(booking.endDate);
  keyExpiresAt.setHours(keyExpiresAt.getHours() + CHECKIN_CONFIG.keyValidityHoursAfterStart);

  return prisma.rentalCheckin.create({
    data: {
      bookingId,
      accessToken: generateAccessToken(),
      bluetoothPin: generateBluetoothPin(),
      keyExpiresAt,
      currentStep: CheckinStep.welcome,
    },
  });
}

export function resolveNextStep(checkin: RentalCheckin): CheckinStep {
  if (checkin.completedAt) return CheckinStep.completed;
  if (!checkin.inspectionCompletedAt) return CheckinStep.inspection;
  if (!checkin.contractSignedAt) return CheckinStep.contract;
  if (!checkin.tutorialCompletedAt) return CheckinStep.tutorial;
  if (!checkin.keyUnlockedAt) return CheckinStep.virtual_key;
  return CheckinStep.completed;
}

export async function buildCheckinState(
  bookingId: string,
  userId: string,
): Promise<CheckinPublicState | null> {
  const booking = await getBookingForCheckin(bookingId, userId);
  if (!booking) return null;

  const enabled = isCheckinEnabled();
  const checkin = booking.checkin ?? (enabled ? await ensureRentalCheckin(bookingId) : null);

  if (!checkin) {
    return {
      enabled: false,
      bookingId: booking.id,
      bookingStatus: booking.status,
      currentStep: CheckinStep.completed,
      stepsCompleted: {
        inspection: true,
        contract: true,
        tutorial: true,
        virtualKey: true,
      },
      vehicle: mapVehicle(booking.vehicle),
      agency: mapPickupLocation(booking.vehicle),
      booking: mapBooking(booking),
      virtualKey: null,
      inspection: {
        photoUrls: booking.inspectionPhotos.map(mediaUrl),
        videoUrls: [],
        checklist: mergeChecklist(null),
        notes: null,
        minPhotos: 0,
      },
      contract: { version: "0", html: "", signed: true, signedAt: null },
      tutorial: { steps: [], completedIds: [] },
      completedAt: null,
    };
  }

  const checklist = mergeChecklist(checkin.inspectionChecklist);
  const tutorialSteps = buildVehicleTutorialSteps({
    brand: booking.vehicle.brand,
    model: booking.vehicle.model,
    fuelType: booking.vehicle.fuelType,
    transmission: booking.vehicle.transmission,
    features: booking.vehicle.features,
    interiorHotspots: booking.vehicle.interiorHotspots,
  });
  const completedTutorialIds = tutorialProgressFromJson(checkin.tutorialProgress);
  const unlockUrl = `${siteUrl()}/checkin/deverrouiller?t=${encodeURIComponent(checkin.accessToken)}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(unlockUrl)}`;

  const contractHtml = buildRentalContractHtml({
    renterName: booking.user.name,
    renterEmail: booking.user.email,
    vehicleLabel: `${booking.vehicle.brand} ${booking.vehicle.model}`,
    licensePlate: booking.vehicle.licensePlate,
    agencyName: pickupLocationName(booking.vehicle.city),
    agencyCity: booking.vehicle.city,
    startDate: booking.startDate,
    endDate: booking.endDate,
    totalPrice: booking.totalPrice,
    currency: booking.currency,
    version: checkin.contractVersion,
  });

  const currentStep =
    booking.status === BookingStatus.en_cours || booking.status === BookingStatus.terminee
      ? CheckinStep.completed
      : resolveNextStep(checkin);

  return {
    enabled,
    bookingId: booking.id,
    bookingStatus: booking.status,
    currentStep,
    stepsCompleted: {
      inspection: Boolean(checkin.inspectionCompletedAt),
      contract: Boolean(checkin.contractSignedAt),
      tutorial: Boolean(checkin.tutorialCompletedAt),
      virtualKey: Boolean(checkin.keyUnlockedAt),
    },
    vehicle: mapVehicle(booking.vehicle),
    agency: mapPickupLocation(booking.vehicle),
    booking: mapBooking(booking),
    virtualKey: {
      qrUrl,
      unlockUrl,
      bluetoothPin: checkin.bluetoothPin,
      unlocked: Boolean(checkin.keyUnlockedAt),
      expiresAt: checkin.keyExpiresAt.toISOString(),
    },
    inspection: {
      photoUrls: checkin.inspectionPhotoUrls.map(mediaUrl),
      videoUrls: checkin.inspectionVideoUrls.map(mediaUrl),
      checklist,
      notes: checkin.inspectionNotes,
      minPhotos: CHECKIN_CONFIG.minInspectionPhotos,
    },
    contract: {
      version: checkin.contractVersion,
      html: contractHtml,
      signed: Boolean(checkin.contractSignedAt),
      signedAt: checkin.contractSignedAt?.toISOString() ?? null,
    },
    tutorial: {
      steps: tutorialSteps,
      completedIds: completedTutorialIds,
    },
    completedAt: checkin.completedAt?.toISOString() ?? null,
  };
}

function mapVehicle(vehicle: {
  id: string;
  brand: string;
  model: string;
  licensePlate: string;
  fuelType: string;
  transmission: string;
  features: string[];
  imageUrl: string | null;
  interiorHotspots: unknown;
}) {
  return {
    id: vehicle.id,
    label: `${vehicle.brand} ${vehicle.model}`,
    brand: vehicle.brand,
    model: vehicle.model,
    licensePlate: vehicle.licensePlate,
    fuelType: vehicle.fuelType,
    transmission: vehicle.transmission,
    features: vehicle.features,
    imageUrl: vehicle.imageUrl,
    interiorHotspots: vehicle.interiorHotspots,
  };
}

function pickupLocationName(city: string): string {
  return `GoRide ${city}`;
}

function mapPickupLocation(vehicle: {
  city: string;
  address: string;
  pickupPhone: string | null;
}) {
  return {
    name: pickupLocationName(vehicle.city),
    city: vehicle.city,
    address: vehicle.address,
    phone: vehicle.pickupPhone,
  };
}

function mapBooking(booking: {
  startDate: Date;
  endDate: Date;
  totalPrice: number;
  currency: string;
}) {
  return {
    startDate: booking.startDate.toISOString(),
    endDate: booking.endDate.toISOString(),
    totalPrice: booking.totalPrice,
    currency: booking.currency,
  };
}

export async function submitInspection(params: {
  bookingId: string;
  userId: string;
  photoPaths: string[];
  videoPaths: string[];
  checklist: { id: string; checked: boolean }[];
  notes?: string;
}) {
  const booking = await getBookingForCheckin(params.bookingId, params.userId);
  if (!booking || booking.status !== BookingStatus.confirmee) {
    throw new Error("La réservation doit être confirmée pour l'inspection.");
  }

  const checkin = await ensureRentalCheckin(params.bookingId);
  const merged = parseChecklistPayload(params.checklist);

  if (params.photoPaths.length < CHECKIN_CONFIG.minInspectionPhotos) {
    throw new Error(`Minimum ${CHECKIN_CONFIG.minInspectionPhotos} photos requises.`);
  }
  if (!checklistComplete(merged)) {
    throw new Error("Cochez tous les points de l'inspection.");
  }

  const allPhotos = [...checkin.inspectionPhotoUrls, ...params.photoPaths];

  await prisma.$transaction([
    prisma.rentalCheckin.update({
      where: { id: checkin.id },
      data: {
        inspectionPhotoUrls: allPhotos,
        inspectionVideoUrls: [...checkin.inspectionVideoUrls, ...params.videoPaths],
        inspectionChecklist: merged,
        inspectionNotes: params.notes?.trim() || null,
        inspectionCompletedAt: new Date(),
        currentStep: CheckinStep.contract,
      },
    }),
    prisma.booking.update({
      where: { id: params.bookingId },
      data: { inspectionPhotos: allPhotos },
    }),
  ]);
}

export async function signContract(params: {
  bookingId: string;
  userId: string;
  signaturePath: string;
  accepted: boolean;
}) {
  if (!params.accepted) throw new Error("Vous devez accepter le contrat.");

  const booking = await getBookingForCheckin(params.bookingId, params.userId);
  if (!booking?.checkin?.inspectionCompletedAt) {
    throw new Error("Terminez l'inspection avant de signer.");
  }

  await prisma.rentalCheckin.update({
    where: { bookingId: params.bookingId },
    data: {
      signaturePath: params.signaturePath,
      contractSignedAt: new Date(),
      currentStep: CheckinStep.tutorial,
    },
  });
}

export async function saveTutorialProgress(params: {
  bookingId: string;
  userId: string;
  completedIds: string[];
  markComplete: boolean;
}) {
  const booking = await getBookingForCheckin(params.bookingId, params.userId);
  if (!booking?.checkin?.contractSignedAt) {
    throw new Error("Signez le contrat avant le tutoriel.");
  }

  const steps = buildVehicleTutorialSteps({
    brand: booking.vehicle.brand,
    model: booking.vehicle.model,
    fuelType: booking.vehicle.fuelType,
    transmission: booking.vehicle.transmission,
    features: booking.vehicle.features,
    interiorHotspots: booking.vehicle.interiorHotspots,
  });
  const requiredIds = steps.map((s) => s.id);
  const allDone = requiredIds.every((id) => params.completedIds.includes(id));

  if (params.markComplete && !allDone) {
    throw new Error("Terminez toutes les étapes du tutoriel.");
  }

  await prisma.rentalCheckin.update({
    where: { bookingId: params.bookingId },
    data: {
      tutorialProgress: { completedIds: params.completedIds },
      tutorialCompletedAt: params.markComplete && allDone ? new Date() : undefined,
      currentStep: params.markComplete && allDone ? CheckinStep.virtual_key : CheckinStep.tutorial,
    },
  });
}

export async function unlockVirtualKey(params: {
  bookingId: string;
  userId: string;
  method: "qr" | "bluetooth";
  pin?: string;
}) {
  const booking = await getBookingForCheckin(params.bookingId, params.userId);
  const checkin = booking?.checkin;
  if (!checkin?.tutorialCompletedAt) {
    throw new Error("Terminez le tutoriel avant de déverrouiller.");
  }

  if (params.method === "bluetooth") {
    if (params.pin !== checkin.bluetoothPin) {
      throw new Error("Code Bluetooth incorrect.");
    }
  }

  if (new Date() > checkin.keyExpiresAt) {
    throw new Error("Clé virtuelle expirée. Contactez l'agence.");
  }

  await prisma.rentalCheckin.update({
    where: { id: checkin.id },
    data: {
      keyUnlockedAt: new Date(),
      currentStep: CheckinStep.completed,
    },
  });
}

export async function unlockByToken(token: string) {
  const checkin = await prisma.rentalCheckin.findUnique({
    where: { accessToken: token },
    include: { booking: true },
  });
  if (!checkin) return { ok: false as const, error: "invalid" };
  if (new Date() > checkin.keyExpiresAt) return { ok: false as const, error: "expired" };
  if (!checkin.tutorialCompletedAt) {
    return { ok: false as const, error: "incomplete" };
  }
  if (checkin.keyUnlockedAt) {
    return { ok: true as const, bookingId: checkin.bookingId };
  }

  await prisma.rentalCheckin.update({
    where: { id: checkin.id },
    data: {
      keyUnlockedAt: new Date(),
      currentStep: CheckinStep.completed,
      accessToken: generateAccessToken(),
    },
  });

  return { ok: true as const, bookingId: checkin.bookingId };
}

export async function completeDigitalCheckin(bookingId: string, userId: string) {
  const booking = await getBookingForCheckin(bookingId, userId);
  if (!booking || booking.status !== BookingStatus.confirmee) {
    throw new Error("Réservation non éligible à la prise en main.");
  }

  const checkin = booking.checkin ?? (await ensureRentalCheckin(bookingId));
  if (!checkin.inspectionCompletedAt || !checkin.contractSignedAt || !checkin.tutorialCompletedAt) {
    throw new Error("Étapes de check-in incomplètes.");
  }
  if (!checkin.keyUnlockedAt) {
    throw new Error("Activez la clé virtuelle avant de finaliser.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.rentalCheckin.update({
      where: { id: checkin.id },
      data: {
        completedAt: new Date(),
        currentStep: CheckinStep.completed,
      },
    });
    await tx.booking.update({
      where: { id: bookingId },
      data: { status: BookingStatus.en_cours },
    });
    await tx.vehicle.update({
      where: { id: booking.vehicleId },
      data: { status: VehicleStatus.en_location },
    });
    await tx.vehicleHistory.create({
      data: {
        vehicleId: booking.vehicleId,
        type: VehicleHistoryType.booking_started,
        title: "Prise en main digitale",
        description: "Check-in sans contact terminé — location démarrée.",
        bookingId,
      },
    });
  });

  await syncVehicleCalendarBlocks(booking.vehicleId);
  await initFuelAtPickup(bookingId, booking.vehicle);
}
