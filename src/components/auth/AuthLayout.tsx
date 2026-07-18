import type { ReactNode } from "react";
import { AuthBrand } from "@/components/auth/AuthBrand";
import { DEFAULT_APP_NAME } from "@/lib/public/brand";

type AuthLayoutProps = {
  variant: "sign-in" | "sign-up";
  children: ReactNode;
};

const showcase = {
  "sign-in": {
    eyebrow: "Espace membre",
    title: (
      <>
        Votre mobilité, <em>simplifiée</em>
      </>
    ),
    lead: "Accédez à vos réservations, contrats digitaux et assistance 24/7 en quelques secondes.",
    perks: [
      { icon: "fa-bolt", text: "Connexion en moins de 3 minutes" },
      { icon: "fa-shield-halved", text: "Paiement sécurisé & données protégées" },
      { icon: "fa-car-side", text: "Flotte premium en Côte d'Ivoire" },
    ],
  },
  "sign-up": {
    eyebrow: `Rejoignez ${DEFAULT_APP_NAME}`,
    title: (
      <>
        L&apos;excellence, <em>à portée de main</em>
      </>
    ),
    lead: "Créez votre compte et réservez berlines, SUV et véhicules avec chauffeur — tarifs en FCFA, sans surprise.",
    perks: [
      { icon: "fa-gift", text: "Bonus de bienvenue avec code parrain" },
      { icon: "fa-mobile-screen", text: "Réservation web ou par téléphone" },
      { icon: "fa-star", text: "Service premium 24h/24, 7j/7" },
    ],
  },
} as const;

export function AuthLayout({ variant, children }: AuthLayoutProps) {
  const content = showcase[variant];

  return (
    <div className="auth-premium">
      <aside className="auth-premium-showcase">
        <span className="auth-premium-glow auth-premium-glow--a" aria-hidden />
        <span className="auth-premium-glow auth-premium-glow--b" aria-hidden />
        <div className="auth-premium-showcase-inner">
          <AuthBrand />
          <div>
            <p className="auth-premium-eyebrow">{content.eyebrow}</p>
            <h2>{content.title}</h2>
            <p className="auth-premium-showcase-lead">{content.lead}</p>
            <ul className="auth-premium-perks">
              {content.perks.map((perk) => (
                <li key={perk.text}>
                  <span className="auth-premium-perk-icon">
                    <i className={`fas ${perk.icon}`} aria-hidden />
                  </span>
                  {perk.text}
                </li>
              ))}
            </ul>
          </div>
          <div className="auth-premium-stats">
            <div className="auth-premium-stat">
              <strong>24/7</strong>
              <span>Assistance & centre d&apos;appels</span>
            </div>
            <div className="auth-premium-stat">
              <strong>FCFA</strong>
              <span>Tarifs transparents</span>
            </div>
            <div className="auth-premium-stat">
              <strong>100%</strong>
              <span>Parcours digital</span>
            </div>
          </div>
        </div>
      </aside>

      <main className="auth-premium-main">
        <div className="auth-premium-main-top">
          <AuthBrand mobile />
        </div>
        <div className="auth-premium-card">{children}</div>
      </main>
    </div>
  );
}

