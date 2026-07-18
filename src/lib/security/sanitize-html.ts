import DOMPurify from "isomorphic-dompurify";

/** HTML affiché côté client (facture, contrat) : retire scripts et contenus dangereux. */
export function sanitizeTrustedRichHtml(html: string): string {
  if (!html || typeof html !== "string") return "";
  return DOMPurify.sanitize(html, { USE_PROFILES: { html: true } });
}
