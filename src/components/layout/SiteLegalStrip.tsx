import Link from "next/link";

const LINKS: { href: string; label: string }[] = [
  { href: "/legal", label: "Espace juridique" },
  { href: "/legal/mentions-legales", label: "Mentions légales" },
  { href: "/legal/conditions-location", label: "CGL" },
  { href: "/legal/conditions-utilisation", label: "CGU" },
  { href: "/legal/politique-confidentialite", label: "Confidentialité" },
  { href: "/legal/politique-cookies", label: "Cookies" },
  { href: "/legal/politique-annulation", label: "Annulation" },
  { href: "/legal/politique-assurance", label: "Assurance" },
  { href: "/legal/politique-paiement", label: "Paiement" },
];

export function SiteLegalStrip() {
  return (
    <footer className="site-legal-strip" aria-label="Liens juridiques">
      <div className="site-legal-strip__inner">
        {LINKS.map((link, i) => (
          <span key={link.href} className="inline-flex items-center gap-3">
            {i > 0 ? <span className="site-legal-strip__sep" aria-hidden>
                ·
              </span> : null}
            <Link href={link.href}>{link.label}</Link>
          </span>
        ))}
      </div>
    </footer>
  );
}
