import type { BookingStatus, IdentityStatus, ProfileType } from "@prisma/client";
import { PROFILE_LABELS } from "@/lib/auth/constants";

export type UserDashboardBooking = {
  id: string;
  status: BookingStatus | string;
  startDate: string;
  endDate: string;
  vehicleBrand: string;
  vehicleModel: string;
  agencyCity: string;
  totalPrice?: number;
  currency?: string;
  awaitingAdminValidation?: boolean;
  canPayDeposit?: boolean;
};

export type DashboardBookingCard = {
  id: string;
  label: string;
  meta: string;
  dateRange: string;
  status: string;
  statusLabel: string;
  href: string;
  priceLabel?: string;
};

export type DashboardActionItem = {
  id: string;
  tone: "warning" | "info" | "danger";
  title: string;
  description: string;
  href: string;
  cta: string;
};

export type UserDashboardData = {
  stats: {
    total: number;
    active: number;
    upcoming: number;
    pendingPayment: number;
    completed: number;
  };
  recentBookings: {
    id: string;
    label: string;
    meta: string;
    status: string;
    statusLabel: string;
    href: string;
  }[];
  activeRental: DashboardBookingCard | null;
  nextTrip: DashboardBookingCard | null;
  actionItems: DashboardActionItem[];
  identityStatus: IdentityStatus | string;
  twoFactorEnabled: boolean;
  loyaltyPoints: number | null;
  referralCode: string | null;
  profileTypeLabel: string;
  phoneVerified: boolean;
  alertsCount: number;
  profileCompletion: number;
  profileChecks: {
    id: string;
    label: string;
    done: boolean;
    href: string;
  }[];
};

const STATUS_LABELS: Record<string, string> = {
  en_attente: "En attente",
  confirmee: "Confirmée",
  en_cours: "En cours",
  terminee: "Terminée",
  annulee: "Annulée",
};

export function bookingStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function bookingDetailHref(status: string, id: string): string {
  if (status === "en_cours") return `/reservations/${id}/pendant-location`;
  if (status === "confirmee") return `/reservations/${id}/prise-en-main`;
  if (status === "terminee") return `/reservations/${id}/retour`;
  return "/compte/reservations";
}

function isUpcoming(status: string, startDate: string): boolean {
  if (status === "annulee" || status === "terminee" || status === "en_cours") return false;
  return new Date(startDate) > new Date();
}

function isActive(status: string): boolean {
  return status === "en_cours";
}

function formatDateRange(start: string, end: string): string {
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" };
  const s = new Date(start).toLocaleDateString("fr-FR", opts);
  const e = new Date(end).toLocaleDateString("fr-FR", opts);
  return `${s} → ${e}`;
}

