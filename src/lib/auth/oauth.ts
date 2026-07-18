import { AuthProvider } from "@prisma/client";
import { OAUTH_PROVIDERS } from "@/lib/auth/constants";

type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  authUrl: string;
  tokenUrl: string;
  userInfoUrl: string;
  scopes: string[];
};

function envKey(provider: AuthProvider, suffix: string): string {
  return `${provider.toUpperCase()}_${suffix}`;
}

export function isOAuthProvider(provider: string): provider is AuthProvider {
  return OAUTH_PROVIDERS.includes(provider as AuthProvider);
}

export function getOAuthConfig(provider: AuthProvider): OAuthConfig | null {
  const clientId = process.env[envKey(provider, "CLIENT_ID")]?.trim();
  const clientSecret = process.env[envKey(provider, "CLIENT_SECRET")]?.trim();
  if (!clientId || !clientSecret) return null;

  const configs: Partial<Record<AuthProvider, Omit<OAuthConfig, "clientId" | "clientSecret">>> = {
    [AuthProvider.google]: {
      authUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      userInfoUrl: "https://www.googleapis.com/oauth2/v3/userinfo",
      scopes: ["openid", "email", "profile"],
    },
    [AuthProvider.apple]: {
      authUrl: "https://appleid.apple.com/auth/authorize",
      tokenUrl: "https://appleid.apple.com/auth/token",
      userInfoUrl: "",
      scopes: ["name", "email"],
    },
    [AuthProvider.facebook]: {
      authUrl: "https://www.facebook.com/v21.0/dialog/oauth",
      tokenUrl: "https://graph.facebook.com/v21.0/oauth/access_token",
      userInfoUrl: "https://graph.facebook.com/me?fields=id,name,email",
      scopes: ["email", "public_profile"],
    },
    [AuthProvider.microsoft]: {
      authUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
      tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
      userInfoUrl: "https://graph.microsoft.com/v1.0/me",
      scopes: ["openid", "profile", "email", "User.Read"],
    },
  };

  const base = configs[provider];
  if (!base) return null;
  return { clientId, clientSecret, ...base };
}

export function buildOAuthAuthorizeUrl(provider: AuthProvider, state: string, redirectUri: string): string | null {
  const config = getOAuthConfig(provider);
  if (!config) return null;
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: config.scopes.join(" "),
    state,
  });
  if (provider === AuthProvider.google) {
    params.set("access_type", "online");
    params.set("prompt", "select_account");
  }
  return `${config.authUrl}?${params.toString()}`;
}

export type OAuthUserInfo = {
  id: string;
  email: string;
  name: string;
};

export async function exchangeOAuthCode(
  provider: AuthProvider,
  code: string,
  redirectUri: string,
): Promise<OAuthUserInfo | null> {
  const config = getOAuthConfig(provider);
  if (!config) return null;

  try {
    const tokenRes = await fetch(config.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri,
        client_id: config.clientId,
        client_secret: config.clientSecret,
      }),
    });

    if (!tokenRes.ok) {
      const errBody = await tokenRes.text().catch(() => "");
      console.error("[oauth] token exchange failed", {
        provider,
        status: tokenRes.status,
        redirectUri,
        body: errBody.slice(0, 300),
      });
      return null;
    }
    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) return null;

    if (provider === AuthProvider.apple) {
      return { id: code.slice(0, 24), email: `apple.${Date.now()}@goride.local`, name: "Utilisateur Apple" };
    }

    const userRes = await fetch(config.userInfoUrl, {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userRes.ok) {
      const errBody = await userRes.text().catch(() => "");
      console.error("[oauth] userinfo failed", {
        provider,
        status: userRes.status,
        body: errBody.slice(0, 300),
      });
      return null;
    }

    const profile = (await userRes.json()) as Record<string, string>;
    const email = profile.email ?? profile.mail ?? profile.userPrincipalName;
    const name = profile.name ?? profile.displayName ?? email?.split("@")[0] ?? "Utilisateur";
    const id = profile.sub ?? profile.id;
    if (!email || !id) return null;

    return { id: String(id), email: email.toLowerCase(), name };
  } catch (error) {
    console.error("[oauth] exchange failed", { provider, redirectUri, error });
    return null;
  }
}
