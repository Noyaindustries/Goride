import {
  BookingStatus,
  CheckoutStep,
  PaymentStatus,
  VehicleDamageStatus,
  VehicleHistoryType,
  VehicleStatus,
  type RentalCheckout,
} from "@prisma/client";
import {
  removeBookingCalendarBlock,
  syncVehicleCalendarBlocks,
} from "@/lib/calendar/blocks";
import { CHECKOUT_CONFIG, isCheckoutAiEnabled, isCheckoutEnabled } from "@/lib/checkout/config";
import { analyzeReturnDamages, type DamageAnalysisResult } from "@/lib/checkout/damage-ai";
import { computeCheckoutFees, type CheckoutFeesResult } from "@/lib/checkout/fees";
import {
  mergeReturnChecklist,
  parseReturnChecklistPayload,
  returnChecklistComplete,
} from "@/lib/checkout/inspection";
import { buildCheckoutInvoiceHtml, generateInvoiceNumber } from "@/lib/checkout/invoice";
import type { CheckoutPublicState } from "@/lib/checkout/types";
import { computeLiveFuelLevel, computeLiveMileage } from "@/lib/fleet/condition";
import { prisma } from "@/lib/prisma";

function mediaUrl(relative: string): string {
  return `/api/checkout/media?f=${encodeURIComponent(relative)}`;
}

function checkinMediaUrl(relative: string): string {
  return `/api/checkin/media?f=${encodeURIComponent(relative)}`;
}

export async function getBookingForCheckout(bookingId: string, userId: string) {
  return prisma.booking.findFirst({
    where: { id: bookingId, userId },
    include: {
      user: true,
      vehicle: { include: { damages: { where: { status: { not: "resolu" } } } } },
      checkin: true,
      checkout: true,
      payments: true,
    },
  });
}

export async function ensureRentalCheckout(bookingId: string): Promise<RentalCheckout> {
  const existing = await prisma.rentalCheckout.findUnique({ where: { bookingId } });
  if (existing) return existing;

  return prisma.rentalCheckout.create({
    data: {
      bookingId,
      currentStep: CheckoutStep.welcome,
    },
  });
}

function resolveNextStep(checkout: RentalCheckout): CheckoutStep {
  if (checkout.completedAt) return CheckoutStep.completed;
  if (!checkout.inspectionCompletedAt) return CheckoutStep.inspection;
  if (checkout.currentStep === CheckoutStep.damage_review) return CheckoutStep.damage_review;
  if (!checkout.feesAcceptedAt) return CheckoutStep.fees;
  if (!checkout.invoiceIssuedAt) return CheckoutStep.invoice;
  return CheckoutStep.completed;
}

function parseAiResult(raw: unknown): DamageAnalysisResult | null {
  if (!raw || typeof raw !== "object") return null;
  return raw as DamageAnalysisResult;
}

function parseFeesSnapshot(raw: unknown): CheckoutFeesResult | null {
  if (!raw || typeof raw !== "object") return null;
  return raw as CheckoutFeesResult;
}

