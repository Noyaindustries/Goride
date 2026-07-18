"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatBookingStatus, formatDateTime, formatPrice } from "@/lib/format";
import { RentalAssistTracker } from "@/components/rental/RentalAssistTracker";
import { PushNotificationSetup } from "@/components/security/PushNotificationSetup";
import { BookingModifyDialog } from "@/components/bookings/BookingModifyDialog";
import { PaymentCheckoutDialog } from "@/components/payment/PaymentCheckoutDialog";
import { ManualPaymentPanel } from "@/components/payment/ManualPaymentPanel";
import { BookingPromotionBadges } from "@/components/promotions/BookingPromotionBadges";
import { notifyApiResponse } from "@/lib/action-feedback";

type Booking = {
  id: string;
  vehicleBrand: string;
  vehicleModel: string;
  agencyCity: string;
  startDate: string;
  endDate: string;
  status: string;
  bookingKind?: string;
  bookingKindLabel?: string;
  freeModificationsUsed?: number;
  flexibleEligible?: boolean;
  totalPrice: number;
  currency: string;
  discountAmount?: number;
  promoCode?: string | null;
  promotionLabels?: string[];
  loyaltyPointsEarned?: number;
  awaitingAdminValidation?: boolean;
  canPayDeposit?: boolean;
};

const STATUS_STYLES: Record<string, string> = {
  en_attente: "bg-amber-100 text-amber-800",
  confirmee: "bg-blue-100 text-blue-800",
  en_cours: "bg-emerald-100 text-emerald-800",
  terminee: "bg-zinc-100 text-zinc-700",
  annulee: "bg-red-100 text-red-800",
};

export type ReservationsFilter =
  | "all"
  | "active"
  | "upcoming"
  | "completed"
  | "cancelled"
  | "attention";

export type ReservationsStats = {
  total: number;
  active: number;
  upcoming: number;
  completed: number;
  cancelled: number;
  attention: number;
};

function isUpcomingBooking(booking: Booking): boolean {
  if (booking.status === "annulee" || booking.status === "terminee" || booking.status === "en_cours") {
    return false;
  }
  return new Date(booking.startDate) > new Date();
}

function matchesFilter(booking: Booking, filter: ReservationsFilter): boolean {
  switch (filter) {
    case "active":
      return booking.status === "en_cours";
    case "upcoming":
      return isUpcomingBooking(booking);
    case "completed":
      return booking.status === "terminee";
    case "cancelled":
      return booking.status === "annulee";
    case "attention":
      return Boolean(booking.canPayDeposit || booking.awaitingAdminValidation);
    default:
      return true;
  }
}

function computeStats(bookings: Booking[]): ReservationsStats {
  return {
    total: bookings.length,
    active: bookings.filter((b) => b.status === "en_cours").length,
    upcoming: bookings.filter(isUpcomingBooking).length,
    completed: bookings.filter((b) => b.status === "terminee").length,
    cancelled: bookings.filter((b) => b.status === "annulee").length,
    attention: bookings.filter((b) => b.canPayDeposit || b.awaitingAdminValidation).length,
  };
}

type BookingsListProps = {
  variant?: "standalone" | "account";
  filter?: ReservationsFilter;
  onStatsReady?: (stats: ReservationsStats) => void;
};

