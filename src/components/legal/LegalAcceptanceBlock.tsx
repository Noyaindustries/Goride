"use client";

import Link from "next/link";
import { CURRENT_RENTAL_TERMS_VERSION } from "@/lib/legal/versions";

type LegalAcceptanceBlockProps = {
  checked: boolean;
  onChange: (value: boolean) => void;
  showError?: boolean;
  /** Variante réservation (CGL) ou inscription (CGU + confidentialité) */
  variant?: "rental" | "signup";
};

export function LegalAcceptanceBlock({
  checked,
  onChange,
  showError = false,
  variant = "rental",
}: LegalAcceptanceBlockProps) {
  const id = variant === "signup" ? "accept-signup-terms" : "accept-rental-terms";

  return (
    <div className={showError && !checked ? "legal-accept legal-accept--error" : "legal-accept"}>
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-invalid={showError && !checked}
      />
      <label htmlFor={id}>
        {variant === "signup" ? (
          <>
            J&apos;accepte les{" "}
            <Link href="/legal/conditions-utilisation" target="_blank" rel="noopener noreferrer">
              Conditions Générales d&apos;Utilisation
            </Link>
            , la{" "}
            <Link href="/legal/politique-confidentialite" target="_blank" rel="noopener noreferrer">
              Politique de confidentialité
            </Link>{" "}
            et la{" "}
            <Link href="/legal/politique-cookies" target="_blank" rel="noopener noreferrer">
              Politique de cookies
            </Link>
            .
          </>
        ) : (
          <>
            J&apos;ai lu et j&apos;accepte les{" "}
            <Link href="/legal/conditions-location" target="_blank" rel="noopener noreferrer">
              Conditions Générales de Location
            </Link>
            , la{" "}
            <Link href="/legal/politique-annulation" target="_blank" rel="noopener noreferrer">
              Politique d&apos;annulation
            </Link>
            , la{" "}
            <Link href="/legal/politique-assurance" target="_blank" rel="noopener noreferrer">
              Politique d&apos;assurance
            </Link>{" "}
            et la{" "}
            <Link href="/legal/politique-paiement" target="_blank" rel="noopener noreferrer">
              Politique de paiement
            </Link>{" "}
            (version {CURRENT_RENTAL_TERMS_VERSION}). Je confirme que les prix TTC et la caution
            indiqués sur le devis m&apos;ont été communiqués.
          </>
        )}
      </label>
    </div>
  );
}
