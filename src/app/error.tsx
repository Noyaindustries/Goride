"use client";

import { useEffect } from "react";
import { HomeLinkButton, PageMessageShell } from "@/components/ui/PageShell";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app-error]", error);
  }, [error]);

  return (
    <PageMessageShell
      title="Une erreur est survenue"
      description="Le chargement de cette page a échoué. Vous pouvez réessayer ou revenir à l'accueil."
    >
      <button
        type="button"
        onClick={() => reset()}
        className="rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
      >
        Réessayer
      </button>
      <HomeLinkButton />
    </PageMessageShell>
  );
}
