import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser, requireCurrentUser } from "@/lib/auth";
import { generateSupportChatReply } from "@/lib/customer-support/chatbot";
import {
  getSupportMeta,
  isCustomerSupportEnabled,
} from "@/lib/customer-support/config";
import type { ChatMessage } from "@/lib/customer-support/types";
import { persistSupportExchange } from "@/lib/inbox/support-threads";
import { prismaErrorResponse } from "@/lib/api-handler";
import { sanitizeSupportChatBody } from "@/lib/security/support-chat-limits";
import { isSupportChatPublic } from "@/lib/security/production-config";

export async function POST(request: NextRequest) {
  if (!isCustomerSupportEnabled()) {
    return NextResponse.json({ error: "Support indisponible." }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const parsed = sanitizeSupportChatBody(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  const { locale, messages, mode, threadId } = parsed.data;

  const meta = await getSupportMeta();
  if (mode === "live_queue" && !meta.liveChatEnabled) {
    return NextResponse.json({ error: "Chat live indisponible." }, { status: 400 });
  }

  let user;
  try {
    user = isSupportChatPublic() ? await getCurrentUser() : await requireCurrentUser();
  } catch {
    return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
  }

  const lastUser = [...messages].reverse().find((m) => m.role === "user");

  const { reply, source } = await generateSupportChatReply({
    locale,
    messages,
    mode,
  });

  try {
    const userMessage: ChatMessage = lastUser ?? {
      role: "user",
      content: mode === "live_queue" ? "(demande conseiller)" : "",
      at: new Date().toISOString(),
    };

    const { threadId: savedThreadId } = await persistSupportExchange({
      threadId,
      userId: user?.id ?? null,
      locale,
      mode,
      userMessage,
      assistantReply: reply,
      replySource: source,
    });

    return NextResponse.json({
      reply,
      source,
      threadId: savedThreadId,
      userId: user?.id ?? null,
    });
  } catch (error) {
    return prismaErrorResponse(error, "api/support/chat");
  }
}