export async function buildCheckoutState(
  bookingId: string,
  userId: string,
): Promise<CheckoutPublicState | null> {
  const booking = await getBookingForCheckout(bookingId, userId);
  if (!booking) return null;

  const enabled = isCheckoutEnabled();
  const checkout =
    booking.checkout ?? (enabled && booking.status === BookingStatus.en_cours
      ? await ensureRentalCheckout(bookingId)
      : null);

  const pickupPhotos =
    booking.checkin?.inspectionPhotoUrls ?? booking.inspectionPhotos ?? [];

  if (!checkout) {
    return {
      enabled: false,
      bookingId: booking.id,
      bookingStatus: booking.status,
      currentStep: CheckoutStep.completed,
      stepsCompleted: {
        inspection: true,
        damageReview: true,
        fees: true,
        invoice: true,
      },
      vehicle: {
        id: booking.vehicle.id,
        label: `${booking.vehicle.brand} ${booking.vehicle.model}`,
        licensePlate: booking.vehicle.licensePlate,
        fuelType: booking.vehicle.fuelType,
      },
      agency: {
        name: `GoRide ${booking.vehicle.city}`,
        city: booking.vehicle.city,
      },
      booking: mapBooking(booking),
      inspection: emptyInspection(),
      pickupPhotos: pickupPhotos.map(checkinMediaUrl),
      damageAnalysis: null,
      aiEnabled: isCheckoutAiEnabled(),
      fees: null,
      feesAccepted: true,
      invoice: {
        number: booking.invoiceNumber,
        html: null,
        issuedAt: null,
        balanceDue: 0,
        balancePaid: true,
      },
      completedAt: null,
    };
  }

  const aiResult = parseAiResult(checkout.aiResult);
  const fees = parseFeesSnapshot(checkout.feesSnapshot);
  const balancePayment = checkout.balancePaymentId
    ? booking.payments.find((p) => p.id === checkout.balancePaymentId)
    : null;
  const balancePaid =
    checkout.extraFeesTotal <= 0 ||
    balancePayment?.status === PaymentStatus.paye;

  const currentStep =
    booking.status === BookingStatus.terminee
      ? CheckoutStep.completed
      : resolveNextStep(checkout);

  let invoiceHtml = checkout.invoiceHtml;
  if (!invoiceHtml && checkout.invoiceIssuedAt && fees) {
    invoiceHtml = buildCheckoutInvoiceHtml({
      invoiceNumber: checkout.invoiceNumber ?? generateInvoiceNumber(bookingId),
      issuedAt: checkout.invoiceIssuedAt,
      renterName: booking.user.name,
      renterEmail: booking.user.email,
      vehicleLabel: `${booking.vehicle.brand} ${booking.vehicle.model}`,
      licensePlate: booking.vehicle.licensePlate,
      agencyName: `GoRide ${booking.vehicle.city}`,
      agencyCity: booking.vehicle.city,
      rentalTotal: booking.totalPrice,
      extraFees: fees,
      balanceDue: balancePaid ? 0 : checkout.extraFeesTotal,
      currency: booking.currency,
      paid: balancePaid,
    });
  }

  return {
    enabled,
    bookingId: booking.id,
    bookingStatus: booking.status,
    currentStep,
    stepsCompleted: {
      inspection: Boolean(checkout.inspectionCompletedAt),
      damageReview: Boolean(checkout.aiCompletedAt),
      fees: Boolean(checkout.feesAcceptedAt),
      invoice: Boolean(checkout.invoiceIssuedAt),
    },
    vehicle: {
      id: booking.vehicle.id,
      label: `${booking.vehicle.brand} ${booking.vehicle.model}`,
      licensePlate: booking.vehicle.licensePlate,
      fuelType: booking.vehicle.fuelType,
    },
    agency: { name: `GoRide ${booking.vehicle.city}`, city: booking.vehicle.city },
    booking: mapBooking(booking),
    inspection: {
      photoUrls: checkout.returnPhotoUrls.map(mediaUrl),
      videoUrls: checkout.returnVideoUrls.map(mediaUrl),
      checklist: mergeReturnChecklist(checkout.returnChecklist),
      notes: checkout.returnNotes,
      fuelAtReturn: checkout.fuelAtReturn,
      odometerAtReturn: checkout.odometerAtReturn,
      minPhotos: CHECKOUT_CONFIG.minReturnPhotos,
    },
    pickupPhotos: pickupPhotos.map(checkinMediaUrl),
    damageAnalysis: aiResult,
    aiEnabled: isCheckoutAiEnabled(),
    fees,
    feesAccepted: Boolean(checkout.feesAcceptedAt),
    invoice: {
      number: checkout.invoiceNumber,
      html: invoiceHtml,
      issuedAt: checkout.invoiceIssuedAt?.toISOString() ?? null,
      balanceDue: balancePaid ? 0 : checkout.extraFeesTotal,
      balancePaid,
    },
    completedAt: checkout.completedAt?.toISOString() ?? null,
  };
}

function mapBooking(booking: {
  startDate: Date;
  endDate: Date;
  totalPrice: number;
  currency: string;
  fuelAtPickup: number | null;
}) {
  return {
    startDate: booking.startDate.toISOString(),
    endDate: booking.endDate.toISOString(),
    totalPrice: booking.totalPrice,
    currency: booking.currency,
    fuelAtPickup: booking.fuelAtPickup,
  };
}

function emptyInspection() {
  return {
    photoUrls: [] as string[],
    videoUrls: [] as string[],
    checklist: mergeReturnChecklist(null),
    notes: null as string | null,
    fuelAtReturn: null as number | null,
    odometerAtReturn: null as number | null,
    minPhotos: CHECKOUT_CONFIG.minReturnPhotos,
  };
}

