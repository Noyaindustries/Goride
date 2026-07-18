"use client";

import { SignInForm } from "@/components/auth/SignInForm";
import { Suspense } from "react";

function SignInFallback() {
  return (
    <div className="auth-premium">
      <main className="auth-premium-main">
        <div className="auth-premium-card">
          <p className="auth-premium-hint">Chargement…</p>
        </div>
      </main>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<SignInFallback />}>
      <SignInForm />
    </Suspense>
  );
}