function formatPriceLabel(amount: number | undefined, currency: string | undefined): string | undefined {
  if (amount == null) return undefined;
  try {
    return new Intl.NumberFormat("fr-FR", {
      style: "currency",
      currency: currency ?? "XOF",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount).toLocaleString("fr-FR")} ${currency ?? "XOF"}`;
  }
}

function toBookingCard(b: UserDashboardBooking): DashboardBookingCard {
  return {
    id: b.id,
    label: `${b.vehicleBrand} ${b.vehicleModel}`,
    meta: b.agencyCity,
    dateRange: formatDateRange(b.startDate, b.endDate),
    status: b.status,
    statusLabel: bookingStatusLabel(b.status),
    href: bookingDetailHref(b.status, b.id),
    priceLabel: formatPriceLabel(b.totalPrice, b.currency),
  };
}

function buildActionItems(
  bookings: UserDashboardBooking[],
  profile: {
    identityStatus: IdentityStatus | string;
    twoFactorEnabled: boolean;
    phoneVerified: boolean;
  },
): DashboardActionItem[] {
  const items: DashboardActionItem[] = [];

  const paymentDue = bookings.find((b) => b.canPayDeposit);
  if (paymentDue) {
    items.push({
      id: "payment",
      tone: "warning",
      title: "Paiement en attente",
      description: `${paymentDue.vehicleBrand} ${paymentDue.vehicleModel} — finalisez pour confirmer.`,
      href: "/compte/reservations?filter=attention",
      cta: "Payer",
    });
  }

  const awaiting = bookings.find((b) => b.awaitingAdminValidation);
  if (awaiting) {
    items.push({
      id: "validation",
      tone: "info",
      title: "Validation en cours",
      description: "Votre réservation est examinée par notre équipe.",
      href: "/compte/reservations?filter=attention",
      cta: "Suivre",
    });
  }

  if (profile.identityStatus !== "verifie") {
    items.push({
      id: "kyc",
      tone: profile.identityStatus === "rejete" ? "danger" : "warning",
      title:
        profile.identityStatus === "rejete"
          ? "Identité à corriger"
          : profile.identityStatus === "en_cours"
            ? "Vérification en cours"
            : "Identité non vérifiée",
      description: "Pièce d'identité et permis requis pour louer en autonomie.",
      href: "/compte/identite",
      cta: profile.identityStatus === "en_cours" ? "Voir le statut" : "Compléter",
    });
  }

  if (!profile.twoFactorEnabled) {
    items.push({
      id: "2fa",
      tone: "info",
      title: "Renforcez votre compte",
      description: "Activez la double authentification en quelques minutes.",
      href: "/compte/securite",
      cta: "Activer",
    });
  }

  return items.slice(0, 4);
}

function buildProfileChecks(profile: {
  identityStatus: IdentityStatus | string;
  twoFactorEnabled: boolean;
  phoneVerified: boolean;
  activeProfileId?: string | null;
}): UserDashboardData["profileChecks"] {
  return [
    {
      id: "identity",
      label: "Identité vérifiée",
      done: profile.identityStatus === "verifie",
      href: "/compte/identite",
    },
    {
      id: "phone",
      label: "Téléphone vérifié",
      done: profile.phoneVerified,
      href: "/compte/securite",
    },
    {
      id: "2fa",
      label: "Double authentification",
      done: profile.twoFactorEnabled,
      href: "/compte/securite",
    },
    {
      id: "profils",
      label: "Profil actif choisi",
      done: Boolean(profile.activeProfileId),
      href: "/compte/profils",
    },
  ];
}

export function buildUserDashboardData(
  bookings: UserDashboardBooking[],
  profile: {
    identityStatus: IdentityStatus | string;
    twoFactorEnabled: boolean;
    loyaltyPoints?: number | null;
    referralCode?: string | null;
    profileType?: ProfileType | string;
    phoneVerified?: boolean;
    alertsCount?: number;
    activeProfileId?: string | null;
  },
): UserDashboardData {
  const active = bookings.filter((b) => isActive(b.status)).length;
  const upcoming = bookings.filter((b) => isUpcoming(b.status, b.startDate)).length;
  const pendingPayment = bookings.filter(
    (b) => b.canPayDeposit || b.awaitingAdminValidation,
  ).length;
  const completed = bookings.filter((b) => b.status === "terminee").length;

  const activeBooking = bookings.find((b) => isActive(b.status));
  const nextBooking = bookings
    .filter((b) => isUpcoming(b.status, b.startDate))
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())[0];

  const profileChecks = buildProfileChecks({
    identityStatus: profile.identityStatus,
    twoFactorEnabled: profile.twoFactorEnabled,
    phoneVerified: profile.phoneVerified ?? false,
    activeProfileId: profile.activeProfileId,
  });
  const profileCompletion = Math.round(
    (profileChecks.filter((c) => c.done).length / profileChecks.length) * 100,
  );

  const recentBookings = bookings.slice(0, 6).map((b) => ({
    id: b.id,
    label: `${b.vehicleBrand} ${b.vehicleModel}`,
    meta: `${b.agencyCity} · ${new Date(b.startDate).toLocaleDateString("fr-FR")}`,
    status: b.status,
    statusLabel: bookingStatusLabel(b.status),
    href: bookingDetailHref(b.status, b.id),
  }));

  const profileTypeKey = String(profile.profileType ?? "personnel");

  return {
    stats: {
      total: bookings.length,
      active,
      upcoming,
      pendingPayment,
      completed,
    },
    recentBookings,
    activeRental: activeBooking ? toBookingCard(activeBooking) : null,
    nextTrip: nextBooking ? toBookingCard(nextBooking) : null,
    actionItems: buildActionItems(bookings, {
      identityStatus: profile.identityStatus,
      twoFactorEnabled: profile.twoFactorEnabled,
      phoneVerified: profile.phoneVerified ?? false,
    }),
    identityStatus: profile.identityStatus,
    twoFactorEnabled: profile.twoFactorEnabled,
    loyaltyPoints: profile.loyaltyPoints ?? null,
    referralCode: profile.referralCode ?? null,
    profileTypeLabel: PROFILE_LABELS[profileTypeKey] ?? profileTypeKey,
    phoneVerified: profile.phoneVerified ?? false,
    alertsCount: profile.alertsCount ?? 0,
    profileCompletion,
    profileChecks,
  };
}