export function BookingsList({
  variant = "standalone",
  filter = "all",
  onStatsReady,
}: BookingsListProps = {}) {
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [pendingNotice, setPendingNotice] = useState(false);
  const [recurringNotice, setRecurringNotice] = useState(false);
  const [modifyId, setModifyId] = useState<string | null>(null);
  const [payBookingId, setPayBookingId] = useState<string | null>(null);
  const [manualPaymentId, setManualPaymentId] = useState<string | null>(null);
  const [manualInstructions, setManualInstructions] = useState<import("@/lib/payment/types").ManualPaymentInstructions | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setPendingNotice(params.get("pending") === "1");
    setRecurringNotice(params.get("recurring") === "1");
    const manualId = params.get("paymentId");
    if (params.get("manual_payment") === "1" && manualId) {
      setManualPaymentId(manualId);
      void fetch(`/api/payment/instructions/${manualId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.instructions) setManualInstructions(data.instructions);
        });
    }

    if (params.get("wave_success") === "1") {
      const bookingId = params.get("bookingId");
      const bookingGroupId = params.get("group");
      const sessionId = params.get("sessionId");
      void fetch("/api/payment/wave/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: bookingId ?? undefined,
          bookingGroupId: bookingGroupId ?? undefined,
          sessionId: sessionId ?? undefined,
        }),
      })
        .then(async (r) => {
          const data = (await r.json()) as { updated?: boolean | number; error?: string };
          if (r.ok) {
            const { toast } = await import("@/lib/toast");
            toast.success(
              data.updated
                ? "Paiement Wave confirmé — réservation mise à jour."
                : "Retour Wave enregistré. La confirmation peut prendre quelques instants.",
            );
            load();
          }
        })
        .finally(() => {
          const next = new URLSearchParams(params);
          next.delete("wave_success");
          next.delete("bookingId");
          next.delete("group");
          next.delete("sessionId");
          const q = next.toString();
          window.history.replaceState(
            null,
            "",
            q ? `${window.location.pathname}?${q}` : window.location.pathname,
          );
        });
    }

    if (params.get("orange_success") === "1") {
      const bookingId = params.get("bookingId");
      const bookingGroupId = params.get("group");
      const sessionId = params.get("sessionId");
      void fetch("/api/payment/orange-money/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: bookingId ?? undefined,
          bookingGroupId: bookingGroupId ?? undefined,
          sessionId: sessionId ?? undefined,
        }),
      })
        .then(async (r) => {
          const data = (await r.json()) as { updated?: boolean | number; error?: string };
          if (r.ok) {
            const { toast } = await import("@/lib/toast");
            toast.success(
              data.updated
                ? "Paiement Orange Money confirmé — réservation mise à jour."
                : "Retour Orange Money enregistré. La confirmation peut prendre quelques instants.",
            );
            load();
          }
        })
        .finally(() => {
          const next = new URLSearchParams(params);
          next.delete("orange_success");
          next.delete("bookingId");
          next.delete("group");
          next.delete("sessionId");
          const q = next.toString();
          window.history.replaceState(
            null,
            "",
            q ? `${window.location.pathname}?${q}` : window.location.pathname,
          );
        });
    }
  }, []);

  const load = useCallback(() => {
    void fetch("/api/bookings")
      .then((r) => (r.ok ? r.json() : []))
      .then(setBookings)
      .catch(() => setBookings([]));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const stats = useMemo(
    () => (bookings ? computeStats(bookings) : null),
    [bookings],
  );

  useEffect(() => {
    if (stats && onStatsReady) onStatsReady(stats);
  }, [stats, onStatsReady]);

  const visibleBookings = useMemo(() => {
    if (!bookings) return null;
    if (filter === "all") return bookings;
    return bookings.filter((b) => matchesFilter(b, filter));
  }, [bookings, filter]);

  async function runAction(id: string, action: string) {
    const res = await fetch(`/api/bookings/${id}/${action}`, { method: "POST" });
    const ok = await notifyApiResponse(res, {
      successMessage:
        action === "cancel" ? "Réservation annulée." : "Action effectuée avec succès.",
    });
    if (ok) load();
  }


  const hasActiveRental = bookings?.some((b) => b.status === "en_cours") ?? false;
  const isAccount = variant === "account";
  const cardClass = isAccount ? "account-booking-card" : "gr-booking-card";

  if (bookings === null) {
    return (
      <div className={isAccount ? "account-reservations__list" : "space-y-4"}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="gr-skeleton h-36 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className={isAccount ? "account-card__empty account-card__empty--rich" : "gr-empty"}>
        {!isAccount ? (
          <span className="gr-empty__icon" aria-hidden>
            <i className="fas fa-calendar-xmark" />
          </span>
        ) : null}
        <p className={isAccount ? undefined : "gr-empty__title"}>
          {isAccount ? "Aucune réservation pour le moment." : "Aucune réservation"}
        </p>
        {!isAccount ? (
          <p className="gr-empty__text">Parcourez le catalogue et réservez votre premier véhicule.</p>
        ) : null}
        <Link
          href="/recherche"
          className={isAccount ? "account-overview__cta account-overview__cta--inline" : "gr-empty__cta"}
        >
          <i className="fas fa-search" aria-hidden /> Explorer le catalogue
        </Link>
      </div>
    );
  }

  if (visibleBookings && visibleBookings.length === 0) {
    return (
      <div className={isAccount ? "account-card__empty account-card__empty--rich" : "gr-empty"}>
        <p>Aucune réservation dans cette catégorie.</p>
        <Link
          href="/compte/reservations"
          className={isAccount ? "account-overview__cta account-overview__cta--inline" : "gr-empty__cta"}
        >
          Voir toutes mes réservations
        </Link>
      </div>
    );
  }

  const list = visibleBookings ?? [];

  return (
    <div className={isAccount ? "account-reservations__list" : "space-y-4"}>
      {isAccount && stats ? (
        <div className="account-reservations__stats" aria-label="Résumé des réservations">
          <div className="account-reservations__stat">
            <span className="account-reservations__stat-value">{stats.active}</span>
            <span className="account-reservations__stat-label">En cours</span>
          </div>
          <div className="account-reservations__stat">
            <span className="account-reservations__stat-value">{stats.upcoming}</span>
            <span className="account-reservations__stat-label">À venir</span>
          </div>
          <div className="account-reservations__stat">
            <span className="account-reservations__stat-value">{stats.attention}</span>
            <span className="account-reservations__stat-label">À finaliser</span>
          </div>
          <div className="account-reservations__stat">
            <span className="account-reservations__stat-value">{stats.total}</span>
            <span className="account-reservations__stat-label">Total</span>
          </div>
        </div>
      ) : null}
      {pendingNotice ? (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Votre demande est en attente de validation par l&apos;agence. Vous pourrez payer l&apos;acompte
          dès confirmation.
        </p>
      ) : null}
      {recurringNotice ? (
        <p className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          Vos réservations récurrentes ont été créées. Réglez l&apos;acompte sur chaque location depuis
          cette liste.
        </p>
      ) : null}
      {manualInstructions && manualPaymentId ? (
        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4">
          <p className="mb-2 text-sm font-semibold text-sky-900">Paiement en attente de validation</p>
          <ManualPaymentPanel instructions={manualInstructions} />
        </div>
      ) : null}
      <RentalAssistTracker active={hasActiveRental} />
      {hasActiveRental ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
          <PushNotificationSetup compact />
        </div>
      ) : null}
      {list.map((booking) => (
        <article key={booking.id} className={cardClass}>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-zinc-900 sm:text-lg">
                {booking.vehicleBrand} {booking.vehicleModel}
              </h3>
              <p className="text-sm text-zinc-500">{booking.agencyCity}</p>
              <p className="mt-2 text-sm text-zinc-600">
                {formatDateTime(booking.startDate)} → {formatDateTime(booking.endDate)}
              </p>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                STATUS_STYLES[booking.status] ?? "bg-zinc-100"
              }`}
            >
              {formatBookingStatus(booking.status, {
                awaitingAdminValidation: booking.awaitingAdminValidation,
              })}
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-zinc-100 pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4">
            <div>
              <p className="text-lg font-bold text-emerald-700 sm:text-xl">
                {formatPrice(booking.totalPrice, booking.currency)}
              </p>
              <BookingPromotionBadges
                discountAmount={booking.discountAmount ?? 0}
                currency={booking.currency}
                labels={booking.promotionLabels ?? []}
              />
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {booking.flexibleEligible &&
              (booking.freeModificationsUsed ?? 0) < 2 &&
              (booking.status === "en_attente" || booking.status === "confirmee") ? (
                <button
                  type="button"
                  onClick={() => setModifyId(booking.id)}
                  className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800 sm:w-auto"
                >
                  Modifier (gratuit)
                </button>
              ) : null}
              {booking.awaitingAdminValidation ? (
                <p className="w-full text-sm text-amber-800 sm:w-auto">
                  En attente de validation par l&apos;agence.
                </p>
              ) : null}
              {booking.canPayDeposit ? (
                <button
                  type="button"
                  onClick={() => setPayBookingId(booking.id)}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white sm:w-auto"
                >
                  Payer l&apos;acompte
                </button>
              ) : null}
              {booking.status === "confirmee" && (
                <Link
                  href={`/reservations/${booking.id}/prise-en-main`}
                  className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white sm:w-auto"
                >
                  Check-in digital
                </Link>
              )}
              {booking.status === "en_cours" && (
                <>
                  <Link
                    href={`/reservations/${booking.id}/pendant-location`}
                    className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-center text-sm font-semibold text-white sm:w-auto"
                  >
                    Piloter ma location
                  </Link>
                  <Link
                    href={`/reservations/${booking.id}/retour`}
                    className="w-full rounded-lg bg-zinc-900 px-4 py-2.5 text-center text-sm font-semibold text-white sm:w-auto"
                  >
                    Retour du véhicule
                  </Link>
                </>
              )}
              {(booking.status === "en_attente" ||
                booking.status === "confirmee") && (
                <button
                  type="button"
                  onClick={() => runAction(booking.id, "cancel")}
                  className="w-full rounded-lg border border-zinc-200 px-4 py-2.5 text-sm sm:w-auto"
                >
                  Annuler
                </button>
              )}
            </div>
          </div>
        </article>
      ))}
      {payBookingId ? (
        <PaymentCheckoutDialog
          bookingId={payBookingId}
          open
          onClose={() => setPayBookingId(null)}
        />
      ) : null}
      {modifyId ? (
        <BookingModifyDialog
          bookingId={modifyId}
          initialStart={list.find((b) => b.id === modifyId)?.startDate ?? ""}
          initialEnd={list.find((b) => b.id === modifyId)?.endDate ?? ""}
          onSuccess={load}
          onClose={() => setModifyId(null)}
        />
      ) : null}
    </div>
  );
}
