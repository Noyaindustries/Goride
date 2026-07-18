import { NextResponse } from "next/server";

export function isAccessDeniedError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.message.includes("Authentification requise") ||
    error.message.includes("Accès administrateur requis") ||
    error.message.includes("Accès chauffeur requis")
  );
}

export function authErrorResponse(error: unknown): NextResponse | null {
  if (!isAccessDeniedError(error)) return null;

  const isUnauthenticated =
    error instanceof Error && error.message.includes("Authentification requise");

  return NextResponse.json(
    { error: isUnauthenticated ? "Authentification requise" : "Accès refusé" },
    { status: isUnauthenticated ? 401 : 403 },
  );
}
