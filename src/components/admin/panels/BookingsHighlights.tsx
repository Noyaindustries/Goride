"use client";

import type { AdminBookingRow } from "../admin-types";
import { bookingStatusBadgeClass } from "../admin-kpis";
import { formatBookingStatus, formatDateTime, formatPrice, parseDateTimeInput } from "@/lib/format";

type BookingsHighlightsProps = {
  upcoming: AdminBookingRow[];
  active: AdminBookingRow[];
};

function BookingMiniRow({ booking }: { booking: AdminBookingRow }) {
  return (
    <li className="admin-booking-mini">
      <div className="admin-booking-mini-main">
        <span className="bold">{booking.customerName}</span>
        <span className="card-sub">{booking.vehicleLabel}</span>
      </div>
      <span className="card-sub">{booking.agencyCity}</span>
      <span className="admin-booking-mini-date">
        {formatDateTime(parseDateTimeInput(booking.startDate))}
        {" → "}
        {formatDateTime(parseDateTimeInput(booking.endDate))}
      </span>
      <span className={`badge ${bookingStatusBadgeClass(booking.status)}`}>
        {formatBookingStatus(booking.status, {
          awaitingAdminValidation: booking.needsAdminValidation,
        })}
      </span>
      <span className="admin-booking-mini-price">{formatPrice(booking.totalPrice, booking.currency)}</span>
    </li>
  );
}

export function BookingsHighlights({ upcoming, active }: BookingsHighlightsProps) {
  if (!upcoming.length && !active.length) return null;

  return (
    <div className="grid-2 admin-bookings-highlights">
      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Prochaines prises en charge</span>
            <span className="card-sub">7 prochains jours</span>
          </div>
          <span className="badge active">{upcoming.length}</span>
        </div>
        {upcoming.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucun départ planifié</p>
        ) : (
          <ul className="admin-booking-mini-list">
            {upcoming.map((b) => (
              <BookingMiniRow key={b.id} booking={b} />
            ))}
          </ul>
        )}
      </div>

      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Locations en cours</span>
            <span className="card-sub">Retours à venir</span>
          </div>
          <span className="badge" style={{ borderColor: "var(--info)", color: "var(--info)" }}>
            {active.length}
          </span>
        </div>
        {active.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune location active</p>
        ) : (
          <ul className="admin-booking-mini-list">
            {active.map((b) => (
              <BookingMiniRow key={b.id} booking={b} />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

