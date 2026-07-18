"use client";

import { useEffect, useState } from "react";
import { LOYALTY_CONFIG } from "@/lib/promotions/config";
import { toast } from "@/lib/toast";

type PromotionCheckoutFieldsProps = {
  bookingSubtotal: number;
  promoCode: string;
  onPromoCodeChange: (code: string) => void;
  pointsToRedeem: number;
  onPointsToRedeemChange: (points: number) => void;
  disabled?: boolean;
};

export function PromotionCheckoutFields({
  bookingSubtotal,
  promoCode,
  onPromoCodeChange,
  pointsToRedeem,
  onPointsToRedeemChange,
  disabled,
}: PromotionCheckoutFieldsProps) {
  const [balance, setBalance] = useState(0);
  const [maxRedeem, setMaxRedeem] = useState(0);
  const [promoStatus, setPromoStatus] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (bookingSubtotal <= 0) return;
    void fetch("/api/promotions/loyalty", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingTotal: bookingSubtotal }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setBalance(data.balance ?? 0);
          setMaxRedeem(data.maxRedeemable ?? 0);
        }
      })
      .catch(() => undefined);
  }, [bookingSubtotal]);

  async function validatePromo() {
    if (!promoCode.trim()) return;
    setChecking(true);
    setPromoStatus(null);
    try {
      const res = await fetch("/api/promotions/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCode.trim(), bookingTotal: bookingSubtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        const label = `✓ ${data.promo.label}`;
        setPromoStatus(label);
        toast.success(`Code promo appliqué : ${data.promo.label}`);
      } else {
        const msg = data.error ?? "Code invalide";
        setPromoStatus(msg);
        toast.error(msg);
      }
    } catch {
      setPromoStatus("Vérification impossible");
      toast.error("Vérification du code promo impossible.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-violet-800">
        Promotions &amp; fidélité
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={promoCode}
          onChange={(e) => onPromoCodeChange(e.target.value.toUpperCase())}
          placeholder="Code promo"
          disabled={disabled}
          className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm uppercase"
        />
        <button
          type="button"
          disabled={disabled || checking || !promoCode.trim()}
          onClick={() => void validatePromo()}
          className="rounded-lg border border-violet-200 bg-white px-4 py-2 text-sm font-medium text-violet-800"
        >
          {checking ? "…" : "Appliquer"}
        </button>
      </div>
      {promoStatus ? (
        <p className={`text-xs ${promoStatus.startsWith("✓") ? "text-emerald-700" : "text-red-700"}`}>
          {promoStatus}
        </p>
      ) : null}

      {balance > 0 ? (
        <label className="block text-sm text-zinc-700">
          <span className="mb-1 flex justify-between font-medium">
            <span>Points fidélité ({balance} pts)</span>
            <span className="text-xs text-zinc-500">
              max. {maxRedeem} pts (−{(maxRedeem * LOYALTY_CONFIG.xofPerPoint).toLocaleString("fr-FR")}{" "}
              FCFA)
            </span>
          </span>
          <input
            type="range"
            min={0}
            max={maxRedeem}
            step={50}
            value={pointsToRedeem}
            disabled={disabled || maxRedeem === 0}
            onChange={(e) => onPointsToRedeemChange(Number(e.target.value))}
            className="w-full accent-violet-600"
          />
        </label>
      ) : (
        <p className="text-xs text-zinc-500">
          Gagnez des points à chaque location payée ({LOYALTY_CONFIG.pointsPerSpendBlock} pts /{" "}
          {LOYALTY_CONFIG.spendBlockXof.toLocaleString("fr-FR")} FCFA).
        </p>
      )}
    </div>
  );
}
