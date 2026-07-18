export const AUTH_PROVIDER_LABELS: Record<string, string> = {
  email: "E-mail & mot de passe",
  phone: "Téléphone (OTP)",
  google: "Google",
  apple: "Apple",
  facebook: "Facebook",
  microsoft: "Microsoft",
};

export type SecurityAccountsPayload = {
  providers: string[];
  biometricDevices: { id: string; deviceName: string | null; createdAt?: string }[];
  twoFactorEnabled: boolean;
};

export type SecuritySessionItem = {
  id: string;
  deviceLabel: string | null;
  lastActiveAt: string;
  createdAt: string;
  isCurrent: boolean;
};

export type SecurityAlertItem = {
  id: string;
  type: string;
  severity: string;
  title: string;
  message: string;
  createdAt: string;
};

export type SecurityCheckItem = {
  id: string;
  label: string;
  done: boolean;
  weight: number;
  href?: string;
};

export async function fetchSecurityAccounts(): Promise<SecurityAccountsPayload | null> {
  const res = await fetch("/api/auth/accounts");
  if (!res.ok) return null;
  return (await res.json()) as SecurityAccountsPayload;
}

export async function fetchSecuritySessions(): Promise<SecuritySessionItem[]> {
  const res = await fetch("/api/auth/sessions");
  if (!res.ok) return [];
  return (await res.json()) as SecuritySessionItem[];
}

export async function fetchSecurityAlerts(): Promise<SecurityAlertItem[]> {
  const res = await fetch("/api/security/alerts");
  const data = await res.json();
  return Array.isArray(data) ? (data as SecurityAlertItem[]) : [];
}

export function buildSecurityChecks(input: {
  twoFactorEnabled: boolean;
  biometricCount: number;
  emailVerified: boolean;
  phoneVerified: boolean;
  providersCount: number;
}): SecurityCheckItem[] {
  return [
    {
      id: "2fa",
      label: "Double authentification (2FA)",
      done: input.twoFactorEnabled,
      weight: 30,
      href: "#securite-2fa",
    },
    {
      id: "bio",
      label: "Biométrie enregistrée",
      done: input.biometricCount > 0,
      weight: 20,
      href: "#securite-biometrie",
    },
    {
      id: "email",
      label: "E-mail vérifié",
      done: input.emailVerified,
      weight: 15,
    },
    {
      id: "phone",
      label: "Téléphone vérifié",
      done: input.phoneVerified,
      weight: 15,
    },
    {
      id: "providers",
      label: "Méthode de connexion liée",
      done: input.providersCount > 0,
      weight: 10,
      href: "#securite-comptes",
    },
  ];
}

export function securityScorePercent(checks: SecurityCheckItem[]): number {
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const done = checks.filter((c) => c.done).reduce((s, c) => s + c.weight, 0);
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

export function formatSessionDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
