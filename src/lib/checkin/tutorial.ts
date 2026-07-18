import { defaultInteriorHotspots } from "@/lib/fleet/vehicle-specs";
import type { TutorialStep } from "@/lib/checkin/types";

type VehicleTutorialInput = {
  brand: string;
  model: string;
  fuelType: string;
  transmission: string;
  features: string[];
  interiorHotspots?: unknown;
};

export function buildVehicleTutorialSteps(vehicle: VehicleTutorialInput): TutorialStep[] {
  const steps: TutorialStep[] = [
    {
      id: "welcome",
      title: "Bienvenue à bord",
      body: `Vous conduisez un ${vehicle.brand} ${vehicle.model}. Prenez 2 minutes pour découvrir les commandes essentielles.`,
      icon: "fa-car",
    },
    {
      id: "start",
      title: "Démarrage",
      body:
        vehicle.fuelType === "electrique"
          ? "Pédale de frein enfoncée, bouton Power, sélecteur D/R. Branchez le véhicule sur borne compatible si besoin."
          : "Pédale de frein, bouton Start/Stop ou clé. Attendez le rétroéclairage du tableau de bord.",
      icon: "fa-power-off",
    },
    {
      id: "gear",
      title: "Transmission",
      body:
        vehicle.transmission === "automatique"
          ? "Levier en D pour avancer, R pour marche arrière, P pour stationnement. Ne roulez pas en P."
          : "Passez les vitesses en relâchant l'embrayage progressivement. R pour marche arrière.",
      icon: "fa-gears",
    },
    {
      id: "media",
      title: "Multimédia & GPS",
      body: "Connectez votre téléphone en Bluetooth ou USB. Utilisez l'écran tactile pour la navigation et les appels mains libres.",
      icon: "fa-mobile-screen",
    },
    {
      id: "safety",
      title: "Sécurité",
      body: "Ceintures pour tous les passagers, limites de vitesse, mode nuit des rétroviseurs. En cas d'urgence : 180 / 112.",
      icon: "fa-shield-halved",
    },
  ];

  const hotspots = Array.isArray(vehicle.interiorHotspots)
    ? (vehicle.interiorHotspots as { id: string; label: string; description?: string }[])
  : defaultInteriorHotspots();

  for (const spot of hotspots.slice(0, 4)) {
    steps.push({
      id: `hotspot_${spot.id}`,
      title: spot.label,
      body: spot.description ?? `Repère intérieur : ${spot.label}.`,
      icon: "fa-circle-info",
    });
  }

  for (const feature of vehicle.features.slice(0, 3)) {
    steps.push({
      id: `feature_${feature.replace(/\s+/g, "_").slice(0, 24)}`,
      title: feature,
      body: `Équipement inclus sur ce véhicule : ${feature}.`,
      icon: "fa-star",
    });
  }

  steps.push({
    id: "end",
    title: "Prêt à partir",
    body: "Vous pouvez activer la clé virtuelle et démarrer votre trajet. Bonne route avec GoRide !",
    icon: "fa-flag-checkered",
  });

  return steps;
}

export function tutorialProgressFromJson(raw: unknown): string[] {
  if (!raw || typeof raw !== "object") return [];
  const ids = (raw as { completedIds?: unknown }).completedIds;
  if (!Array.isArray(ids)) return [];
  return ids.filter((id): id is string => typeof id === "string");
}
