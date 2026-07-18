"use client";

import { useEffect } from "react";
import { CLIENT_MUTATION_HEADER } from "@/lib/security/mutation-guard";

/**
 * Ajoute X-GoRide-Client sur les mutations /api/* (requis en production par le proxy).
 */
export function ClientFetchGuard() {
  useEffect(() => {
    const native = window.fetch.bind(window);
    window.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.pathname
            : input.url;
      const path = url.startsWith("http") ? new URL(url).pathname : url;
      const method = (init?.method ?? "GET").toUpperCase();

      if (
        path.startsWith("/api/") &&
        method !== "GET" &&
        method !== "HEAD" &&
        method !== "OPTIONS"
      ) {
        const headers = new Headers(init?.headers);
        headers.set(CLIENT_MUTATION_HEADER, "1");
        return native(input, { ...init, headers, credentials: init?.credentials ?? "same-origin" });
      }

      return native(input, init);
    };

    return () => {
      window.fetch = native;
    };
  }, []);

  return null;
}
