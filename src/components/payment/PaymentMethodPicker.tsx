"use client";

import { useEffect, useState } from "react";
import type { PaymentMethodDefinition, PaymentMethodId } from "@/lib/payment/types";
import {
  isLogoOnlyPaymentMethod,
  paymentLogoBrand,
  paymentLogoImageSrc,
} from "@/lib/payment/logo-methods";
import { CardBrandMark } from "@/components/payment/CardBrandMark";

type PaymentMethodsResponse = {
  groups: {
    key: string;
    title: string;
    methods: PaymentMethodDefinition[];
  }[];
  stripeConfigured: boolean;
  waveConfigured?: boolean;
  orangeMoneyConfigured?: boolean;
};

type PaymentMethodPickerProps = {
  value: PaymentMethodId;
  onChange: (id: PaymentMethodId) => void;
  disabled?: boolean;
};

function logoPickerClass(method: PaymentMethodDefinition, selected: boolean): string {
  const brand = paymentLogoBrand(method);
  return `payment-wallet-logo payment-wallet-logo--${brand}${
    selected ? " payment-wallet-logo--selected" : ""
  }`;
}

export function PaymentMethodPicker({ value, onChange, disabled }: PaymentMethodPickerProps) {
  const [groups, setGroups] = useState<PaymentMethodsResponse["groups"]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/payment/methods", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((data: PaymentMethodsResponse) => {
        setGroups(data?.groups ?? []);
        setLoadError(null);
      })
      .catch(() => {
        setGroups([]);
        setLoadError("Impossible de charger les moyens de paiement.");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (loading || groups.length === 0) return;
    const exists = groups.some((g) => g.methods.some((m) => m.id === value));
    if (exists) return;
    const first = groups[0]?.methods[0]?.id;
    if (first && first !== value) onChange(first as PaymentMethodId);
  }, [groups, loading, onChange, value]);

  if (loading) {
    return (
      <p className="payment-method-picker__loading text-sm text-zinc-500" aria-busy="true">
        Chargement des moyens de paiement…
      </p>
    );
  }

  if (loadError || groups.length === 0) {
    return (
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        {loadError ?? "Aucun moyen de paiement n'est configuré. Contactez le support."}
      </p>
    );
  }

  const checkoutMethods =
    groups.find((g) => g.key === "checkout")?.methods ??
    groups.flatMap((g) => g.methods).filter(isLogoOnlyPaymentMethod);

  return (
    <div className="payment-method-picker">
      <fieldset disabled={disabled} className="payment-method-picker__group payment-method-picker__group--checkout">
        <legend className="sr-only">Moyens de paiement</legend>
        <div className="payment-method-picker__logo-row">
          {checkoutMethods.map((method) => {
            const selected = value === method.id;
            const brand = paymentLogoBrand(method);
            const imageSrc = paymentLogoImageSrc(brand);

            return (
              <label
                key={method.id}
                className={`${logoPickerClass(method, selected)} ${
                  disabled ? "pointer-events-none opacity-60" : ""
                }`}
                aria-label={method.label}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  className="sr-only"
                  checked={selected}
                  onChange={() => onChange(method.id)}
                />
                <span className="payment-wallet-logo__disc">
                  {imageSrc ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={imageSrc} alt={method.label} />
                  ) : (
                    <CardBrandMark brand={brand as "visa" | "mastercard"} />
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
