import { Suspense } from "react";
import { SmartSearchEngine } from "@/components/search/SmartSearchEngine";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata = buildSeoMetadata({
  title: "Rechercher une voiture de location",
  description:
    "Trouvez rapidement une voiture de location par ville, catégorie, marque ou modèle avec disponibilité et photos des véhicules.",
  path: "/recherche",
});

export default function RecherchePage() {
  return (
    <Suspense
      fallback={
        <div className="smart-search mx-auto max-w-6xl space-y-6 px-4 py-16 sm:px-6">
          <div className="gr-skeleton h-24" />
          <div className="gr-skeleton h-14" />
          <div className="gr-vehicle-grid gr-vehicle-grid--dense">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="gr-skeleton aspect-4/3 rounded-2xl" />
            ))}
          </div>
        </div>
      }
    >
      <SmartSearchEngine />
    </Suspense>
  );
}
