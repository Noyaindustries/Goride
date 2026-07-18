"use client";

import { useEffect, useMemo, useState } from "react";
import {
  durationHoursLabel,
  durationLabel,
  type RentalType,
  type TravelZone,
  type VehiclePickupLocation,
} from "@/lib/booking-options";
import { DynamicPriceBreakdownView } from "@/components/bookings/DynamicPriceBreakdownView";
import type { DynamicPriceBreakdown } from "@/lib/pricing/types";
import { formatPrice, HOURS_PER_DAY } from "@/lib/format";

type BookingPriceSummaryProps = {
  vehicleId: string;
  rentalType: RentalType;
  pricePerDay: number;
  currency: string;
  startDateTime: string;
  endDateTime: string;
  durationHours: number;
  durationDays: number;
  travelZone?: TravelZone;
  pickupLocation?: VehiclePickupLocation | null;
  youngDriver?: boolean;
  driverAge?: number;
  promoCode?: string;
  pointsToRedeem?: number;
  compact?: boolean;
  premium?: boolean;
};

export function BookingPriceSummary({
  vehicleId,
  rentalType,
  pricePerDay,
  currency,
  startDateTime,
  endDateTime,
  durationHours,
  durationDays,
  travelZone,
  pickupLocation,
  youngDriver = false,
  driverAge,
  promoCode = "",
  pointsToRedeem = 0,
  compact = false,
  premium = false,
}: BookingPriceSummaryProps) {
  const [breakdown, setBreakdown] = useState<DynamicPriceBreakdown | null>(null);
  const [loading, setLoading] = useState(false);

  const isoStart = useMemo(() => {
    if (!startDateTime) return "";
    const d = new Date(startDateTime);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString();
  }, [startDateTime]);

  const isoEnd = useMemo(() => {
    if (!endDateTime) return "";
    const d = new Date(endDateTime);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString();
  }, [endDateTime]);

  useEffect(() => {
    if (!vehicleId || !pricePerDay || !isoStart || !isoEnd) {
      setBreakdown(null);
      return;
    }

    const qs = new URLSearchParams({
      vehicleId,
      startDate: isoStart,
      endDate: isoEnd,
      rentalType,
      durationDays: String(durationDays),
      durationHours: String(durationHours),
    });
    if (travelZone) qs.set("travelZone", travelZone);
    if (youngDriver) qs.set("youngDriver", "1");
    if (driverAge != null) qs.set("driverAge", String(driverAge));
    if (promoCode.trim()) qs.set("promoCode", promoCode.trim());
    if (pointsToRedeem > 0) qs.set("pointsToRedeem", String(pointsToRedeem));
    if (pickupLocation) {
      qs.set("pickupLabel", pickupLocation.label);
      qs.set("pickupAddress", pickupLocation.address);
      qs.set("pickupCity", pickupLocation.city);
    }

    const controller = new AbortController();
    setLoading(true);
    void fetch(`/api/pricing/quote?${qs}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.breakdown) setBreakdown(data.breakdown as DynamicPriceBreakdown);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));

    return () => controller.abort();
  }, [
    vehicleId,
    pricePerDay,
    isoStart,
    isoEnd,
    rentalType,
    durationDays,
    durationHours,
    travelZone,
    youngDriver,
    driverAge,
    pickupLocation,
    promoCode,
    pointsToRedeem,
  ]);

  if (!pricePerDay || pricePerDay <= 0) return null;

  const isHourly = rentalType === "horaire";
  const durationText = isHourly ? durationHoursLabel(durationHours) : durationLabel(durationDays);

  return (
    <div
      className={
        premium
          ? "booking-quote"
          : `rounded-xl border border-emerald-100 bg-emerald-50/70 ${compact ? "p-3" : "p-4"}`
      }
    >
      <div
        className={
          premium
            ? "booking-quote__head"
            : "flex items-center justify-between gap-3 border-b border-emerald-100/80 pb-2.5"
        }
      >
        <span
          className={
            premium
              ? "booking-quote__badge"
              : "text-xs font-semibold uppercase tracking-wide text-emerald-800"
          }
        >
          Tarification dynamique
        </span>
        <span
          className={
            premium ? "text-xs font-medium text-[var(--bk-emerald-deep)]" : "text-xs font-medium text-emerald-700"
          }
        >
          {loading ? "Calcul…" : durationText}
        </span>
      </div>

      {breakdown ? (
        <div className={compact ? "mt-2" : "mt-3"}>
          <dl className={`space-y-2 ${compact ? "text-sm" : "text-sm"}`}>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-zinc-600">
                {isHourly ? "Prix à l'heure (ajusté)" : "Prix par jour (ajusté)"}
              </dt>
              <dd className="font-semibold tabular-nums text-zinc-900">
                {formatPrice(
                  isHourly ? breakdown.unitPrice : breakdown.unitPrice * HOURS_PER_DAY,
                  currency,
                )}
                <span className="text-xs font-medium text-zinc-500">
                  {isHourly ? "/ h" : "/ jour"}
                </span>
              </dd>
            </div>
          </dl>
          <DynamicPriceBreakdownView breakdown={breakdown} currency={currency} compact={compact} />
        </div>
      ) : (
        <p className="mt-2 text-sm text-zinc-500">Saisissez les dates pour voir le tarif.</p>
      )}

      <p className="mt-2 text-[11px] leading-relaxed text-zinc-500">
        Acompte de {breakdown ? Math.round(breakdown.depositRate * 100) : 30} % à la réservation.
      </p>
    </div>
  );
}
