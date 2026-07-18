import { NextResponse } from "next/server";

export function prismaErrorResponse(error: unknown, context: string) {
  console.error(`[${context}]`, error);

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      { error: "DATABASE_URL non configurée sur le serveur." },
      { status: 503 },
    );
  }

  return NextResponse.json(
    { error: "Erreur base de données. Vérifiez la connexion MongoDB Atlas." },
    { status: 500 },
  );
}
