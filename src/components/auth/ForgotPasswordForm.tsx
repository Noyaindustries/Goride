"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  AuthAlert,
  AuthButton,
  AuthField,
  AuthFoot,
  AuthInput,
} from "@/components/auth/auth-ui";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { apiFetch } from "@/lib/security/api-fetch";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setDevResetUrl(null);
    try {
      const res = await apiFetch("/api/auth/password-reset/request", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        message?: string;
        error?: string;
        devResetUrl?: string;
      };
      if (!res.ok) throw new Error(data.error ?? "Envoi impossible");
      setSent(true);
      if (data.devResetUrl) setDevResetUrl(data.devResetUrl);
      toastOnSuccess(data.message ?? "E-mail envoyé si le compte existe.");
    } catch (err) {
      setError(toastOnError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout variant="sign-in">
      <header className="auth-premium-card-head">
        <p className="auth-premium-eyebrow">
          <i className="fas fa-key" aria-hidden /> Mot de passe oublié
        </p>
        <h1>Réinitialiser le mot de passe</h1>
        <p>Nous vous enverrons un lien sécurisé par e-mail (valable 1 heure).</p>
      </header>

      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}

      {sent ? (
        <AuthAlert variant="info">
          Si un compte existe avec cet e-mail, consultez votre boîte de réception (et les spams).
          {devResetUrl ? (
            <>
              <br />
              <br />
              <strong>Mode développement — lien direct :</strong>
              <br />
              <Link href={devResetUrl} style={{ wordBreak: "break-all" }}>
                {devResetUrl}
              </Link>
            </>
          ) : null}
        </AuthAlert>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="auth-premium-form-stack">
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
          <AuthButton loading={loading} loadingLabel="Envoi…">
            Envoyer le lien
          </AuthButton>
        </form>
      )}

      <AuthFoot>
        <Link href="/sign-in">Retour à la connexion</Link>
      </AuthFoot>
    </AuthLayout>
  );
}
