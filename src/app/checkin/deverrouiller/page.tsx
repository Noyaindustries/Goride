"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";

function UnlockContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("t") ?? searchParams.get("token") ?? "";
  const trimmedToken = token.trim();

  const tokenError = useMemo(() => {
    if (trimmedToken) return null;
    return "Lien invalide : token manquant.";
  }, [trimmedToken]);

  if (tokenError) {
    return <UnlockResult status="error" message={tokenError} />;
  }

  return <UnlockAttempt key={trimmedToken} token={trimmedToken} />;
}

function UnlockResult({
  status,
  message,
}: {
  status: "loading" | "ok" | "error";
  message: string | null;
}) {
  return (
    <main className="mx-auto flex min-h-[50vh] max-w-md flex-col justify-center px-6 py-16">
      <h1 className="text-xl font-semibold text-zinc-900">Clé virtuelle GoRide</h1>
      {status === "loading" ? (
        <p className="mt-4 text-sm text-zinc-600">Déverrouillage en cours…</p>
      ) : null}
      {status === "ok" ? (
        <p className="mt-4 text-sm font-medium text-emerald-800">{message}</p>
      ) : null}
      {status === "error" ? (
        <p className="mt-4 text-sm text-red-700">{message}</p>
      ) : null}
    </main>
  );
}

function UnlockAttempt({ token }: { token: string }) {
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch("/api/checkin/unlock", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token }),
        });
        const data = (await res.json()) as { error?: string; message?: string };
        if (cancelled) return;
        if (!res.ok) {
          setStatus("error");
          setMessage(data.error ?? "Déverrouillage impossible.");
          return;
        }
        setStatus("ok");
        setMessage(data.message ?? "Véhicule déverrouillé.");
      } catch {
        if (!cancelled) {
          setStatus("error");
          setMessage("Erreur réseau. Réessayez.");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token]);

  return <UnlockResult status={status} message={message} />;
}

export default function CheckinUnlockPage() {
  return (
    <Suspense
      fallback={
        <main className="px-6 py-16">
          <p className="text-sm text-zinc-600">Chargement…</p>
        </main>
      }
    >
      <UnlockContent />
    </Suspense>
  );
}
