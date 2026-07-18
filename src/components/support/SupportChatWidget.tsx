"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { SupportMeta } from "@/lib/customer-support/types";
import type { SupportLocale } from "@/lib/customer-support/types";
import { getUiCopy } from "@/lib/customer-support/ui-labels";
import { SupportChatPanel } from "@/components/support/SupportChatPanel";

const LOCALE_STORAGE_KEY = "goride_support_locale";

export function SupportChatWidget() {
  const [open, setOpen] = useState(false);
  const [meta, setMeta] = useState<SupportMeta | null>(null);
  const [locale, setLocale] = useState<SupportLocale>("fr");

  useEffect(() => {
    const stored = localStorage.getItem(LOCALE_STORAGE_KEY) as SupportLocale | null;
    if (stored === "en" || stored === "es" || stored === "fr") setLocale(stored);
    fetch("/api/support")
      .then((r) => r.json())
      .then((data: { meta?: SupportMeta }) => {
        if (data.meta?.enabled) setMeta(data.meta);
      })
      .catch(() => undefined);
  }, []);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  if (!meta?.enabled) return null;

  const copy = getUiCopy(locale);

  function changeLocale(loc: SupportLocale) {
    setLocale(loc);
    localStorage.setItem(LOCALE_STORAGE_KEY, loc);
  }

  return (
    <div className="support-chat-root" data-open={open ? "true" : "false"}>
      {open ? (
        <section
          className="support-chat-window"
          role="dialog"
          aria-modal="false"
          aria-label={copy.widgetTitle}
        >
          <header className="support-chat-window__header">
            <div className="support-chat-window__brand">
              <span className="support-chat-window__avatar" aria-hidden>
                <i className="fas fa-car-side" />
              </span>
              <div>
                <p className="support-chat-window__title">{copy.widgetTitle}</p>
                <p className="support-chat-window__status">
                  <span className="support-chat-window__dot" aria-hidden />
                  {copy.chatOnline}
                  {meta.chatAiEnabled ? ` · ${copy.chatAiBadge}` : ""}
                </p>
              </div>
            </div>
            <div className="support-chat-window__header-actions">
              <Link href="/support" className="support-chat-window__icon-btn" title="FAQ">
                <i className="fas fa-circle-question" aria-hidden />
                <span className="sr-only">FAQ</span>
              </Link>
              <button
                type="button"
                className="support-chat-window__icon-btn"
                onClick={close}
                aria-label={copy.widgetClose}
              >
                <i className="fas fa-chevron-down" aria-hidden />
              </button>
            </div>
          </header>
          <SupportChatPanel
            meta={meta}
            locale={locale}
            onLocaleChange={changeLocale}
            compact
            hideHeader
          />
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`support-chat-fab ${open ? "support-chat-fab--open" : ""}`}
        aria-expanded={open}
        aria-controls="goride-support-chat"
        aria-label={open ? copy.widgetClose : copy.chatTitle}
      >
        <span className="support-chat-fab__icon" aria-hidden>
          <i className={`fas ${open ? "fa-times" : "fa-comment-dots"}`} />
        </span>
        {open && copy.widgetClose ? (
          <span className="support-chat-fab__label">{copy.widgetClose}</span>
        ) : null}
      </button>
    </div>
  );
}
