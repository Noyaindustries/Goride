"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SupportMeta } from "@/lib/customer-support/types";
import type { SupportLocale } from "@/lib/customer-support/types";
import { getUiCopy } from "@/lib/customer-support/ui-labels";
import { SupportChatPanel } from "@/components/support/SupportChatPanel";
import { SupportFaqSection } from "@/components/support/SupportFaqSection";
import { SupportLocaleSwitcher } from "@/components/support/SupportLocaleSwitcher";
import { SupportPhoneCard } from "@/components/support/SupportPhoneCard";

const LOCALE_STORAGE_KEY = "goride_support_locale";

type Tab = "faq" | "chat" | "phone";

export function SupportHubContent() {
  const [meta, setMeta] = useState<SupportMeta | null>(null);
  const [locale, setLocale] = useState<SupportLocale>("fr");
  const [tab, setTab] = useState<Tab>("faq");

  useEffect(() => {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY) as SupportLocale | null;
    if (stored === "en" || stored === "es" || stored === "fr") {
      setLocale(stored);
    }
    const tabParam = new URLSearchParams(window.location.search).get("tab");
    if (tabParam === "chat" || tabParam === "phone" || tabParam === "faq") {
      setTab(tabParam);
    }
    fetch("/api/support")
      .then((r) => r.json())
      .then((data: { meta?: SupportMeta; locale?: SupportLocale }) => {
        if (data.meta) setMeta(data.meta);
      })
      .catch(() => undefined);
  }, []);

  function changeLocale(loc: SupportLocale) {
    setLocale(loc);
    localStorage.setItem(LOCALE_STORAGE_KEY, loc);
  }

  if (!meta?.enabled) {
    return (
      <div className="site-page-shell py-16 text-center">
        <p className="text-zinc-600">Le support client est temporairement indisponible.</p>
        <Link href="/" className="mt-4 inline-block text-emerald-700 underline">
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  }

  const copy = getUiCopy(locale);

  const tabs: { id: Tab; label: string; icon: string }[] = [
    { id: "faq", label: copy.tabFaq, icon: "fa-circle-question" },
    { id: "chat", label: copy.tabChat, icon: "fa-comments" },
    { id: "phone", label: copy.tabPhone, icon: "fa-phone" },
  ];

  return (
    <div className="site-page">
      <section className="site-page-hero">
        <div className="site-page-shell">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="site-page-label">{copy.channelsTitle}</p>
              <h1 className="site-page-title">{copy.hubTitle}</h1>
              <p className="site-page-lead">{copy.hubLead}</p>
            </div>
            <SupportLocaleSwitcher
              locale={locale}
              locales={meta.locales}
              onChange={changeLocale}
            />
          </div>
        </div>
      </section>

      <section className="site-page-section">
        <div className="site-page-shell max-w-3xl">
          <div className="support-hub-tabs mb-6 flex gap-1 rounded-xl border border-zinc-200 bg-zinc-50 p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`support-hub-tab flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-semibold transition sm:gap-2 ${
                  tab === t.id
                    ? "bg-white text-emerald-800 shadow-sm"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                <i className={`fas ${t.icon} shrink-0`} aria-hidden />
                <span className="truncate">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="support-hub-panel overflow-hidden rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-5 md:p-6">
            {tab === "faq" ? <SupportFaqSection locale={locale} /> : null}
            {tab === "chat" ? (
              <SupportChatPanel
                meta={meta}
                locale={locale}
                onLocaleChange={changeLocale}
              />
            ) : null}
            {tab === "phone" ? <SupportPhoneCard meta={meta} locale={locale} /> : null}
          </div>

          <p className="mt-6 text-center text-xs text-zinc-500">{copy.multilingueNote}</p>
        </div>
      </section>
    </div>
  );
}
