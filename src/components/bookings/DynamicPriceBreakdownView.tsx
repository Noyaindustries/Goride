"use client";

import type { DynamicPriceBreakdown } from "@/lib/pricing/types";
import { formatPrice } from "@/lib/format";

type DynamicPriceBreakdownViewProps = {
  breakdown: DynamicPriceBreakdown;
  currency: string;
  compact?: boolean;
};

export function DynamicPriceBreakdownView({
  breakdown,
  currency,
  compact = false,
}: DynamicPriceBreakdownViewProps) {
  const hasAdjustments = breakdown.dynamicEnabled && breakdown.adjustments.length > 0;

  return (
    <div className={`space-y-2 ${compact ? "text-sm" : ""}`}>
      {breakdown.dynamicEnabled ? (
        <p className="flex flex-wrap items-center gap-2 text-[11px] text-violet-800">
          <span className="rounded-full bg-violet-100 px-2 py-0.5 font-medium">
            Tarif dynamique
          </span>
          {breakdown.seasonLabel ? (
            <span className="text-violet-700">{breakdown.seasonLabel}</span>
          ) : null}
          <span className="text-zinc-500">
            Demande : {breakdown.demandScore} % (
            {breakdown.demandLevel === "high"
              ? "élevée"
              : breakdown.demandLevel === "medium"
                ? "modérée"
                : "faible"}
            )
          </span>
        </p>
      ) : null}

      {hasAdjustments ? (
        <ul className="space-y-1 rounded-lg border border-zinc-100 bg-zinc-50/80 px-3 py-2 text-[11px]">
          <li className="flex justify-between text-zinc-600">
            <span>Location (tarif catalogue)</span>
            <span className="tabular-nums">{formatPrice(breakdown.baseRentalSubtotal, currency)}</span>
          </li>
          {breakdown.adjustments.map((adj) => (
            <li key={adj.code} className="flex justify-between gap-2 text-zinc-700">
              <span>{adj.label}</span>
              <span
                className={`shrink-0 tabular-nums ${
                  adj.amountImpact >= 0 ? "text-amber-800" : "text-emerald-700"
                }`}
              >
                {adj.amountImpact >= 0 ? "+" : ""}
                {formatPrice(adj.amountImpact, currency)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="flex items-baseline justify-between gap-4 border-t border-emerald-100/80 pt-2">
        <span className="font-semibold text-zinc-800">Total estimé</span>
        <span className={`font-bold tabular-nums text-emerald-700 ${compact ? "text-base" : "text-lg"}`}>
          {formatPrice(breakdown.total, currency)}
        </span>
      </div>
    </div>
  );
}
