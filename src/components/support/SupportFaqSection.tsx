"use client";

import { useEffect, useState } from "react";
import type { FaqHit, SupportLocale } from "@/lib/customer-support/types";
import { FAQ_CATEGORY_LABELS } from "@/lib/customer-support/ui-labels";
import { getUiCopy } from "@/lib/customer-support/ui-labels";

type SupportFaqSectionProps = {
  locale: SupportLocale;
};

export function SupportFaqSection({ locale }: SupportFaqSectionProps) {
  const copy = getUiCopy(locale);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<FaqHit[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setLoading(true);
      fetch(`/api/support?locale=${locale}&q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((data: { faq?: FaqHit[] }) => {
          setItems(data.faq ?? []);
          setLoading(false);
        })
        .catch(() => setLoading(false));
    }, 200);
    return () => window.clearTimeout(id);
  }, [locale, query]);

  return (
    <div className="space-y-4">
      <label className="block">
        <span className="sr-only">{copy.faqSearch}</span>
        <div className="relative">
          <i
            className="fas fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.faqSearch}
            className="w-full rounded-xl border border-zinc-200 py-3 pl-10 pr-4 text-sm"
          />
        </div>
      </label>

      {loading ? (
        <p className="text-sm text-zinc-500">
          <i className="fas fa-spinner fa-spin mr-2" aria-hidden />
          …
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-zinc-500">{copy.faqEmpty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => {
            const open = openId === item.id;
            const catLabel =
              FAQ_CATEGORY_LABELS[item.categoryId]?.[locale] ?? item.categoryId;
            return (
              <li key={item.id} className="rounded-xl border border-zinc-200 bg-white">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : item.id)}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left"
                >
                  <span>
                    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                      {catLabel}
                    </span>
                    <span className="font-medium text-zinc-900">{item.question}</span>
                  </span>
                  <i
                    className={`fas fa-chevron-down mt-1 shrink-0 text-zinc-400 transition ${
                      open ? "rotate-180" : ""
                    }`}
                    aria-hidden
                  />
                </button>
                {open ? (
                  <div className="border-t border-zinc-100 px-4 pb-4 pt-2 text-sm text-zinc-600">
                    {item.answer}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
