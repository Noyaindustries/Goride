import { ChauffeurApp } from "@/components/chauffeur/ChauffeurApp";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Espace Chauffeur Premium",
  description: "Cockpit professionnel pour chauffeurs GoRide : missions, revenus et disponibilité.",
};

export default function ChauffeurPage() {
  return <ChauffeurApp />;
}
