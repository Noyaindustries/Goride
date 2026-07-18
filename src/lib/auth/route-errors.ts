import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";

function isMongoTransactionError(message: string): boolean {
  return /transaction|replica set|ReplicaSet/i.test(message);
}

function isDatabaseConnectionError(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2010") return true;
    const raw = error.meta?.message;
    const meta = typeof raw === "string" ? raw : "";
    if (/server monitor timeout|MongoNetworkError|timed out/i.test(meta)) return true;
  }
  const message = error instanceof Error ? error.message : "";
  return /server monitor timeout|MongoNetworkError|ECONNREFUSED|timed out/i.test(message);
}

/** Réponses HTTP cohérentes pour les routes auth (inscription, connexion, session). */
export function authRouteErrorResponse(
  error: unknown,
  logLabel: string,
  fallbackMessage: string,
): NextResponse {
  console.error(`[${logLabel}]`, error);

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      return NextResponse.json(
        { error: "Un compte existe déjà avec ces informations." },
        { status: 409 },
      );
    }
  }

  const message = error instanceof Error ? error.message : "";
  if (message.includes("AUTH_SECRET")) {
    return NextResponse.json(
      { error: "Configuration serveur incomplète (AUTH_SECRET). Contactez le support." },
      { status: 503 },
    );
  }
  if (isMongoTransactionError(message)) {
    return NextResponse.json(
      {
        error:
          "Base de données : activez un cluster MongoDB Atlas en replica set (M10+ ou M0 récent), puis réessayez.",
      },
      { status: 503 },
    );
  }
  if (isDatabaseConnectionError(error)) {
    return NextResponse.json(
      {
        error:
          "Base de données temporairement injoignable. Vérifiez MongoDB Atlas (cluster actif, IP autorisée) puis réessayez.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
