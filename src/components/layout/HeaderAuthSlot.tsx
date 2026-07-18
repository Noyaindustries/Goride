"use client";

import Link from "next/link";
import type { AuthUser } from "@/components/providers/AuthProvider";
import { HeaderUserMenu } from "@/components/layout/HeaderUserMenu";

type HeaderAuthSlotProps = {
  isLoaded: boolean;
  isSignedIn: boolean;
  hideGuestAuthNavLinks: boolean;
  user: AuthUser | null;
  onLogout: () => void;
  variant: "desktop" | "mobile-compact" | "mobile-menu";
  onNavigate?: () => void;
  onMenuOpen?: () => void;
};

function AuthSkeleton({ variant }: { variant: "desktop" | "mobile-compact" }) {
  if (variant === "mobile-compact") {
    return <span className="gr-skeleton inline-block h-8 w-8 rounded-full" aria-hidden />;
  }
  return <span className="gr-skeleton inline-block h-9 w-9 rounded-full" aria-hidden />;
}

export function HeaderAuthSlot({
  isLoaded,
  isSignedIn,
  hideGuestAuthNavLinks,
  user,
  onLogout,
  variant,
  onNavigate,
  onMenuOpen,
}: HeaderAuthSlotProps) {
  if (!isLoaded) {
    if (variant === "mobile-menu") return null;
    return <AuthSkeleton variant={variant === "desktop" ? "desktop" : "mobile-compact"} />;
  }

  if (isSignedIn && user) {
    if (variant === "mobile-menu") {
      return null;
    }
    return (
      <HeaderUserMenu
        user={user}
        onLogout={onLogout}
        onNavigate={onNavigate}
        onMenuOpen={onMenuOpen}
        variant="popover"
      />
    );
  }

  if (variant === "mobile-compact") {
    if (!hideGuestAuthNavLinks) {
      return (
        <Link href="/sign-in" className="rounded-lg px-2 py-1.5 text-xs font-medium text-zinc-600">
          Connexion
        </Link>
      );
    }
    return null;
  }

  if (variant === "desktop") {
    if (!hideGuestAuthNavLinks) {
      return (
        <>
          <Link
            href="/sign-in"
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
          >
            Connexion
          </Link>
          <Link
            href="/sign-up"
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            S&apos;inscrire
          </Link>
        </>
      );
    }
    return null;
  }

  if (!hideGuestAuthNavLinks) {
    return (
      <div className="mt-3 grid gap-2 border-t border-zinc-100 pt-3">
        <Link
          href="/sign-in"
          className="w-full rounded-lg border border-zinc-200 px-4 py-2.5 text-center text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          onClick={onNavigate}
        >
          Connexion
        </Link>
        <Link
          href="/sign-up"
          className="w-full rounded-xl bg-zinc-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-zinc-800"
          onClick={onNavigate}
        >
          S&apos;inscrire
        </Link>
      </div>
    );
  }

  return null;
}
