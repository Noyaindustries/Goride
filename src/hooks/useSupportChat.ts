"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  clearChatMessages,
  loadChatMessages,
  loadChatThreadId,
  saveChatMessages,
  saveChatThreadId,
} from "@/lib/customer-support/chat-storage";
import { getUiCopy } from "@/lib/customer-support/ui-labels";
import type { ChatMessage, SupportLocale } from "@/lib/customer-support/types";

export type SupportChatMode = "ai" | "live_queue";

function buildWelcomeMessage(locale: SupportLocale): ChatMessage {
  const copy = getUiCopy(locale);
  return {
    role: "assistant",
    content: copy.chatWelcome,
    at: new Date().toISOString(),
  };
}

type UseSupportChatOptions = {
  locale: SupportLocale;
  /** When false, history is not read/written (e.g. SSR). */
  persist?: boolean;
};

export function useSupportChat({ locale, persist = true }: UseSupportChatOptions) {
  const copy = getUiCopy(locale);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<SupportChatMode>("ai");
  const [hydrated, setHydrated] = useState(false);
  const localeRef = useRef(locale);
  const threadIdRef = useRef<string | null>(null);

  useEffect(() => {
    localeRef.current = locale;
    if (!persist) {
      setMessages([buildWelcomeMessage(locale)]);
      setHydrated(true);
      return;
    }
    const stored = loadChatMessages(locale);
    threadIdRef.current = loadChatThreadId(locale);
    setMessages(stored?.length ? stored : [buildWelcomeMessage(locale)]);
    setMode("ai");
    setHydrated(true);
  }, [locale, persist]);

  useEffect(() => {
    if (!persist || !hydrated) return;
    saveChatMessages(locale, messages);
  }, [messages, locale, persist, hydrated]);

  const send = useCallback(
    async (userText: string, nextMode: SupportChatMode = mode) => {
      const trimmed = userText.trim();
      if (!trimmed && nextMode === "ai") return;

      const userMsg: ChatMessage = {
        role: "user",
        content: trimmed || copy.chatHandoff,
        at: new Date().toISOString(),
      };
      const nextMessages = [...messages, userMsg];
      setMessages(nextMessages);
      setInput("");
      setBusy(true);

      try {
        const res = await fetch("/api/support/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            locale: localeRef.current,
            messages: nextMessages,
            mode: nextMode,
            threadId: threadIdRef.current ?? undefined,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          reply?: string;
          threadId?: string;
        };
        if (!res.ok) throw new Error(data.error ?? copy.chatError);
        if (data.threadId) {
          threadIdRef.current = data.threadId;
          saveChatThreadId(localeRef.current, data.threadId);
        }
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: data.reply ?? "",
            at: new Date().toISOString(),
          },
        ]);
        if (nextMode === "live_queue") setMode("live_queue");
      } catch (e) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: e instanceof Error ? e.message : copy.chatError,
            at: new Date().toISOString(),
          },
        ]);
      } finally {
        setBusy(false);
      }
    },
    [messages, mode, copy.chatHandoff, copy.chatError],
  );

  const requestHuman = useCallback(() => {
    void send("", "live_queue");
  }, [send]);

  const resetConversation = useCallback(() => {
    clearChatMessages(locale);
    threadIdRef.current = null;
    setMessages([buildWelcomeMessage(locale)]);
    setMode("ai");
    setInput("");
  }, [locale]);

  const showSuggestions =
    hydrated &&
    !busy &&
    mode === "ai" &&
    messages.length <= 1 &&
    messages.every((m) => m.role === "assistant");

  return {
    copy,
    messages,
    input,
    setInput,
    busy,
    mode,
    hydrated,
    send,
    requestHuman,
    resetConversation,
    showSuggestions,
  };
}
