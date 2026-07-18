import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveConfiguredSiteUrl } from "@/lib/site-url";
import {
  getProductionSecurityIssues,
  isProduction,
  validateProductionSecurityEnv,
} from "@/lib/security/production-config";

export async function GET() {
  const security = validateProductionSecurityEnv();

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { status: "error", code: "NO_DATABASE_URL", security },
      { status: 503 },
    );
  }

  if (!security.ok) {
    return NextResponse.json(
      {
        status: "error",
        code: "CONFIG_INVALID",
        issues: security.issues,
      },
      { status: 503 },
    );
  }

  try {
    await prisma.vehicle.findFirst({ select: { id: true } });
    if (isProduction()) {
      return NextResponse.json({ status: "ok" });
    }
    return NextResponse.json({
      status: "ok",
      checks: {
        databaseUrl: true,
        authSecret: Boolean(process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 32),
        siteUrl: Boolean(resolveConfiguredSiteUrl()),
        securityIssues: getProductionSecurityIssues(),
      },
    });
  } catch (error) {
    console.error("[health]", error);
    return NextResponse.json({ status: "error", code: "DATABASE_UNREACHABLE" }, { status: 503 });
  }
}
