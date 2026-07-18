"use client";

import { AuthProvider } from "@/components/providers/AuthProvider";
import { ClientFetchGuard } from "@/components/providers/ClientFetchGuard";
import { BrandingProvider } from "@/components/providers/BrandingProvider";
import { ToastProvider } from "@/components/ui/ToastProvider";
import type { PublicBranding } from "@/lib/public/branding";
import { ReactNode } from "react";

export function AppProvider({
  children,
  initialBranding,
}: {
  children: ReactNode;
  initialBranding?: PublicBranding;
}) {
  return (
    <BrandingProvider initialBranding={initialBranding}>
      <ClientFetchGuard />
      <AuthProvider>
        {children}
        <ToastProvider />
      </AuthProvider>
    </BrandingProvider>
  );
}
