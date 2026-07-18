import { resolveConfiguredSiteUrl } from "@/lib/site-url";

const isProd = process.env.NODE_ENV === "production";

export function isProduction(): boolean {
  return isProd;
}

/** SSO « email=demo » : uniquement hors prod ou si SSO_DEMO_ENABLED=true. */
export function isSsoDemoAllowed(): boolean {
  if (isProd) {
    return process.env.SSO_DEMO_ENABLED === "true";
  }
  if (process.env.SSO_DEMO_ENABLED === "false") return false;
  return true;
}

/** Emails autorisés en mode SSO démo (liste blanche). Vide = tous les comptes existants (dev seulement). */
export function ssoDemoAllowedEmails(): Set<string> | null {
  const raw = process.env.SSO_DEMO_ALLOWED_EMAILS?.trim();
  if (!raw) return isProd ? new Set() : null;
  return new Set(
    raw
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isSsoDemoEmailAllowed(email: string): boolean {
  const allowed = ssoDemoAllowedEmails();
  if (allowed === null) return true;
  return allowed.has(email.trim().toLowerCase());
}

/** Chat support sans compte : désactivé en prod sauf override. */
export function isSupportChatPublic(): boolean {
  if (process.env.SUPPORT_CHAT_PUBLIC === "true") return true;
  if (process.env.SUPPORT_CHAT_PUBLIC === "false") return false;
  return !isProd;
}

/** Recherche par image sans compte */
export function isSearchImagePublic(): boolean {
  if (process.env.SEARCH_IMAGE_PUBLIC === "true") return true;
  if (process.env.SEARCH_IMAGE_PUBLIC === "false") return false;
  return !isProd;
}

export type ProductionSecurityGate = {
  ok: boolean;
  issues: string[];
};

export function getProductionSecurityIssues(): string[] {
  if (!isProd) return [];

  const issues: string[] = [];

  const auth = process.env.AUTH_SECRET?.trim();
  if (!auth || auth.length < 32) {
    issues.push("AUTH_SECRET manquant ou < 32 caractères");
  }
  if (auth === "goride-oauth-state" || /^(change-?me|secret|test)$/i.test(auth ?? "")) {
    issues.push("AUTH_SECRET trop faible");
  }

  const stripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());
  if (stripeConfigured) {
    const webhook = process.env.PAYMENT_WEBHOOK_SECRET?.trim();
    if (!webhook || webhook.length < 32) {
      issues.push("PAYMENT_WEBHOOK_SECRET manquant ou < 32 caractères (requis avec Stripe)");
    }
  }

  if (!resolveConfiguredSiteUrl()) {
    issues.push("SITE_URL manquant (ou VERCEL_URL absent)");
  }

  const enc = process.env.ENCRYPTION_KEY?.trim();
  if (!enc || enc.length < 32) {
    issues.push("ENCRYPTION_KEY manquant ou < 32 caractères");
  }

  if (isSsoDemoAllowed()) {
    issues.push("SSO démo actif en production (SSO_DEMO_ENABLED=true)");
  }

  return issues;
}

export function warnIgnoredEnvRoleLists(): void {
  if (!isProd) return;
  if (process.env.ADMIN_EMAILS?.trim() || process.env.CHAUFFEUR_EMAILS?.trim()) {
    console.warn(
      "[security] ADMIN_EMAILS / CHAUFFEUR_EMAILS sont ignorés en production (rôle en base uniquement).",
    );
  }
}

let envValidated = false;
let cachedGate: ProductionSecurityGate | null = null;

/** Bloque le trafic en prod si la configuration de sécurité est invalide. */
export function validateProductionSecurityEnv(): ProductionSecurityGate {
  if (!isProd) {
    return { ok: true, issues: [] };
  }
  if (envValidated && cachedGate) return cachedGate;

  envValidated = true;
  const issues = getProductionSecurityIssues();
  cachedGate = { ok: issues.length === 0, issues };

  if (!cachedGate.ok) {
    console.error("[security] Configuration production invalide:", issues.join("; "));
  } else {
    warnIgnoredEnvRoleLists();
  }

  return cachedGate;
}
