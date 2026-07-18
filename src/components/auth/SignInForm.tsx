"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { startAuthentication } from "@simplewebauthn/browser";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  AuthAlert,
  AuthButton,
  AuthDivider,
  AuthField,
  AuthFoot,
  AuthInput,
  AuthPasswordInput,
  AuthTabs,
} from "@/components/auth/auth-ui";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { useAuth } from "@/components/providers/AuthProvider";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { apiFetch } from "@/lib/security/api-fetch";
import { oauthSignInErrorMessage } from "@/lib/auth/oauth-errors";
import { safeInternalPath } from "@/lib/security/safe-redirect";

type Tab = "email" | "biometric";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const redirect = useMemo(
    () => safeInternalPath(searchParams.get("redirect"), "/"),
    [searchParams],
  );
  const ssoHint = searchParams.get("hint");
  const oauthError = useMemo(
    () => oauthSignInErrorMessage(searchParams.get("error")),
    [searchParams],
  );

  const [tab, setTab] = useState<Tab>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const tabs = useMemo(
    (): { id: Tab; label: string }[] => [
      { id: "email", label: "Email" },
      { id: "biometric", label: "Biométrie" },
    ],
    [],
  );

  async function finishLogin() {
    await refresh();
    router.push(redirect);
    router.refresh();
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(
          pendingToken
            ? { pendingToken, twoFactorCode: twoFactorCode }
            : { email, password },
        ),
      });
      const data = (await res.json()) as {
        error?: string;
        requiresTwoFactor?: boolean;
        pendingToken?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Connexion impossible");
      if (data.requiresTwoFactor && data.pendingToken) {
        setPendingToken(data.pendingToken);
        toastOnSuccess("Saisissez le code de votre application d'authentification.");
        return;
      }
      toastOnSuccess("Connexion réussie.");
      await finishLogin();
    } catch (err) {
      setError(toastOnError(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleBiometric() {
    setLoading(true);
    setError(null);
    try {
      const optRes = await fetch("/api/auth/webauthn/login/options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(email ? { email } : {}),
      });
      const options = await optRes.json();
      if (!optRes.ok) throw new Error(options.error ?? "Biométrie indisponible");
      const assertion = await startAuthentication({ optionsJSON: options });
      const verifyRes = await fetch("/api/auth/webauthn/login/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response: assertion }),
      });
      const data = (await verifyRes.json()) as {
        error?: string;
        requiresTwoFactor?: boolean;
        pendingToken?: string;
      };
      if (!verifyRes.ok) throw new Error(data.error ?? "Échec biométrique");
      if (data.requiresTwoFactor && data.pendingToken) {
        setPendingToken(data.pendingToken);
        setTab("email");
        toastOnSuccess("Saisissez le code de votre application d'authentification.");
        return;
      }
      toastOnSuccess("Connexion réussie.");
      await finishLogin();
    } catch (err) {
      setError(toastOnError(err, "Biométrie non disponible sur cet appareil"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout variant="sign-in">
      <header className="auth-premium-card-head">
        <p className="auth-premium-eyebrow">
          <i className="fas fa-lock" aria-hidden /> Connexion sécurisée
        </p>
        <h1>Heureux de vous revoir</h1>
        <p>{ssoHint ?? "Email, réseaux sociaux ou biométrie."}</p>
      </header>

      {error || oauthError ? (
        <AuthAlert variant="error">{error ?? oauthError}</AuthAlert>
      ) : null}

      {pendingToken ? (
        <form onSubmit={handleEmailSubmit} className="auth-premium-form-stack">
          <AuthAlert variant="info">Saisissez le code de votre application d&apos;authentification.</AuthAlert>
          <AuthField label="Code à 6 chiffres" icon="fa-shield-halved">
            <AuthInput
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value)}
              required
            />
          </AuthField>
          <AuthButton loading={loading} loadingLabel="Vérification…">
            Valider
          </AuthButton>
        </form>
      ) : (
        <>
          <AuthTabs tabs={tabs} active={tab} onChange={setTab} />

          {tab === "email" && (
            <form onSubmit={handleEmailSubmit} className="auth-premium-form-stack">
              <AuthField label="Adresse email" icon="fa-envelope">
                <AuthInput
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </AuthField>
              <AuthField label="Mot de passe" icon="fa-key">
                <AuthPasswordInput
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </AuthField>
              <p className="auth-premium-hint" style={{ marginTop: "-0.25rem", textAlign: "right" }}>
                <Link href="/mot-de-passe-oublie">Mot de passe oublié ?</Link>
              </p>
              <AuthButton loading={loading} loadingLabel="Connexion…">
                <i className="fas fa-arrow-right" aria-hidden /> Se connecter
              </AuthButton>
            </form>
          )}

          {tab === "biometric" && (
            <div className="auth-premium-form-stack">
              <AuthField label="Email (optionnel)" icon="fa-envelope">
                <AuthInput
                  type="email"
                  placeholder="vous@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </AuthField>
              <AuthButton
                type="button"
                variant="dark"
                loading={loading}
                loadingLabel="Vérification…"
                onClick={() => void handleBiometric()}
              >
                <i className="fas fa-fingerprint" aria-hidden /> Face ID / Empreinte
              </AuthButton>
              <p className="auth-premium-hint">
                Enregistrez d&apos;abord un appareil depuis Mon compte → Sécurité.
              </p>
            </div>
          )}

          <AuthDivider />
          <OAuthButtons returnUrl={redirect} />
        </>
      )}

      <AuthFoot>
        Pas de compte ?{" "}
        <Link href="/sign-up">Créer un compte</Link>
      </AuthFoot>
    </AuthLayout>
  );
}
