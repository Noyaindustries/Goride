import { FleetMapView } from "@/components/map/FleetMapView";
import { buildSeoMetadata } from "@/lib/seo/site";

export const dynamic = "force-dynamic";

export const metadata = buildSeoMetadata({
  title: "Carte de la flotte GoRide",
  description:
    "Consultez la carte de la flotte GoRide, les zones de prise en charge et les véhicules disponibles selon les agences.",
  path: "/carte",
});

export default function CartePage() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10">
      <FleetMapView />
    </div>
  );
}
