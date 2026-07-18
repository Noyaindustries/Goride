"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ChatMessageContent } from "@/components/support/ChatMessageContent";
import { SupportLocaleSwitcher } from "@/components/support/SupportLocaleSwitcher";
import { getChatSuggestions } from "@/lib/customer-support/chat-suggestions";
import type { SupportMeta } from "@/lib/customer-support/types";
import type { SupportLocale } from "@/lib/customer-support/types";
import { useSupportChat } from "@/hooks/useSupportChat";

type SupportChatPanelProps = {
  meta: SupportMeta;
  locale: SupportLocale;
  onLocaleChange: (locale: SupportLocale) => void;
  compact?: boolean;
  hideHeader?: boolean;
};

function formatMessageTime(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function SupportChatPanel({
  meta,
  locale,
  onLocaleChange,
  compact,
  hideHeader,
}: SupportChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const {
    copy,
    messages,
    input,
    setInput,
    busy,
    mode,
    send,
    requestHuman,
    resetConversation,
    showSuggestions,
  } = useSupportChat({ locale });

  const suggestions = getChatSuggestions(locale);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  return (
    <div className={`support-chat-panel ${compact ? "support-chat-panel--compact" : ""}`}>
      {!hideHeader ? (
        <div className="support-chat-panel__toolbar">
          <div>
            <p className="support-chat-panel__title">{copy.chatTitle}</p>
            <p className="support-chat-panel__subtitle">{copy.multilingueNote}</p>
          </div>
          <div className="support-chat-panel__toolbar-actions">
            <span
              className={`support-chat-badge ${
                mode === "live_queue" ? "support-chat-badge--live" : "support-chat-badge--ai"
              }`}
            >
              {mode === "live_queue" ? copy.chatLiveBadge : copy.chatAiBadge}
            </span>
            <SupportLocaleSwitcher
              locale={locale}
              locales={meta.locales}
              onChange={onLocaleChange}
              compact
            />
          </div>
        </div>
      ) : (
        <div className="support-chat-panel__toolbar support-chat-panel__toolbar--compact">
          <span
            className={`support-chat-badge ${
              mode === "live_queue" ? "support-chat-badge--live" : "support-chat-badge--ai"
            }`}
          >
            {mode === "live_queue" ? copy.chatLiveBadge : copy.chatAiBadge}
          </span>
          <SupportLocaleSwitcher
            locale={locale}
            locales={meta.locales}
            onChange={onLocaleChange}
            compact
          />
        </div>
      )}

      <div className="support-chat-messages" role="log" aria-live="polite" aria-relevant="additions">
        {messages.map((m, i) => (
          <div
            key={`${m.at ?? i}-${m.role}-${i}`}
            className={`support-chat-row support-chat-row--${m.role}`}
          >
            {m.role === "assistant" ? (
              <span className="support-chat-avatar" aria-hidden>
                <i className="fas fa-car-side" />
              </span>
            ) : null}
            <div className="support-chat-bubble-wrap">
              <div className={`support-chat-bubble support-chat-bubble--${m.role}`}>
                <ChatMessageContent content={m.content} />
              </div>
              {m.at ? (
                <time className="support-chat-time" dateTime={m.at}>
                  {formatMessageTime(m.at)}
                </time>
              ) : null}
            </div>
          </div>
        ))}

        {busy ? (
          <div className="support-chat-row support-chat-row--assistant">
            <span className="support-chat-avatar" aria-hidden>
              <i className="fas fa-car-side" />
            </span>
            <div className="support-chat-typing" aria-live="polite">
              <span className="support-chat-typing__dots" aria-hidden>
                <span />
                <span />
                <span />
              </span>
              <span className="support-chat-typing__label">{copy.chatTyping}</span>
            </div>
          </div>
        ) : null}

        {showSuggestions ? (
          <div className="support-chat-suggestions">
            <p className="support-chat-suggestions__title">{copy.chatSuggestionsTitle}</p>
            <div className="support-chat-suggestions__list">
              {suggestions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="support-chat-suggestion"
                  disabled={busy}
                  onClick={() => void send(s.message)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div ref={bottomRef} />
      </div>

      <form
        className="support-chat-compose"
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={copy.chatPlaceholder}
          disabled={busy}
          className="support-chat-input"
          aria-label={copy.chatPlaceholder}
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="support-chat-send"
          aria-label={copy.chatSend}
        >
          <i className="fas fa-paper-plane" aria-hidden />
        </button>
      </form>

      <div className="support-chat-actions">
        {messages.length > 1 ? (
          <button
            type="button"
            className="support-chat-action support-chat-action--muted"
            disabled={busy}
            onClick={resetConversation}
          >
            <i className="fas fa-rotate-left" aria-hidden />
            {copy.chatClear}
          </button>
        ) : null}

        {meta.liveChatEnabled && mode !== "live_queue" ? (
          <button
            type="button"
            disabled={busy}
            onClick={requestHuman}
            className="support-chat-action support-chat-action--handoff"
          >
            <i className="fas fa-headset" aria-hidden />
            {copy.chatHandoff}
          </button>
        ) : null}
      </div>

      {compact ? (
        <footer className="support-chat-footer">
          <a href={meta.phoneTelUri} className="support-chat-footer__link">
            <i className="fas fa-phone" aria-hidden />
            {copy.chatFooterPhone}
          </a>
          <a href={`mailto:${meta.email}`} className="support-chat-footer__link">
            <i className="fas fa-envelope" aria-hidden />
            {copy.chatFooterEmail}
          </a>
          <Link href="/support" className="support-chat-footer__link">
            <i className="fas fa-circle-question" aria-hidden />
            FAQ
          </Link>
        </footer>
      ) : null}
    </div>
  );
}
