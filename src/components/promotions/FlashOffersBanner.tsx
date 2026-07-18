"use client";

import { useEffect, useState } from "react";

type FlashOffer = {
  id: string;
  code: string;
  title: string;
  description: string | null;
  discountType: string;
  discountValue: number;
  flashEndsAt: string | null;
};

export function FlashOffersBanner() {
  const [offers, setOffers] = useState<FlashOffer[]>([]);

  useEffect(() => {
    void fetch("/api/promotions/flash")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setOffers(data?.offers ?? []))
      .catch(() => setOffers([]));
  }, []);

  if (offers.length === 0) return null;

  return (
    <section
      className="mx-auto max-w-6xl px-3 py-3 sm:px-6 sm:py-4"
      aria-label="Offres flash"
    >
      <div className="flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 sm:gap-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {offers.map((offer) => (
          <article
            key={offer.id}
            className="w-[min(100%,calc(100vw-1.5rem))] min-w-[min(100%,calc(100vw-1.5rem))] shrink-0 snap-center rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 p-3.5 shadow-sm sm:min-w-[220px] sm:w-auto sm:snap-align-none sm:p-4"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
              Offre flash
            </p>
            <h3 className="mt-1 font-semibold text-zinc-900">{offer.title}</h3>
            {offer.description ? (
              <p className="mt-1 text-xs text-zinc-600">{offer.description}</p>
            ) : null}
            <p className="mt-2 font-mono text-sm font-bold text-amber-900">{offer.code}</p>
            <p className="mt-1 text-xs text-zinc-500">
              {offer.discountType === "percent"
                ? `−${offer.discountValue} %`
                : `−${offer.discountValue.toLocaleString("fr-FR")} FCFA`}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
