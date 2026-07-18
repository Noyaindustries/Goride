"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@/components/providers/AuthProvider";
import { UserAvatar } from "@/components/user/UserAvatar";
import { ADMIN_DASHBOARD_PATH, isAdminRole } from "@/lib/auth/roles";

const NAV = [
  { href: "/compte", label: "Vue d'ensemble", shortLabel: "Accueil", icon: "fa-gauge-high", tone: "gold" as const },
  {
    href: "/compte/reservations",
    label: "Mes réservations",
    shortLabel: "Réservations",
    icon: "fa-calendar-check",
    tone: "info" as const,
  },
  { href: "/compte/identite", label: "Identité (KYC)", shortLabel: "Identité", icon: "fa-id-card", tone: "info" as const },
  { href: "/compte/profils", label: "Profils", shortLabel: "Profils", icon: "fa-users", tone: "violet" as const },
  { href: "/compte/securite", label: "Sécurité", shortLabel: "Sécurité", icon: "fa-shield-halved", tone: "success" as const },
  { href: "/compte/fidelite", label: "Fidélité", shortLabel: "Fidélité", icon: "fa-gift", tone: "gold" as const },
  {
    href: "/compte/confidentialite",
    label: "Confidentialité",
    shortLabel: "Vie privée",
    icon: "fa-user-lock",
    tone: "slate" as const,
  },
  { href: "/compte/sessions", label: "Sessions", shortLabel: "Sessions", icon: "fa-laptop", tone: "warning" as const },
  { href: "/compte/alertes", label: "Alertes recherche", shortLabel: "Alertes", icon: "fa-bell", tone: "danger" as const },
] as const;

const ADMIN_NAV_ITEM = {
  href: ADMIN_DASHBOARD_PATH,
  label: "Tableau de bord admin",
  shortLabel: "Admin",
  icon: "fa-chart-line",
  tone: "violet" as const,
};

type NavItem = (typeof NAV)[number] | typeof ADMIN_NAV_ITEM;

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.href === "/compte") return pathname === "/compte";
  if (item.href === ADMIN_DASHBOARD_PATH) {
    return pathname === ADMIN_DASHBOARD_PATH || pathname.startsWith(`${ADMIN_DASHBOARD_PATH}/`);
  }
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function AccountNavLink({
  item,
  pathname,
  variant,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  variant: "sidebar" | "dropdown";
  onNavigate?: () => void;
}) {
  const active = isNavItemActive(pathname, item);
  return (
    <Link
      href={item.href}
      className={`user-account__link tone-${item.tone}${active ? " is-active" : ""}${
        variant === "dropdown" ? " user-account__link--dropdown" : ""
      }`}
      aria-current={active ? "page" : undefined}
      role={variant === "dropdown" ? "menuitem" : undefined}
      title={item.label}
      onClick={onNavigate}
    >
      <span className="user-account__icon" aria-hidden>
        <i className={`fas ${item.icon}`} />
      </span>
      <span className="user-account__link-label user-account__link-label--long">{item.label}</span>
      <span className="user-account__link-label user-account__link-label--short">{item.shortLabel}</span>
    </Link>
  );
}

export function AccountLayoutClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { user, isSignedIn, isLoaded } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const mobileNavRef = useRef<HTMLDivElement>(null);

  const navItems = useMemo(() => {
    if (isAdminRole(user?.role)) {
      return [ADMIN_NAV_ITEM, ...NAV] as NavItem[];
    }
    return [...NAV] as NavItem[];
  }, [user?.role]);

  const activeItem = useMemo(
    () => navItems.find((item) => isNavItemActive(pathname, item)) ?? navItems[0],
    [navItems, pathname],
  );

  const closeNav = useCallback(() => setNavOpen(false), []);

  useEffect(() => {
    closeNav();
  }, [pathname, closeNav]);

  useEffect(() => {
    if (!navOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!mobileNavRef.current?.contains(event.target as Node)) closeNav();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeNav();
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [navOpen, closeNav]);

  return (
    <div className="user-account">
      <div className="user-account__grid">
        <aside className="user-account__aside" aria-label="Navigation compte">
          <div className="user-account__brand">
            {isLoaded && isSignedIn && user ? (
              <UserAvatar name={user.name} seed={user.id} size="md" />
            ) : (
              <span className="user-account__logo" aria-hidden>
                <i className="fas fa-user" />
              </span>
            )}
            <div className="user-account__brand-text">
              <p className="user-account__eyebrow">Espace client</p>
              <p className="user-account__title">
                {isSignedIn && user ? user.name.split(" ")[0] : "Mon compte"}
              </p>
            </div>
          </div>

          <div className="user-account__nav-scroll user-account__nav-scroll--desktop">
            <nav className="user-account__nav" aria-label="Sections du compte">
              {navItems.map((item) => (
                <AccountNavLink key={item.href} item={item} pathname={pathname} variant="sidebar" />
              ))}
            </nav>
          </div>

          <div ref={mobileNavRef} className="user-account__nav-mobile">
            <button
              type="button"
              className={`user-account__nav-trigger tone-${activeItem.tone}`}
              aria-expanded={navOpen}
              aria-haspopup="menu"
              aria-label={`Section du compte — ${activeItem.label}`}
              onClick={() => setNavOpen((open) => !open)}
            >
              <span className="user-account__icon" aria-hidden>
                <i className={`fas ${activeItem.icon}`} />
              </span>
              <span className="user-account__nav-trigger-label">{activeItem.shortLabel}</span>
              <i
                className={`fas fa-chevron-down user-account__nav-trigger-chevron${navOpen ? " is-open" : ""}`}
                aria-hidden
              />
            </button>
            <div
              className={`user-account__nav-dropdown${navOpen ? " is-open" : ""}`}
              role="menu"
              aria-label="Sections du compte"
              aria-hidden={!navOpen}
            >
              {navItems.map((item) => (
                <AccountNavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  variant="dropdown"
                  onNavigate={closeNav}
                />
              ))}
            </div>
          </div>
        </aside>
        <main className="user-account__main">
          <div className={pathname === "/compte" ? undefined : "user-account__section"}>{children}</div>
        </main>
      </div>
    </div>
  );
}
