import { FraudRiskLevel, type Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/security/audit";
import { createSecurityAlert } from "@/lib/security/alerts";

export type FraudContext = {
  userId?: string;
  email?: string;
  ipAddress?: string;
  userAgent?: string;
  action: "login" | "register" | "booking" | "payment";
  amount?: number;
  metadata?: Record<string, unknown>;
};

export type FraudResult = {
  riskScore: number;
  riskLevel: FraudRiskLevel;
  signals: string[];
  blocked: boolean;
};

function scoreToLevel(score: number): FraudRiskLevel {
  if (score >= 0.85) return FraudRiskLevel.blocked;
  if (score >= 0.65) return FraudRiskLevel.high;
  if (score >= 0.4) return FraudRiskLevel.medium;
  return FraudRiskLevel.low;
}

export async function assessFraudRisk(ctx: FraudContext): Promise<FraudResult> {
  const signals: string[] = [];
  let score = 0;

  if (ctx.ipAddress) {
    const recentFails = await prisma.auditLog.count({
      where: {
        ipAddress: ctx.ipAddress,
        action: "login_failed",
        createdAt: { gte: new Date(Date.now() - 60 * 60 * 1000) },
      },
    });
    if (recentFails >= 5) {
      signals.push("multiple_failed_logins_same_ip");
      score += 0.35;
    }
    if (recentFails >= 12) {
      signals.push("brute_force_ip");
      score += 0.45;
    }
  }

  if (ctx.userId && ctx.action === "booking" && ctx.amount && ctx.amount > 500_000) {
    signals.push("high_value_booking");
    score += 0.2;
  }

  if (ctx.userAgent?.toLowerCase().includes("bot") || ctx.userAgent?.toLowerCase().includes("curl")) {
    signals.push("suspicious_user_agent");
    score += 0.25;
  }

  if (ctx.userId) {
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentBookings = await prisma.booking.count({
      where: { userId: ctx.userId, createdAt: { gte: hourAgo } },
    });
    if (recentBookings >= 3) {
      signals.push("booking_velocity");
      score += 0.3;
    }
  }

  if (process.env.OPENAI_API_KEY && signals.length > 0) {
    try {
      const aiScore = await fraudAiReview(ctx, signals);
      score = Math.min(1, (score + aiScore) / 2);
      signals.push("ai_review_applied");
    } catch {
      /* garde le score heuristique */
    }
  }

  score = Math.min(1, Math.max(0, score));
  const riskLevel = scoreToLevel(score);
  const blocked = riskLevel === FraudRiskLevel.blocked;

  await prisma.fraudAssessment.create({
    data: {
      userId: ctx.userId,
      riskScore: score,
      riskLevel,
      signals: signals as Prisma.InputJsonValue,
      blocked,
      context: ctx.action,
    },
  });

  if (riskLevel === FraudRiskLevel.high || blocked) {
    await createSecurityAlert({
      userId: ctx.userId,
      type: "fraud",
      severity: blocked ? "critical" : "high",
      title: "Activité suspecte détectée",
      message: `Score de risque ${Math.round(score * 100)}% — ${signals.join(", ")}`,
      metadata: { action: ctx.action, signals },
    });
    await writeAuditLog({
      userId: ctx.userId,
      actorEmail: ctx.email,
      action: "fraud_detected",
      ipAddress: ctx.ipAddress,
      metadata: { score, signals, blocked },
      success: !blocked,
    });
  }

  return { riskScore: score, riskLevel, signals, blocked };
}

async function fraudAiReview(ctx: FraudContext, signals: string[]): Promise<number> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: `Évalue le risque fraude 0-1 pour action=${ctx.action}, signaux=${signals.join(",")}. JSON: {"riskScore":number}`,
        },
      ],
      max_tokens: 60,
    }),
  });
  if (!res.ok) return 0;
  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const parsed = JSON.parse(json.choices?.[0]?.message?.content ?? "{}") as { riskScore?: number };
  return typeof parsed.riskScore === "number" ? parsed.riskScore : 0;
}
