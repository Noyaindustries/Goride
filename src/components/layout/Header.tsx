"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppLogo } from "@/components/brand/AppLogo";
import { BookingCartLink } from "@/components/layout/BookingCartLink";
import { HeaderAuthSlot } from "@/components/layout/HeaderAuthSlot";
import { useAuth } from "@/components/providers/AuthProvider";
import { ADMIN_DASHBOARD_PATH, isAdminRole } from "@/lib/auth/roles";

type NavLink = { href: string; label: string };

const serviceMenuLinks: NavLink[] = [
  { href: "/carte", label: "Carte" },
  { href: "/recherche", label: "Recherche" },
  { href: "/support", label: "Aide" },
  { href: "/vehicules", label: "Réserver" },
];

const primaryLinks: NavLink[] = [{ href: "/a-propos", label: "À propos" }];

export function Header() {
  const pathname = usePathname();
  const isAuthPage = pathname.startsWith("/sign-up") || pathname.startsWith("/sign-in");
  const { user, isLoaded, isSignedIn, logout } = useAuth();
  const hideGuestAuthNavLinks = isAuthPage && !isSignedIn;
  const [menuOpen, setMenuOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const [servicesMobileOpen, setServicesMobileOpen] = useState(false);
  const servicesRef = useRef<HTMLDivElement>(null);

  const closeMenus = useCallback(() => {
    setMenuOpen(false);
    setServicesDropdownOpen(false);
    setServicesMobileOpen(false);
  }, []);

  useEffect(() => {
    closeMenus();
  }, [pathname, closeMenus]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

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

  function isActive(href: string) {
    return href === "/"
      ? pathname === "/"
      : pathname === href || pathname.startsWith(`${href}/`);
  }

  const servicesActive = serviceMenuLinks.some((link) => isActive(link.href));

  const navLinkClass = (href: string) =>
    `block rounded-lg px-3 py-2.5 text-sm font-medium transition ${
      isActive(href)
        ? "bg-emerald-50 text-emerald-800"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  const desktopNavLinkClass = (href: string) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive(href)
        ? "bg-emerald-50 text-emerald-800"
        : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-200/80 bg-white shadow-sm md:bg-white/95 md:backdrop-blur-md">
      <div className="mx-auto flex h-14 min-h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-3 sm:px-6">
        <AppLogo href="/" variant="header" onClick={closeMenus} />

        <nav className="hidden items-center gap-1 md:flex lg:gap-2" aria-label="Navigation principale">
          <div
            ref={servicesRef}
            className="relative"
            onMouseEnter={() => setServicesDropdownOpen(true)}
            onMouseLeave={() => setServicesDropdownOpen(false)}
          >
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                servicesActive || servicesDropdownOpen
                  ? "bg-emerald-50 text-emerald-800"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
              }`}
              aria-expanded={servicesDropdownOpen}
              aria-haspopup="true"
              onClick={() => setServicesDropdownOpen((open) => !open)}
            >
              Services
              <i
                className={`fas fa-chevron-down text-[10px] transition ${servicesDropdownOpen ? "rotate-180" : ""}`}
                aria-hidden
              />
            </button>
            <ul
              role="menu"
              className={`absolute left-0 top-full z-50 mt-1 min-w-[11rem] rounded-xl border border-zinc-200 bg-white py-1 shadow-lg transition ${
                servicesDropdownOpen
                  ? "visible translate-y-0 opacity-100"
                  : "invisible -translate-y-1 opacity-0 pointer-events-none"
              }`}
            >
              {serviceMenuLinks.map((link) => (
                <li key={link.href} role="none">
                  <Link
                    href={link.href}
                    role="menuitem"
                    className={`block px-3 py-2 text-sm transition ${
                      isActive(link.href)
                        ? "bg-emerald-50 font-medium text-emerald-800"
                        : "text-zinc-700 hover:bg-zinc-50"
                    }`}
                    onClick={() => setServicesDropdownOpen(false)}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {primaryLinks.map((link) => (
            <Link key={link.href} href={link.href} className={desktopNavLinkClass(link.href)}>
              {link.label}
            </Link>
          ))}
          {isAdminRole(user?.role) && (
            <Link
              href={ADMIN_DASHBOARD_PATH}
              className="rounded-lg px-3 py-2 text-sm font-medium text-violet-700 transition hover:bg-violet-50"
            >
              Admin
            </Link>
          )}
          {user?.role === "chauffeur" && (
            <Link
              href="/chauffeur"
              className="rounded-lg px-3 py-2 text-sm font-medium text-amber-800 transition hover:bg-amber-50"
            >
              Chauffeur
            </Link>
          )}
          {isLoaded && isSignedIn ? (
            <Link
              href="/hote"
              className="rounded-lg px-3 py-2 text-sm font-medium text-teal-800 transition hover:bg-teal-50"
            >
              Louer ma voiture
            </Link>
          ) : null}
          <BookingCartLink className="booking-cart-link booking-cart-link--desktop" />
          <HeaderAuthSlot
            variant="desktop"
            isLoaded={isLoaded}
            isSignedIn={isSignedIn}
            hideGuestAuthNavLinks={hideGuestAuthNavLinks}
            user={user}
            onLogout={() => void logout()}
          />
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <BookingCartLink className="booking-cart-link booking-cart-link--mobile" />
          <HeaderAuthSlot
            variant="mobile-compact"
            isLoaded={isLoaded}
            isSignedIn={isSignedIn}
            hideGuestAuthNavLinks={hideGuestAuthNavLinks}
            user={user}
            onLogout={() => void logout()}
            onMenuOpen={closeMenus}
          />
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 transition hover:bg-zinc-100"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <i className={`fas ${menuOpen ? "fa-times" : "fa-bars"}`} aria-hidden />
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div
          id="mobile-nav"
          className="fixed inset-0 top-14 z-40 bg-black/30 md:hidden"
          onClick={closeMenus}
          aria-hidden
        />
      ) : null}

      <nav
        id="mobile-nav-panel"
        className={`fixed left-0 right-0 top-14 z-50 overflow-y-auto border-t border-zinc-200 bg-white px-4 py-4 shadow-lg transition-all duration-200 md:hidden ${
          menuOpen
            ? "visible max-h-[calc(100dvh-3.5rem)] opacity-100"
            : "pointer-events-none invisible max-h-0 opacity-0"
        }`}
        aria-label="Navigation mobile"
        aria-hidden={!menuOpen}
      >
        <div className="flex flex-col gap-1">
          <div className="rounded-lg border border-zinc-100">
            <button
              type="button"
              className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              aria-expanded={servicesMobileOpen}
              onClick={() => setServicesMobileOpen((open) => !open)}
            >
              <span className={servicesActive ? "text-emerald-800" : undefined}>Services</span>
              <i
                className={`fas text-xs text-zinc-400 ${servicesMobileOpen ? "fa-chevron-up" : "fa-chevron-down"}`}
                aria-hidden
              />
            </button>
            {servicesMobileOpen ? (
              <ul className="border-t border-zinc-100 pb-1">
                {serviceMenuLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={navLinkClass(link.href)} onClick={closeMenus}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {primaryLinks.map((link) => (
            <Link key={link.href} href={link.href} className={navLinkClass(link.href)} onClick={closeMenus}>
              {link.label}
            </Link>
          ))}
          {isAdminRole(user?.role) && (
            <Link
              href={ADMIN_DASHBOARD_PATH}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-violet-700 hover:bg-violet-50"
              onClick={closeMenus}
            >
              Tableau de bord admin
            </Link>
          )}
          {user?.role === "chauffeur" && (
            <Link
              href="/chauffeur"
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-amber-800 hover:bg-amber-50"
              onClick={closeMenus}
            >
              Espace Chauffeur
            </Link>
          )}
          {isLoaded && isSignedIn ? (
            <Link
              href="/hote"
              className="block rounded-lg px-3 py-2.5 text-sm font-medium text-teal-800 hover:bg-teal-50"
              onClick={closeMenus}
            >
              Louer ma voiture
            </Link>
          ) : null}
          <HeaderAuthSlot
            variant="mobile-menu"
            isLoaded={isLoaded}
            isSignedIn={isSignedIn}
            hideGuestAuthNavLinks={hideGuestAuthNavLinks}
            user={user}
            onLogout={() => void logout()}
            onNavigate={closeMenus}
          />
        </div>
      </nav>
    </header>
  );
}
