import { AuthProvider } from "@prisma/client";
import { OAUTH_PROVIDERS } from "@/lib/auth/constants";
import { getOAuthConfig } from "@/lib/auth/oauth";
import { oauthCallbackUrl } from "@/lib/site-url";
import { isProduction } from "@/lib/security/production-config";

export type OAuthProviderSetup = {
  provider: AuthProvider;
  configured: boolean;
  redirectUri: string;
  missingEnv: string[];
};

export type OAuthSetupHints = {
  siteUrl: string;
  providers: OAuthProviderSetup[];
  docPath: string;
};

export function getOAuthSetupHints(siteUrl?: string): OAuthSetupHints | null {
  if (isProduction()) return null;

  const base = (siteUrl ?? process.env.SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

  const providers = OAUTH_PROVIDERS.map((provider) => {
    const prefix = provider.toUpperCase();
    const id = process.env[`${prefix}_CLIENT_ID`]?.trim();
    const secret = process.env[`${prefix}_CLIENT_SECRET`]?.trim();
    const missingEnv: string[] = [];
    if (!id) missingEnv.push(`${prefix}_CLIENT_ID`);
    if (!secret) missingEnv.push(`${prefix}_CLIENT_SECRET`);

    return {
      provider,
      configured: getOAuthConfig(provider) !== null,
      redirectUri: oauthCallbackUrl(provider),
      missingEnv,
    };
  });

  return {
    siteUrl: base,
    providers,
    docPath: "/docs/OAUTH-GOOGLE.md",
  };
}
