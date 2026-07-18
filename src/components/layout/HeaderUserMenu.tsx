"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { AuthUser } from "@/components/providers/AuthProvider";
import { UserAvatar } from "@/components/user/UserAvatar";
import { ADMIN_DASHBOARD_PATH, isAdminRole } from "@/lib/auth/roles";

type HeaderUserMenuProps = {
  user: AuthUser;
  onLogout: () => void;
  onNavigate?: () => void;
  /** Appelé à l'ouverture du menu déroulant (ex. fermer le menu mobile). */
  onMenuOpen?: () => void;
  /** Barre du header (desktop / mobile compact) vs bloc menu latéral. */
  variant?: "popover" | "panel";
  /** Intégré dans un menu existant (ex. landing mobile) — sans bordure supérieure. */
  embedded?: boolean;
};

export function HeaderUserMenu({
  user,
  onLogout,
  onNavigate,
  onMenuOpen,
  variant = "popover",
  embedded = false,
}: HeaderUserMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);

  const avatarSize = variant === "panel" ? "lg" : "sm";
  const showAdmin = isAdminRole(user.role);

  const adminLink = showAdmin ? (
    <Link
      href={ADMIN_DASHBOARD_PATH}
      className="header-user-menu__item header-user-menu__item--admin"
      onClick={() => {
        onNavigate?.();
        close();
      }}
    >
      <i className="fas fa-chart-line" aria-hidden /> Tableau de bord admin
    </Link>
  ) : null;

  if (variant === "panel") {
    return (
      <div
        className={`header-user-panel${embedded ? " header-user-panel--embedded" : " mt-3 border-t border-zinc-100 pt-3"}`}
      >
        <div className="header-user-panel__identity mb-3 flex items-center gap-3 px-1">
          <UserAvatar name={user.name} seed={user.id} size={avatarSize} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-900">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
        </div>
        <nav className="grid gap-1" aria-label="Compte utilisateur">
          {adminLink}
          <Link
            href="/compte"
            className="header-user-menu__item"
            onClick={() => {
              onNavigate?.();
              close();
            }}
          >
            Mon compte
          </Link>
          <button
            type="button"
            className="header-user-menu__item header-user-menu__item--danger"
            onClick={() => {
              onNavigate?.();
              close();
              onLogout();
            }}
          >
            Déconnexion
          </button>
        </nav>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="header-user-menu relative">
      <button
        type="button"
        className="header-user-menu__trigger"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Menu compte — ${user.name}`}
        onClick={() =>
          setOpen((v) => {
            const next = !v;
            if (next) onMenuOpen?.();
            return next;
          })
        }
      >
        <UserAvatar name={user.name} seed={user.id} size={avatarSize} />
      </button>

      <div
        role="menu"
        className={`header-user-menu__dropdown ${open ? "is-open" : ""}`}
        aria-hidden={!open}
      >
        <div className="header-user-menu__head">
          <UserAvatar name={user.name} seed={user.id} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-zinc-900">{user.name}</p>
            <p className="truncate text-xs text-zinc-500">{user.email}</p>
          </div>
        </div>
        {showAdmin ? (
          <Link
            href={ADMIN_DASHBOARD_PATH}
            role="menuitem"
            className="header-user-menu__item header-user-menu__item--admin"
            onClick={close}
          >
            <i className="fas fa-chart-line" aria-hidden /> Tableau de bord admin
          </Link>
        ) : null}
        <Link href="/compte" role="menuitem" className="header-user-menu__item" onClick={close}>
          Mon compte
        </Link>
        <button
          type="button"
          role="menuitem"
          className="header-user-menu__item header-user-menu__item--danger"
          onClick={() => {
            close();
            onLogout();
          }}
        >
          Déconnexion
        </button>
      </div>
    </div>
  );
}
