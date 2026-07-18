import { SupportThreadStatus } from "@prisma/client";
import type { ChatMessage } from "@/lib/customer-support/types";
import { prisma } from "@/lib/prisma";

export async function persistSupportExchange(params: {
  threadId?: string;
  userId?: string | null;
  locale: string;
  mode: "ai" | "live_queue";
  userMessage: ChatMessage;
  assistantReply: string;
  replySource: string;
}): Promise<{ threadId: string }> {
  const status =
    params.mode === "live_queue"
      ? SupportThreadStatus.human_requested
      : SupportThreadStatus.open;

  let threadId = params.threadId;
  if (threadId) {
    const existing = await prisma.supportThread.findUnique({ where: { id: threadId } });
    if (!existing) threadId = undefined;
  }

  if (!threadId) {
    const thread = await prisma.supportThread.create({
      data: {
        userId: params.userId ?? null,
        locale: params.locale,
        mode: params.mode,
        status,
      },
    });
    threadId = thread.id;
  } else {
    await prisma.supportThread.update({
      where: { id: threadId },
      data: {
        mode: params.mode,
        status,
        locale: params.locale,
        ...(params.userId ? { userId: params.userId } : {}),
      },
    });
  }

  await prisma.supportMessage.createMany({
    data: [
      {
        threadId,
        role: params.userMessage.role,
        content: params.userMessage.content,
      },
      {
        threadId,
        role: "assistant",
        content: params.assistantReply,
        source: params.replySource,
      },
    ],
  });

  return { threadId };
}

export function isSupportThreadStatus(v: string): v is SupportThreadStatus {
  return v === "open" || v === "human_requested" || v === "resolved";
}
