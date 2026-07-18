import { NextResponse } from "next/server";

/**
 * Ancienne route de seed via HTTP (exec) — supprimée pour la sécurité.
 * Utiliser en local : `npm run db:seed`
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Non disponible. En développement, exécutez la commande : npm run db:seed",
    },
    { status: 410 },
  );
}