export async function submitReturnInspection(params: {
  bookingId: string;
  userId: string;
  photoPaths: string[];
  videoPaths: string[];
  checklist: { id: string; checked: boolean }[];
  notes?: string;
  fuelAtReturn: number;
  odometerAtReturn?: number;
}) {
  const booking = await getBookingForCheckout(params.bookingId, params.userId);
  if (!booking || booking.status !== BookingStatus.en_cours) {
    throw new Error("La location doit être en cours pour le retour.");
  }

  const checkout = await ensureRentalCheckout(params.bookingId);
  const merged = parseReturnChecklistPayload(params.checklist);

  if (params.photoPaths.length < CHECKOUT_CONFIG.minReturnPhotos) {
    throw new Error(`Minimum ${CHECKOUT_CONFIG.minReturnPhotos} photos de retour requises.`);
  }
  if (!returnChecklistComplete(merged)) {
    throw new Error("Cochez tous les points de l'inspection de retour.");
  }
  if (params.fuelAtReturn < 0 || params.fuelAtReturn > 100) {
    throw new Error("Niveau carburant invalide (0-100).");
  }

  const allPhotos = [...checkout.returnPhotoUrls, ...params.photoPaths];

  await prisma.rentalCheckout.update({
    where: { id: checkout.id },
    data: {
      returnPhotoUrls: allPhotos,
      returnVideoUrls: [...checkout.returnVideoUrls, ...params.videoPaths],
      returnChecklist: merged,
      returnNotes: params.notes?.trim() || null,
      fuelAtReturn: Math.round(params.fuelAtReturn),
      odometerAtReturn: params.odometerAtReturn ?? null,
      inspectionCompletedAt: new Date(),
      currentStep: CheckoutStep.damage_review,
    },
  });

  await prisma.booking.update({
    where: { id: params.bookingId },
    data: { fuelAtReturn: Math.round(params.fuelAtReturn) },
  });

  return runDamageAnalysis(params.bookingId, params.userId);
}

export async function runDamageAnalysis(bookingId: string, userId: string) {
  const booking = await getBookingForCheckout(bookingId, userId);
  if (!booking?.checkout?.inspectionCompletedAt) {
    throw new Error("Inspection de retour requise.");
  }

  const pickupPhotos =
    booking.checkin?.inspectionPhotoUrls ?? booking.inspectionPhotos ?? [];

  const analysis = await analyzeReturnDamages({
    bookingId,
    returnPhotoPaths: booking.checkout.returnPhotoUrls,
    pickupPhotoPaths: pickupPhotos,
    knownDamages: booking.vehicle.damages.map((d) => ({
      title: d.title,
      location: d.location,
      severity: d.severity,
    })),
  });

  const mileageAtPickup = booking.vehicle.mileage;
  const fees = computeCheckoutFees({
    currency: booking.currency,
    totalPrice: booking.totalPrice,
    startDate: booking.startDate,
    endDate: booking.endDate,
    fuelAtPickup: booking.fuelAtPickup,
    fuelAtReturn: booking.checkout.fuelAtReturn,
    odometerAtReturn: booking.checkout.odometerAtReturn,
    mileageAtPickup,
    returnedAt: new Date(),
    damages: analysis.damages,
  });

  await prisma.rentalCheckout.update({
    where: { bookingId },
    data: {
      aiResult: analysis,
      aiCompletedAt: new Date(),
      feesSnapshot: fees,
      extraFeesTotal: fees.subtotal,
      currentStep: CheckoutStep.damage_review,
    },
  });

  return { analysis, fees };
}

export async function acknowledgeDamageReview(bookingId: string, userId: string) {
  const booking = await getBookingForCheckout(bookingId, userId);
  if (!booking?.checkout?.aiCompletedAt) {
    throw new Error("Analyse des dommages requise.");
  }

  await prisma.rentalCheckout.update({
    where: { bookingId },
    data: { currentStep: CheckoutStep.fees },
  });
}

export async function acceptCheckoutFees(bookingId: string, userId: string) {
  const booking = await getBookingForCheckout(bookingId, userId);
  if (!booking?.checkout?.aiCompletedAt) {
    throw new Error("Analyse des dommages requise.");
  }

  await prisma.rentalCheckout.update({
    where: { bookingId },
    data: {
      feesAcceptedAt: new Date(),
      currentStep: CheckoutStep.invoice,
    },
  });
}


