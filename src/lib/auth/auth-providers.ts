import { AuthProvider } from "@prisma/client";
import { OAUTH_PROVIDERS } from "@/lib/auth/constants";
import { getOAuthConfig } from "@/lib/auth/oauth";
import { getOAuthSetupHints, type OAuthSetupHints } from "@/lib/auth/oauth-setup";
import { isGoogleOAuthPublicCallbackConfigured } from "@/lib/site-url";
export type AuthProvidersStatus = {
  email: boolean;
  phone: boolean;
  oauth: AuthProvider[];
  webauthn: boolean;
  sso: boolean;
  /** Client ID public pour OAuth natif (app mobile). */
  mobile?: {
    google: {
      clientId: string;
      redirectUris: string[];
      /** true si GOOGLE_OAUTH_PUBLIC_CALLBACK_BASE est défini (ngrok, domaine public). */
      publicCallbackConfigured: boolean;
    } | null;
  };
  /** Indications de configuration OAuth (développement uniquement). */
  oauthSetup?: OAuthSetupHints | null;
};

export function getAuthProvidersStatus(): AuthProvidersStatus {
  const googleConfig = getOAuthConfig(AuthProvider.google);

  return {
    email: true,
    phone: false,
    oauth: OAUTH_PROVIDERS.filter((p) => getOAuthConfig(p) !== null),
    webauthn: true,
    sso: true,
    mobile: {
      google: googleConfig
        ? {
            clientId: googleConfig.clientId,
            redirectUris: [
              "goride://oauth/google",
              "http://localhost:8081/oauth/google",
              "http://127.0.0.1:8081/oauth/google",
            ],
            publicCallbackConfigured: isGoogleOAuthPublicCallbackConfigured(),
          }
        : null,
    },
    oauthSetup: getOAuthSetupHints(),
  };
}
