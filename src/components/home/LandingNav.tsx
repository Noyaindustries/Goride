"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { HeaderUserMenu } from "@/components/layout/HeaderUserMenu";
import { useAuth } from "@/components/providers/AuthProvider";
import { ADMIN_DASHBOARD_PATH, isAdminRole } from "@/lib/auth/roles";
import { AppLogo } from "@/components/brand/AppLogo";
import { SERVICES_DROPDOWN_ENTRIES } from "@/lib/public/services-content";

type NavLink = { href: string; label: string };

const primaryLinks: NavLink[] = [
  { href: "/a-propos", label: "À propos" },
  { href: "#fleet", label: "Flotte" },
];

type LandingNavProps = {
  /** Recherche affichée dans le menu mobile uniquement */
  mobileSearch?: ReactNode;
};

function LandingNavLink({ href, label, onClick }: NavLink & { onClick?: () => void }) {
  if (href.startsWith("#")) {
    return (
      <a href={href} onClick={onClick}>
        {label}
      </a>
    );
  }
  return (
    <Link href={href} onClick={onClick}>
      {label}
    </Link>
  );
}

export function LandingNav({ mobileSearch }: LandingNavProps) {
  const { user, isLoaded, isSignedIn, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const servicesRef = useRef<HTMLLIElement>(null);

  const closeAll = useCallback(() => {
    setMenuOpen(false);
    setServicesOpen(false);
    setServicesDropdownOpen(false);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    const nav = document.querySelector<HTMLElement>(".landing-nav");
    if (!nav) return;

    const roots = [
      document.querySelector<HTMLElement>(".landing"),
      document.querySelector<HTMLElement>(".marketing-site-chrome"),
    ].filter((el): el is HTMLElement => el !== null);

    const syncNavOffset = () => {
      const height = `${nav.getBoundingClientRect().height}px`;
      for (const root of roots) {
        root.style.setProperty("--landing-nav-offset", height);
      }
    };

    syncNavOffset();
    const observer = new ResizeObserver(syncNavOffset);
    observer.observe(nav);
    window.addEventListener("resize", syncNavOffset);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncNavOffset);
      for (const root of roots) {
        root.style.removeProperty("--landing-nav-offset");
      }
    };
  }, []);

  useEffect(() => {
    if (!servicesDropdownOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!servicesRef.current?.contains(event.target as Node)) {
        setServicesDropdownOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setServicesDropdownOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [servicesDropdownOpen]);

  return (
    <header className="landing-header">
      <nav className="landing-nav" aria-label="Navigation principale">
        <AppLogo onClick={closeAll} />

        <ul className="nav-links">
          <li
            ref={servicesRef}
            className={`nav-dropdown${servicesDropdownOpen ? " is-open" : ""}`}
            onMouseEnter={() => setServicesDropdownOpen(true)}
            onMouseLeave={() => setServicesDropdownOpen(false)}
          >
            <button
              type="button"
              className="nav-dropdown-toggle"
              aria-expanded={servicesDropdownOpen}
              aria-haspopup="true"
              onClick={() => setServicesDropdownOpen((open) => !open)}
            >
              Nos services
              <i className="fas fa-chevron-down nav-dropdown-chevron" aria-hidden />
            </button>
            <ul className="nav-dropdown-menu" role="menu">
              {SERVICES_DROPDOWN_ENTRIES.map((entry, index) =>
                entry.type === "divider" ? (
                  <li key={`divider-${index}`} className="nav-dropdown-divider" role="separator" />
                ) : (
                  <li key={entry.href} role="none">
                    <LandingNavLink
                      href={entry.href}
                      label={entry.label}
                      onClick={() => {
                        setServicesDropdownOpen(false);
                      }}
                    />
                  </li>
                ),
              )}
            </ul>
          </li>
          {primaryLinks.map((link) => (
            <li key={link.href}>
              <LandingNavLink {...link} />
            </li>
          ))}
          {isAdminRole(user?.role) ? (
            <li>
              <Link href={ADMIN_DASHBOARD_PATH}>Admin</Link>
            </li>
          ) : null}
        </ul>

        <div className="nav-cta">
          {!isLoaded ? (
            <span className="landing-nav-avatar-skeleton" aria-hidden />
          ) : isSignedIn && user ? (
            <div className="landing-nav-user">
              <HeaderUserMenu
                user={user}
                onLogout={() => void logout()}
                onMenuOpen={closeAll}
                variant="popover"
              />
            </div>
          ) : (
            <Link href="/sign-in" className="btn-ghost nav-cta-desktop">
              Connexion
            </Link>
          )}
          <Link href="/vehicules" className="btn-primary nav-cta-desktop">
            Réserver
          </Link>
          <button
            type="button"
            className="landing-nav-toggle"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <i className={`fas ${menuOpen ? "fa-times" : "fa-bars"}`} aria-hidden />
          </button>
        </div>
      </nav>

      {menuOpen ? (
        <>
          <button
            type="button"
            className="landing-nav-backdrop"
            aria-label="Fermer le menu"
            onClick={closeAll}
          />
          <div className="landing-nav-mobile">
            {mobileSearch}
            <ul>
              <li className="landing-nav-mobile-group">
                <button
                  type="button"
                  className="landing-nav-mobile-services-toggle"
                  aria-expanded={servicesOpen}
                  onClick={() => setServicesOpen((open) => !open)}
                >
                  Nos services
                  <i
                    className={`fas ${servicesOpen ? "fa-chevron-up" : "fa-chevron-down"}`}
                    aria-hidden
                  />
                </button>
                {servicesOpen ? (
                  <ul className="landing-nav-mobile-sub">
                    {SERVICES_DROPDOWN_ENTRIES.map((entry, index) =>
                      entry.type === "divider" ? (
                        <li key={`divider-m-${index}`} className="landing-nav-mobile-divider" aria-hidden />
                      ) : (
                        <li key={entry.href}>
                          <LandingNavLink href={entry.href} label={entry.label} onClick={closeAll} />
                        </li>
                      ),
                    )}
                  </ul>
                ) : null}
              </li>
              {primaryLinks.map((link) => (
                <li key={link.href}>
                  <LandingNavLink {...link} onClick={closeAll} />
                </li>
              ))}
              {isAdminRole(user?.role) ? (
                <li>
                  <Link href={ADMIN_DASHBOARD_PATH} onClick={closeAll}>
                    Tableau de bord admin
                  </Link>
                </li>
              ) : null}
              {isLoaded && !isSignedIn ? (
                <li>
                  <Link href="/sign-in" onClick={closeAll}>
                    Connexion
                  </Link>
                </li>
              ) : null}
              <li>
                <Link href="/vehicules" className="landing-nav-mobile-cta" onClick={closeAll}>
                  Réserver un véhicule
                </Link>
              </li>
            </ul>
          </div>
        </>
      ) : null}
    </header>
  );
}
