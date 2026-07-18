"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { BrandName } from "@/components/brand/BrandName";
import { AuthLayout } from "@/components/auth/AuthLayout";
import {
  AuthAlert,
  AuthButton,
  AuthDivider,
  AuthField,
  AuthFoot,
  AuthInput,
  AuthPasswordInput,
} from "@/components/auth/auth-ui";
import { OAuthButtons } from "@/components/auth/OAuthButtons";
import { useAuth } from "@/components/providers/AuthProvider";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { apiFetch } from "@/lib/security/api-fetch";
import { LegalAcceptanceBlock } from "@/components/legal/LegalAcceptanceBlock";
import { oauthSignInErrorMessage } from "@/lib/auth/oauth-errors";
import { CURRENT_SIGNUP_TERMS_VERSION } from "@/lib/legal/versions";

function SignUpFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const referralFromUrl = searchParams.get("ref")?.trim() ?? "";
  const oauthError = useMemo(
    () => oauthSignInErrorMessage(searchParams.get("error")),
    [searchParams],
  );
  const { refresh } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [profileType, setProfileType] = useState<"personnel" | "professionnel">("personnel");
  const [error, setError] = useState<string | null>(oauthError);
  const [loading, setLoading] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [termsError, setTermsError] = useState(false);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!acceptedTerms) {
      setTermsError(true);
      setError("Vous devez accepter les conditions pour créer un compte.");
      return;
    }
    setLoading(true);
    setError(null);
    setTermsError(false);
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          profileType,
          referralCode: referralFromUrl || undefined,
          acceptedSignupTermsVersion: CURRENT_SIGNUP_TERMS_VERSION,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Inscription impossible");
      toastOnSuccess("Compte créé avec succès.");
      await refresh();
      router.push("/compte");
      router.refresh();
    } catch (err) {
      setError(toastOnError(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout variant="sign-up">
      <header className="auth-premium-card-head">
        <p className="auth-premium-eyebrow">
          <i className="fas fa-wand-magic-sparkles" aria-hidden /> Inscription premium
        </p>
        <h1>Créez votre compte</h1>
        <p>
          Rejoignez <BrandName /> en quelques instants — email ou réseaux sociaux.
        </p>
      </header>

      {referralFromUrl ? (
        <AuthAlert variant="info">
          Code parrain <strong>{referralFromUrl.toUpperCase()}</strong> — bonus après votre première location
          payée.
        </AuthAlert>
      ) : null}

      {error || oauthError ? (
        <AuthAlert variant="error">{error ?? oauthError}</AuthAlert>
      ) : null}

      <form onSubmit={handleEmailSubmit} className="auth-premium-form-stack">
        <AuthField label="Nom complet" icon="fa-user">
          <AuthInput
            type="text"
            required
            placeholder="Prénom Nom"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </AuthField>
        <AuthField label="Adresse email" icon="fa-envelope">
          <AuthInput
            type="email"
            required
            placeholder="vous@exemple.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </AuthField>
        <AuthField label="Numéro de téléphone" icon="fa-phone">
          <AuthInput
            type="tel"
            required
            autoComplete="tel"
            placeholder="07 00 00 00 00"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </AuthField>
        <AuthField label="Mot de passe" icon="fa-key">
          <AuthPasswordInput
            required
            minLength={8}
            autoComplete="new-password"
            placeholder="8 caractères minimum"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </AuthField>
        <div className="auth-premium-field">
          <label>Type de profil</label>
          <div className="auth-premium-profile-pills" role="group" aria-label="Type de profil">
            <button
              type="button"
              className={`auth-premium-profile-pill${profileType === "personnel" ? " is-active" : ""}`}
              onClick={() => setProfileType("personnel")}
            >
              Particulier
            </button>
            <button
              type="button"
              className={`auth-premium-profile-pill${profileType === "professionnel" ? " is-active" : ""}`}
              onClick={() => setProfileType("professionnel")}
            >
              Professionnel
            </button>
          </div>
        </div>
        <LegalAcceptanceBlock
          variant="signup"
          checked={acceptedTerms}
          onChange={(v) => {
            setAcceptedTerms(v);
            if (v) setTermsError(false);
          }}
          showError={termsError}
        />
        <AuthButton variant="dark" loading={loading} loadingLabel="Création…">
          <i className="fas fa-user-plus" aria-hidden /> Créer mon compte
        </AuthButton>
      </form>

      <AuthDivider label="ou" />
      <OAuthButtons returnUrl="/compte" />

      <AuthFoot>
        Déjà inscrit ? <Link href="/sign-in">Se connecter</Link>
      </AuthFoot>
    </AuthLayout>
  );
}

export function SignUpForm() {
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
      <SignUpFormInner />
    </Suspense>
  );
}
