"use client";

import { useEffect, useState } from "react";
import { OAuthProviderIcon } from "@/components/auth/OAuthProviderIcon";
import type { OAuthSetupHints } from "@/lib/auth/oauth-setup";

const LABELS: Record<string, { label: string }> = {
  google: { label: "Continuer avec Google" },
  apple: { label: "Continuer avec Apple" },
  facebook: { label: "Continuer avec Facebook" },
  microsoft: { label: "Continuer avec Microsoft" },
};

type ProvidersResponse = {
  oauth?: string[];
  oauthSetup?: OAuthSetupHints | null;
};

export function OAuthButtons({ returnUrl = "/" }: { returnUrl?: string }) {
  const [providers, setProviders] = useState<string[] | null>(null);
  const [setup, setSetup] = useState<OAuthSetupHints | null>(null);

  useEffect(() => {
    void fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((data: ProvidersResponse) => {
        setProviders(data.oauth ?? []);
        setSetup(data.oauthSetup ?? null);
      })
      .catch(() => setProviders([]));
  }, []);

  if (providers === null) {
    return <p className="auth-premium-hint" style={{ textAlign: "center" }}>Chargement des connexions sociales…</p>;
  }

  if (providers.length === 0) {
    const google = setup?.providers.find((p) => p.provider === "google");
    const redirectUri =
      google?.redirectUri ?? `${setup?.siteUrl ?? "http://localhost:3000"}/api/auth/oauth/google/callback`;

    return (
      <div className="auth-premium-alert auth-premium-alert--warn" style={{ marginBottom: 0 }}>
        <p style={{ margin: "0 0 0.5rem" }}>
          <strong>Connexion Google non configurée.</strong> Ajoutez dans <code>.env.local</code> :
        </p>
        <pre
          className="auth-premium-code-block"
          style={{
            margin: "0.5rem 0",
            padding: "0.65rem 0.75rem",
            fontSize: "0.75rem",
            borderRadius: "0.5rem",
            background: "rgba(0,0,0,0.04)",
            overflowX: "auto",
          }}
        >
{`GOOGLE_CLIENT_ID="votre-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="GOCSPX-..."`}
        </pre>
        <p style={{ margin: "0.5rem 0 0", fontSize: "0.8rem" }}>
          Dans Google Cloud Console, URI de redirection autorisée :
        </p>
        <code style={{ display: "block", marginTop: "0.35rem", fontSize: "0.75rem", wordBreak: "break-all" }}>
          {redirectUri}
        </code>
        <p style={{ margin: "0.65rem 0 0", fontSize: "0.8rem" }}>
          Puis redémarrez <code>npm run dev</code>. Guide :{" "}
          <code>docs/OAUTH-GOOGLE.md</code>
        </p>
      </div>
    );
  }

  const multi = providers.length > 1;
  const googleSetup = setup?.providers.find((p) => p.provider === "google");

  return (
    <div className={`auth-premium-oauth${multi ? " auth-premium-oauth--multi" : ""}`}>
      {providers.map((id) => {
        const meta = LABELS[id] ?? { label: `Continuer avec ${id}` };
        return (
          <a
            key={id}
            href={`/api/auth/oauth/${id}?returnUrl=${encodeURIComponent(returnUrl)}`}
            data-provider={id}
            className="auth-premium-oauth-btn"
          >
            <OAuthProviderIcon provider={id} />
            <span>{meta.label}</span>
          </a>
        );
      })}
      {googleSetup?.configured && googleSetup.redirectUri ? (
        <p className="auth-premium-hint auth-premium-oauth-uri-hint" style={{ marginTop: "0.65rem", textAlign: "center" }}>
          URI Google Console :{" "}
          <code style={{ fontSize: "0.72rem", wordBreak: "break-all" }}>{googleSetup.redirectUri}</code>
        </p>
      ) : null}
    </div>
  );
}
