import type { ManualPaymentInstructions, PaymentMethodId } from "@/lib/payment/types";

export function buildPaymentReference(bookingId: string): string {
  const prefix = process.env.PAYMENT_REFERENCE_PREFIX?.trim() || "GR";
  const suffix = bookingId.slice(-8).toUpperCase();
  return `${prefix}-${suffix}`;
}

export function buildManualInstructions(params: {
  methodId: PaymentMethodId;
  reference: string;
  amount: number;
  currency: string;
}): ManualPaymentInstructions {
  const { methodId, reference, amount, currency } = params;
  const amountLabel =
    currency === "XOF" || currency === "XAF"
      ? `${amount.toLocaleString("fr-FR")} FCFA`
      : `${amount.toLocaleString("fr-FR")} ${currency}`;

  if (methodId === "bank_transfer") {
    const iban = process.env.PAYMENT_BANK_IBAN?.trim() || "FR76 3000 6000 0112 3456 7890 189";
    const bic = process.env.PAYMENT_BANK_BIC?.trim() || "AGRIFRPP";
    const holder = process.env.PAYMENT_BANK_ACCOUNT_NAME?.trim() || "GoRide SAS";
    return {
      title: "Virement bancaire",
      reference,
      amount,
      currency,
      lines: [
        `Montant de l'acompte : ${amountLabel}`,
        `Bénéficiaire : ${holder}`,
        `IBAN : ${iban}`,
        `BIC : ${bic}`,
        `Référence obligatoire : ${reference}`,
        "Votre réservation sera confirmée dès réception du virement (1 à 2 jours ouvrés).",
      ],
    };
  }

  if (methodId === "crypto_btc") {
    const address =
      process.env.PAYMENT_CRYPTO_BTC_ADDRESS?.trim() || "bc1qgoride-demo-receive-address";
    return {
      title: "Paiement Bitcoin",
      reference,
      amount,
      currency,
      lines: [
        `Montant indicatif : ${amountLabel} (converti au taux du jour)`,
        `Adresse BTC : ${address}`,
        `Mémo / référence : ${reference}`,
        "Envoyez uniquement du BTC sur ce réseau. Validation sous 24 h après 1 confirmation.",
      ],
    };
  }

  if (methodId === "wave_ci") {
    const phone =
      process.env.PAYMENT_WAVE_CI_MERCHANT_PHONE?.trim() || "+225 07 00 00 00 00";
    return {
      title: "Paiement Wave",
      reference,
      amount,
      currency,
      lines: [
        `Montant de l'acompte : ${amountLabel}`,
        `Numéro Wave marchand : ${phone}`,
        `Référence obligatoire : ${reference}`,
        "Ouvrez l'application Wave, effectuez le transfert puis indiquez la référence.",
        "Votre réservation sera confirmée après vérification (sous 24 h).",
      ],
    };
  }

  if (methodId === "orange_money_ci") {
    const phone =
      process.env.PAYMENT_ORANGE_MONEY_CI_MERCHANT_PHONE?.trim() || "+225 07 00 00 00";
    const ussd = process.env.PAYMENT_ORANGE_MONEY_CI_USSD?.trim() || "#144*82#";
    return {
      title: "Paiement Orange Money",
      reference,
      amount,
      currency,
      lines: [
        `Montant de l'acompte : ${amountLabel}`,
        `Numéro marchand Orange Money : ${phone}`,
        `Référence obligatoire : ${reference}`,
        `Depuis votre téléphone Orange, composez ${ussd} ou utilisez l'app Orange Money.`,
        "Votre réservation sera confirmée après vérification (sous 24 h).",
      ],
    };
  }

  if (methodId === "crypto_usdc") {
    const address =
      process.env.PAYMENT_CRYPTO_USDC_ADDRESS?.trim() || "0xGoRideDemoUsdcReceiveAddress";
    return {
      title: "Paiement USDC",
      reference,
      amount,
      currency,
      lines: [
        `Montant : ${amountLabel} en USDC`,
        `Réseau : ERC-20`,
        `Adresse : ${address}`,
        `Référence : ${reference}`,
      ],
    };
  }

  return {
    title: "Instructions de paiement",
    reference,
    amount,
    currency,
    lines: [`Référence : ${reference}`, `Montant : ${amountLabel}`],
  };
}
