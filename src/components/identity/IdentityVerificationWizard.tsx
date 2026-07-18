"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CHECK_LABELS,
  DOCUMENT_LABELS,
  STATUS_LABELS,
  fetchIdentityStatus,
  fileToDataUrl,
  type IdentityStatusPayload,
} from "@/lib/identity/client";
import type { DocumentType } from "@prisma/client";
import { toastOnError, toastOnSuccess } from "@/lib/action-feedback";
import { toast } from "@/lib/toast";

type Step = "document" | "selfie" | "address" | "result";

const STEP_META: { id: Step; label: string; icon: string }[] = [
  { id: "document", label: "Document", icon: "fa-id-card" },
  { id: "selfie", label: "Selfie", icon: "fa-camera" },
  { id: "address", label: "Adresse", icon: "fa-location-dot" },
  { id: "result", label: "Résultat", icon: "fa-clipboard-check" },
];

type IdentityVerificationWizardProps = {
  variant?: "default" | "account";
  initialStatus?: IdentityStatusPayload | null;
  onComplete?: () => void;
};

export function IdentityVerificationWizard({
  variant = "default",
  initialStatus = null,
  onComplete,
}: IdentityVerificationWizardProps = {}) {
  const isAccount = variant === "account";
  const [step, setStep] = useState<Step>("document");
  const [status, setStatus] = useState<IdentityStatusPayload | null>(initialStatus);
  const [documentType, setDocumentType] = useState<DocumentType>("permis");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [selfieFile, setSelfieFile] = useState<File | null>(null);
  const [address, setAddress] = useState({
    line: initialStatus?.address.line ?? "",
    city: initialStatus?.address.city ?? "",
    postalCode: initialStatus?.address.postalCode ?? "",
    country: initialStatus?.address.country ?? "Côte d'Ivoire",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<{
    status: string;
    overallScore: number;
    checks: { checkType: string; passed: boolean; score?: number }[];
    ocr: Record<string, unknown>;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    const data = await fetchIdentityStatus();
    if (data) {
      setStatus(data);
      if (data.address.line) {
        setAddress({
          line: data.address.line ?? "",
          city: data.address.city ?? "",
          postalCode: data.address.postalCode ?? "",
          country: data.address.country ?? "Côte d'Ivoire",
        });
      }
    }
  }, []);

  useEffect(() => {
    if (!initialStatus) void loadStatus();
  }, [initialStatus, loadStatus]);

  async function handleSubmit() {
    if (!frontFile || !selfieFile) {
      const msg = "Document recto et selfie obligatoires.";
      toast.error(msg);
      setError(msg);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const documentFrontBase64 = await fileToDataUrl(frontFile);
      const documentBackBase64 = backFile ? await fileToDataUrl(backFile) : undefined;
      const selfieBase64 = await fileToDataUrl(selfieFile);

      const res = await fetch("/api/identity/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentType,
          documentFrontBase64,
          documentBackBase64,
          selfieBase64,
          address,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Échec de la vérification");
      setSubmitResult(data);
      setStep("result");
      toastOnSuccess("Vérification soumise — consultez le résultat.");
      await loadStatus();
      onComplete?.();
    } catch (e) {
      setError(toastOnError(e));
    } finally {
      setLoading(false);
    }
  }

  if (!isAccount && status?.identityStatus === "verifie") {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <h2 className="text-lg font-semibold text-emerald-900">Identité vérifiée</h2>
        <p className="mt-2 text-sm text-emerald-800">
          Votre compte est validé pour la location. Permis :{" "}
          {status.licenseVerified ? "confirmé" : "non requis"}.
        </p>
      </div>
    );
  }

  const stepIndex = STEP_META.findIndex((s) => s.id === step);

  return (
    <div className={isAccount ? "account-identity-wizard" : "space-y-6"}>
      {!isAccount ? (
        <div className="rounded-2xl border border-zinc-200 bg-gradient-to-br from-zinc-50 to-white p-5">
          <h2 className="text-lg font-semibold text-zinc-900">Vérification d&apos;identité</h2>
          <p className="mt-1 text-sm text-zinc-600">
            OCR automatique, contrôle du permis ou pièce d&apos;identité, reconnaissance faciale avec
            détection de vie, score de crédit et vérification d&apos;adresse.
          </p>
          {status ? (
            <p className="mt-2 text-sm font-medium text-zinc-700">
              Statut actuel : {STATUS_LABELS[status.identityStatus] ?? status.identityStatus}
              {status.aiEnabled ? " · IA activée" : " · Mode simulation"}
            </p>
          ) : null}
        </div>
      ) : null}

      {error ? (
        <p
          className={
            isAccount
              ? "account-identity-wizard__error"
              : "rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          }
        >
          {error}
        </p>
      ) : null}

      <nav className="account-identity-wizard__steps" aria-label="Étapes de vérification">
        {STEP_META.map((s, i) => {
          const done = i < stepIndex;
          const active = s.id === step;
          return (
            <button
              key={s.id}
              type="button"
              className={`account-identity-wizard__step${active ? " is-active" : ""}${done ? " is-done" : ""}`}
              disabled={!done && !active}
              onClick={() => {
                if (done) setStep(s.id);
              }}
            >
              <span className="account-identity-wizard__step-num" aria-hidden>
                {done ? <i className="fas fa-check" /> : i + 1}
              </span>
              <i className={`fas ${s.icon}`} aria-hidden />
              {s.label}
            </button>
          );
        })}
      </nav>

      {step === "document" && (
        <section className="account-identity-wizard__panel">
          <label className="account-identity-wizard__label">Type de document</label>
          <select
            value={documentType}
            onChange={(e) => setDocumentType(e.target.value as DocumentType)}
            className="account-identity-wizard__input"
          >
            {Object.entries(DOCUMENT_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <div>
            <label className="account-identity-wizard__label">Recto (scan ou photo)</label>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => setFrontFile(e.target.files?.[0] ?? null)}
              className="account-identity-wizard__file"
            />
          </div>
          <div>
            <label className="account-identity-wizard__label">Verso (optionnel)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setBackFile(e.target.files?.[0] ?? null)}
              className="account-identity-wizard__file"
            />
          </div>
          <div className="account-identity-wizard__actions">
            <button
              type="button"
              disabled={!frontFile}
              onClick={() => setStep("selfie")}
              className="account-overview__cta account-overview__cta--inline"
            >
              Continuer
            </button>
          </div>
        </section>
      )}

      {step === "selfie" && (
        <section className="account-identity-wizard__panel">
          <h3 className="account-identity-wizard__heading">Selfie — détection de vie</h3>
          <p className="account-identity-wizard__hint">
            Prenez un selfie en direct. N&apos;utilisez pas une photo imprimée ou d&apos;écran.
          </p>
          <input
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => setSelfieFile(e.target.files?.[0] ?? null)}
            className="account-identity-wizard__file"
          />
          <div className="account-identity-wizard__actions">
            <button type="button" onClick={() => setStep("document")} className="account-overview__cta-secondary">
              Retour
            </button>
            <button
              type="button"
              disabled={!selfieFile}
              onClick={() => setStep("address")}
              className="account-overview__cta account-overview__cta--inline"
            >
              Continuer
            </button>
          </div>
        </section>
      )}

      {step === "address" && (
        <section className="account-identity-wizard__panel">
          <h3 className="account-identity-wizard__heading">Adresse &amp; score de crédit</h3>
          <input
            placeholder="Rue, numéro, quartier"
            value={address.line}
            onChange={(e) => setAddress((a) => ({ ...a, line: e.target.value }))}
            className="account-identity-wizard__input"
          />
          <div className="account-identity-wizard__row">
            <input
              placeholder="Ville"
              value={address.city}
              onChange={(e) => setAddress((a) => ({ ...a, city: e.target.value }))}
              className="account-identity-wizard__input"
            />
            <input
              placeholder="Code postal"
              value={address.postalCode}
              onChange={(e) => setAddress((a) => ({ ...a, postalCode: e.target.value }))}
              className="account-identity-wizard__input"
            />
          </div>
          <input
            placeholder="Pays"
            value={address.country}
            onChange={(e) => setAddress((a) => ({ ...a, country: e.target.value }))}
            className="account-identity-wizard__input"
          />
          <div className="account-identity-wizard__actions">
            <button type="button" onClick={() => setStep("selfie")} className="account-overview__cta-secondary">
              Retour
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleSubmit()}
              className="account-overview__cta account-overview__cta--inline"
            >
              {loading ? "Analyse en cours…" : "Lancer la vérification"}
            </button>
          </div>
        </section>
      )}

      {step === "result" && submitResult && (
        <section className="account-identity-wizard__panel">
          <h3 className="account-identity-wizard__heading">
            Résultat : {STATUS_LABELS[submitResult.status] ?? submitResult.status}
          </h3>
          <p className="account-identity-wizard__hint">
            Score global : <strong>{Math.round((submitResult.overallScore ?? 0) * 100)} %</strong>
          </p>
          <ul className="account-identity__checks">
            {submitResult.checks?.map((c) => (
              <li key={c.checkType} className={c.passed ? "is-pass" : "is-fail"}>
                <span>{CHECK_LABELS[c.checkType] ?? c.checkType.replace(/_/g, " ")}</span>
                <span>{c.passed ? "OK" : "Échec"}</span>
              </li>
            ))}
          </ul>
          {submitResult.ocr ? (
            <details className="account-identity-wizard__ocr">
              <summary>Données OCR extraites</summary>
              <pre>{JSON.stringify(submitResult.ocr, null, 2)}</pre>
            </details>
          ) : null}
        </section>
      )}
    </div>
  );
}
