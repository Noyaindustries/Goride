"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  hasCookieConsentDecision,
  writeCookieConsent,
} from "@/lib/cookies/consent-storage";
import { toastOnSuccess } from "@/lib/action-feedback";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    setVisible(!hasCookieConsentDecision());
  }, []);

  async function syncServerConsent(analyticsOn: boolean, marketingOn: boolean) {
    try {
      const res = await fetch("/api/privacy/consent");
      if (res.status === 401) return;
      if (res.ok) {
        await fetch("/api/privacy/consent", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ analytics: analyticsOn, marketing: marketingOn }),
        });
      }
    } catch {
      /* visiteur non connecté */
    }
  }

  function persist(analyticsOn: boolean, marketingOn: boolean) {
    writeCookieConsent({ essential: true, analytics: analyticsOn, marketing: marketingOn });
    void syncServerConsent(analyticsOn, marketingOn);
    toastOnSuccess("Préférences cookies enregistrées.");
    setVisible(false);
  }

  function acceptAll() {
    persist(true, true);
  }

  function rejectOptional() {
    persist(false, false);
  }

  function saveCustom() {
    persist(analytics, marketing);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Consentement cookies"
      className="fixed inset-x-0 bottom-0 z-100 border-t border-zinc-200 bg-white/95 p-4 shadow-[0_-8px_30px_rgba(15,23,42,0.12)] backdrop-blur-md sm:p-6"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        <div>
          <p className="text-sm font-semibold text-zinc-900">Cookies &amp; confidentialité</p>
          <p className="mt-1 text-sm text-zinc-600">
            Nous utilisons des cookies essentiels au fonctionnement du site. Avec votre accord, nous
            activons aussi les cookies analytics et marketing (RGPD / CCPA).{" "}
            <Link href="/legal/politique-cookies" className="font-medium text-amber-700 underline">
              Politique de cookies
            </Link>
            {" · "}
            <Link href="/legal/politique-confidentialite" className="font-medium text-amber-700 underline">
              Confidentialité
            </Link>
          </p>
        </div>

        {showDetails ? (
          <div className="space-y-2 rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-sm">
            <p className="flex items-center gap-2 text-zinc-500">
              <input
                type="checkbox"
                checked
                disabled
                readOnly
                aria-label="Cookies essentiels"
              />{" "}
              Essentiels (toujours actifs)
            </p>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
              />
              Analytics (mesure d&apos;audience)
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={marketing}
                onChange={(e) => setMarketing(e.target.checked)}
              />
              Marketing
            </label>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={acceptAll}
            className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Tout accepter
          </button>
          <button
            type="button"
            onClick={rejectOptional}
            className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Refuser le non-essentiel
          </button>
          <button
            type="button"
            onClick={() => (showDetails ? saveCustom() : setShowDetails(true))}
            className="rounded-xl border border-zinc-200 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            {showDetails ? "Enregistrer mes choix" : "Personnaliser"}
          </button>
        </div>
      </div>
    </div>
  );
}