export async function issueCheckoutInvoice(bookingId: string, userId: string) {
  const booking = await getBookingForCheckout(bookingId, userId);
  const checkout = booking?.checkout;
  if (!checkout?.feesAcceptedAt) {
    throw new Error("Validez les frais avant la facture.");
  }

  const fees = parseFeesSnapshot(checkout.feesSnapshot);
  if (!fees) throw new Error("Frais non calculés.");

  const invoiceNumber = checkout.invoiceNumber ?? generateInvoiceNumber(bookingId);
  const issuedAt = new Date();
  const balanceDue = checkout.extraFeesTotal;

  const invoiceHtml = buildCheckoutInvoiceHtml({
    invoiceNumber,
    issuedAt,
    renterName: booking!.user.name,
    renterEmail: booking!.user.email,
    vehicleLabel: `${booking!.vehicle.brand} ${booking!.vehicle.model}`,
    licensePlate: booking!.vehicle.licensePlate,
    agencyName: `GoRide ${booking!.vehicle.city}`,
    agencyCity: booking!.vehicle.city,
    rentalTotal: booking!.totalPrice,
    extraFees: fees,
    balanceDue,
    currency: booking!.currency,
    paid: balanceDue <= 0,
  });

  let balancePaymentId = checkout.balancePaymentId;
  if (balanceDue > 0 && !balancePaymentId) {
    const payment = await prisma.payment.create({
      data: {
        bookingId,
        userId,
        amount: balanceDue,
        currency: booking!.currency,
        status: PaymentStatus.en_attente,
        method: "carte",
        methodDetail: "checkout_balance",
        paymentReference: `CHK-${invoiceNumber}`,
      },
    });
    balancePaymentId = payment.id;
  }

  await prisma.$transaction([
    prisma.rentalCheckout.update({
      where: { bookingId },
      data: {
        invoiceNumber,
        invoiceHtml,
        invoiceIssuedAt: issuedAt,
        balancePaymentId: balancePaymentId ?? undefined,
        currentStep: CheckoutStep.invoice,
      },
    }),
    prisma.booking.update({
      where: { id: bookingId },
      data: {
        invoiceNumber,
        checkoutExtraFees: balanceDue,
        checkoutFeesSnapshot: fees,
      },
    }),
  ]);

  return { invoiceNumber, invoiceHtml, balanceDue, balancePaymentId };
}

export async function completeDigitalCheckout(bookingId: string, userId: string) {
  const booking = await getBookingForCheckout(bookingId, userId);
  if (!booking || booking.status !== BookingStatus.en_cours) {
    throw new Error("Aucune location en cours à clôturer.");
  }

  const checkout = booking.checkout ?? (await ensureRentalCheckout(bookingId));
  if (
    !checkout.inspectionCompletedAt ||
    !checkout.aiCompletedAt ||
    !checkout.feesAcceptedAt ||
    !checkout.invoiceIssuedAt
  ) {
    throw new Error("Terminez toutes les étapes du check-out digital.");
  }

  if (checkout.extraFeesTotal > 0 && checkout.balancePaymentId) {
    const pay = booking.payments.find((p) => p.id === checkout.balancePaymentId);
    if (pay && pay.status !== PaymentStatus.paye) {
      throw new Error("Réglez le solde des frais supplémentaires avant de finaliser.");
    }
  }

  const aiResult = parseAiResult(checkout.aiResult);
  const now = Date.now();
  const fuel = computeLiveFuelLevel(booking.vehicle, now);
  const mileage = computeLiveMileage(booking.vehicle, now);

  await prisma.$transaction(async (tx) => {
    await tx.rentalCheckout.update({
      where: { id: checkout.id },
      data: {
        completedAt: new Date(),
        currentStep: CheckoutStep.completed,
      },
    });

    await tx.booking.update({
      where: { id: bookingId },
      data: {
        status: BookingStatus.terminee,
        remoteLocked: true,
        fuelAtReturn: checkout.fuelAtReturn ?? fuel.level,
      },
    });

    await tx.vehicle.update({
      where: { id: booking.vehicleId },
      data: {
        status: VehicleStatus.disponible,
        fuelLevel: checkout.fuelAtReturn ?? fuel.level,
        fuelUpdatedAt: new Date(),
        mileage: checkout.odometerAtReturn ?? mileage.mileage,
        cleanliness: "bon",
      },
    });

    for (const d of aiResult?.damages ?? []) {
      if (!d.isNew) continue;
      await tx.vehicleDamage.create({
        data: {
          vehicleId: booking.vehicleId,
          title: d.title,
          description: d.description,
          location: d.location,
          severity: d.severity,
          status: VehicleDamageStatus.signale,
        },
      });
    }

    await tx.vehicleHistory.create({
      data: {
        vehicleId: booking.vehicleId,
        type: VehicleHistoryType.booking_completed,
        title: "Retour digital",
        description: `Check-out terminé — frais suppl. ${checkout.extraFeesTotal} ${booking.currency}.`,
        bookingId,
        mileage: checkout.odometerAtReturn ?? undefined,
      },
    });
  });

  await removeBookingCalendarBlock(bookingId);
  await syncVehicleCalendarBlocks(booking.vehicleId);
}
