"use client";

import { useEffect, useState } from "react";
import {
  BOOKING_DEPOSIT_RATE,
  rentalTypeLabel,
  type RentalType,
} from "@/lib/booking-options";
import { estimateBookingBreakdown } from "@/lib/bookings";
import { DynamicPriceBreakdownView } from "@/components/bookings/DynamicPriceBreakdownView";
import type { FullBookingQuote, PromotionLine } from "@/lib/promotions/types";
import { formatPrice, HOURS_PER_DAY } from "@/lib/format";

function isFullBookingQuote(
  value: ReturnType<typeof estimateBookingBreakdown> | FullBookingQuote,
): value is FullBookingQuote {
  return "promotions" in value;
}

type BookingPaymentRecapProps = {
  rentalType: RentalType;
  pricePerDay: number;
  currency: string;
  durationHours: number;
  durationDays: number;
  title?: string;
  dynamicBreakdown?: FullBookingQuote | null;
};

function RecapRow({
  label,
  value,
  hint,
  strong,
}: {
  label: string;
  value: string;
  hint?: string;
  strong?: boolean;
}) {
  return (
    <div className="flex max-[380px]:flex-col max-[380px]:items-stretch max-[380px]:gap-1 min-[381px]:items-start min-[381px]:justify-between min-[381px]:gap-4">
      <dt className={`min-w-0 ${strong ? "font-semibold text-zinc-900" : "text-zinc-600"}`}>
        {label}
        {hint ? (
          <span className="mt-0.5 block text-[11px] font-normal text-zinc-400">{hint}</span>
        ) : null}
      </dt>
      <dd
        className={`shrink-0 text-right tabular-nums max-[380px]:text-left ${
          strong ? "text-base font-bold text-zinc-900" : "font-semibold text-zinc-800"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

export function BookingPaymentRecap({
  rentalType,
  pricePerDay,
  currency,
  durationHours,
  durationDays,
  title = "Récapitulatif du paiement",
  dynamicBreakdown,
}: BookingPaymentRecapProps) {
  const [depositRate, setDepositRate] = useState(BOOKING_DEPOSIT_RATE);

  useEffect(() => {
    void fetch("/api/platform/config")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { depositRate?: number } | null) => {
        if (data?.depositRate != null) setDepositRate(data.depositRate);
      })
      .catch(() => undefined);
  }, []);

  if (!pricePerDay || pricePerDay <= 0) return null;

  const breakdown = dynamicBreakdown ?? estimateBookingBreakdown({
    rentalType,
    pricePerDay,
    durationDays,
    durationHours,
    depositRate,
  });
  const isHourly = rentalType === "horaire";
  const displayUnitPrice = isHourly ? breakdown.unitPrice : breakdown.unitPrice * HOURS_PER_DAY;
  const depositPercent = Math.round(depositRate * 100);
  const hasDynamicAdjustments =
    Boolean(dynamicBreakdown?.dynamicEnabled) &&
    (dynamicBreakdown?.adjustments.length ?? 0) > 0;
  const promoLines: PromotionLine[] = isFullBookingQuote(breakdown)
    ? breakdown.promotions.lines.filter((l) => l.kind !== "cashback_info")
    : [];
  const cashbackLine = isFullBookingQuote(breakdown)
    ? breakdown.promotions.lines.find((l) => l.kind === "cashback_info")
    : undefined;

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm max-[380px]:p-3">
      <h4 className="text-sm font-semibold text-zinc-900">{title}</h4>

      <dl className="mt-4 space-y-3 text-sm">
        <RecapRow label="Type de location" value={rentalTypeLabel(rentalType)} />

        <RecapRow
          label={isHourly ? "Tarif à l'heure" : "Tarif par jour"}
          value={formatPrice(displayUnitPrice, currency)}
          hint={isHourly ? "Location horaire" : "Location journalière"}
        />

        <RecapRow label="Durée de location" value={breakdown.durationText} />

        <RecapRow
          label="Sous-total location"
          value={formatPrice(breakdown.rentalSubtotal, currency)}
          hint={
            isHourly
              ? `${breakdown.billableHours} h × ${formatPrice(breakdown.unitPrice, currency)}/h`
              : `${durationDays} j × ${formatPrice(displayUnitPrice, currency)}/jour`
          }
        />

        {isFullBookingQuote(breakdown) && breakdown.vehicleOptions.lines.length > 0 ? (
          <div className="space-y-1 border-t border-zinc-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Options véhicule
            </p>
            {breakdown.vehicleOptions.lines.map((line) => (
              <RecapRow
                key={line.id}
                label={`${line.label}${line.quantity > 1 ? ` ×${line.quantity}` : ""}`}
                value={formatPrice(line.amount, currency)}
                hint={line.unitLabel}
              />
            ))}
          </div>
        ) : null}

        {isFullBookingQuote(breakdown) && breakdown.additionalServices.lines.length > 0 ? (
          <div className="space-y-1 border-t border-zinc-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Services additionnels
            </p>
            {breakdown.additionalServices.lines.map((line) => (
              <RecapRow
                key={line.id}
                label={line.label}
                value={formatPrice(line.amount, currency)}
                hint={line.unitLabel}
              />
            ))}
          </div>
        ) : null}

        {isFullBookingQuote(breakdown) &&
        breakdown.roadsideAssistance.lines.some((l) => !l.included || l.amount > 0) ? (
          <div className="space-y-1 border-t border-zinc-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Assistance routière
            </p>
            {breakdown.roadsideAssistance.lines.map((line) => (
              <RecapRow
                key={line.id}
                label={line.label}
                value={line.included ? "Inclus" : formatPrice(line.amount, currency)}
                hint={line.included ? undefined : line.unitLabel}
              />
            ))}
          </div>
        ) : null}

        {isFullBookingQuote(breakdown) &&
        breakdown.insurance.lines.some((l) => !l.included || l.amount > 0) ? (
          <div className="space-y-1 border-t border-zinc-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Assurances
            </p>
            {breakdown.insurance.lines.map((line) => (
              <RecapRow
                key={line.id}
                label={line.label}
                value={line.included ? "Inclus" : formatPrice(line.amount, currency)}
                hint={line.included ? undefined : line.unitLabel}
              />
            ))}
          </div>
        ) : null}

        {hasDynamicAdjustments && dynamicBreakdown ? (
          <div className="border-t border-zinc-100 pt-3">
            <DynamicPriceBreakdownView
              breakdown={dynamicBreakdown}
              currency={currency}
              compact
            />
          </div>
        ) : null}

        {promoLines.length > 0 ? (
          <div className="space-y-1 border-t border-zinc-100 pt-3">
            {promoLines.map((line) => (
              <RecapRow
                key={line.code}
                label={line.label}
                value={`−${formatPrice(line.amount, currency)}`}
              />
            ))}
          </div>
        ) : null}

        {cashbackLine ? (
          <p className="text-[11px] text-emerald-700">{cashbackLine.label}</p>
        ) : null}

        <div className="border-t border-zinc-100 pt-3">
          <RecapRow
            label={hasDynamicAdjustments || promoLines.length > 0 ? "Total après réductions" : "Total"}
            value={formatPrice(breakdown.total, currency)}
            strong
          />
        </div>

        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
          <RecapRow
            label={`Acompte (${depositPercent} %)`}
            value={formatPrice(breakdown.depositAmount, currency)}
            hint="Montant dû à la réservation"
            strong
          />
        </div>
      </dl>

      <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
        Le solde restant sera réglé au retour du véhicule. L&apos;acompte de {depositPercent} % est
        prélevé lors du paiement sécurisé.
      </p>
    </div>
  );
}
