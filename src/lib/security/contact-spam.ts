/** Champ honeypot : doit rester vide (bots le remplissent souvent). */
export function isContactHoneypotTriggered(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const raw = body as Record<string, unknown>;
  const trap =
    typeof raw.website === "string"
      ? raw.website
      : typeof raw.companyUrl === "string"
        ? raw.companyUrl
        : "";
  return trap.trim().length > 0;
}
