"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[global-error]", error);
  }, [error]);

  return (
    <html lang="fr">
      <body
        style={{
          margin: 0,
          fontFamily: "system-ui, sans-serif",
          background: "#fafafa",
          color: "#18181b",
        }}
      >
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: "1.5rem", marginBottom: "0.75rem" }}>GoRide est indisponible</h1>
          <p style={{ maxWidth: "28rem", fontSize: "0.9rem", color: "#52525b", lineHeight: 1.6 }}>
            Une erreur critique empêche l&apos;affichage de l&apos;application. Rechargez la page ou
            réessayez dans quelques instants.
          </p>
          <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                padding: "0.6rem 1.25rem",
                borderRadius: "0.75rem",
                border: "1px solid #e4e4e7",
                background: "#fff",
                cursor: "pointer",
                fontWeight: 600,
              }}
            >
              Réessayer
            </button>
            <a
              href="/"
              style={{
                padding: "0.6rem 1.25rem",
                borderRadius: "0.75rem",
                background: "#18181b",
                color: "#fff",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Accueil
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
