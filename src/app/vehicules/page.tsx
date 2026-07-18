import type { Metadata } from "next";
import { Suspense } from "react";
import { VehicleCatalog } from "@/components/vehicles/VehicleCatalog";
import { buildSeoMetadata } from "@/lib/seo/site";

export const metadata: Metadata = buildSeoMetadata({
  title: "Location de voiture à Abidjan",
  description:
    "Comparez les véhicules GoRide disponibles en Côte d'Ivoire : citadines, SUV, premium et électriques avec réservation en ligne sécurisée.",
  path: "/vehicules",
});

export const dynamic = "force-dynamic";

export default function VehiculesPage() {
  return (
    <div className="mx-auto max-w-6xl px-3 py-6 sm:px-6 sm:py-10">
      <h1 className="sr-only">Catalogue véhicules</h1>
      <Suspense
        fallback={
          <div className="gr-vehicle-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="gr-skeleton h-80" />
            ))}
          </div>
        }
      >
        <VehicleCatalog />
      </Suspense>
    </div>
  );
}
