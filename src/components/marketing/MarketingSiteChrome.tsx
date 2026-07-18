import { LandingNav } from "@/components/home/LandingNav";

/** Enveloppe pages marketing : une seule barre de navigation (comme l’accueil). */
export function MarketingSiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing marketing-site-chrome">
      <LandingNav />
      <div className="marketing-site-chrome__main">{children}</div>
    </div>
  );
}
