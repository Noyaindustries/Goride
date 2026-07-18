"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  AuthAlert,
  AuthButton,
  AuthField,
  AuthFoot,
  AuthPasswordInput,
} from "@/components/auth/auth-ui";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { apiFetch } from "@/lib/security/api-fetch";

function ResetPasswordFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = useMemo(() => searchParams.get("token")?.trim() ?? "", [searchParams]);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch("/api/auth/password-reset/confirm", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { message?: string; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Réinitialisation impossible");
      setDone(true);
      toastOnSuccess(data.message ?? "Mot de passe mis à jour.");
      router.push("/sign-in");
      router.refresh();
    } catch (err) {
      setError(toastOnError(err));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout variant="sign-in">
        <AuthAlert variant="error">Lien invalide. Demandez un nouveau lien depuis la page de connexion.</AuthAlert>
        <AuthFoot>
          <Link href="/mot-de-passe-oublie">Nouveau lien</Link>
          {" · "}
          <Link href="/sign-in">Connexion</Link>
        </AuthFoot>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout variant="sign-in">
      <header className="auth-premium-card-head">
        <p className="auth-premium-eyebrow">
          <i className="fas fa-lock" aria-hidden /> Nouveau mot de passe
        </p>
        <h1>Choisissez un mot de passe</h1>
        <p>8 caractères minimum.</p>
      </header>

      {error ? <AuthAlert variant="error">{error}</AuthAlert> : null}
      {done ? (
        <AuthAlert variant="info">Redirection vers la connexion…</AuthAlert>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="auth-premium-form-stack">
          <AuthField label="Nouveau mot de passe" icon="fa-key">
            <AuthPasswordInput
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="8 caractères minimum"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </AuthField>
          <AuthField label="Confirmer le mot de passe" icon="fa-key">
            <AuthPasswordInput
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Répétez le mot de passe"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </AuthField>
          <AuthButton loading={loading} loadingLabel="Enregistrement…">
            Enregistrer
          </AuthButton>
        </form>
      )}

      <AuthFoot>
        <Link href="/sign-in">Retour à la connexion</Link>
      </AuthFoot>
    </AuthLayout>
  );
}

export function ResetPasswordForm() {
  return (
    <Suspense
      fallback={
        <div className="auth-premium">
          <main className="auth-premium-main">
            <div className="auth-premium-card">
              <p className="auth-premium-hint">Chargement…</p>
            </div>
          </main>
        </div>
      }
    >
      <ResetPasswordFormInner />
    </Suspense>
  );
}
