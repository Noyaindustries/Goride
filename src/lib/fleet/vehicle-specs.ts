import type { FuelType, Transmission } from "@prisma/client";

export type VehicleTechnicalSpecs = {
  engine: string;
  powerHp: number;
  torqueNm?: number;
  displacementL?: number;
  consumptionL100?: number;
  co2gKm?: number;
  acceleration0to100?: number;
  topSpeedKmh?: number;
  trunkLiters?: number;
  weightKg?: number;
  drivetrain?: string;
  safetyRating?: string;
};

export type InteriorHotspot = {
  id: string;
  label: string;
  x: number;
  y: number;
  description?: string;
};

export function buildDefaultSpecs(input: {
  brand: string;
  model: string;
  year: number;
  category: string;
  fuelType: FuelType;
  transmission: Transmission;
  seats: number;
}): VehicleTechnicalSpecs {
  const electric = input.fuelType === "electrique";
  const premium =
    input.category === "premium" ||
    input.category === "luxe" ||
    input.category === "electrique";

  const powerHp = electric
    ? premium
      ? 283
      : 150
    : premium
      ? 204
      : input.category === "suv"
        ? 180
        : 90;

  return {
    engine: electric
      ? "Moteur électrique"
      : `${premium ? 2.0 : 1.2} L ${input.fuelType === "diesel" ? "diesel" : "essence"}`,
    powerHp,
    torqueNm: electric ? 420 : premium ? 300 : 185,
    displacementL: electric ? undefined : premium ? 2.0 : 1.2,
    consumptionL100: electric ? undefined : premium ? 6.2 : 5.1,
    co2gKm: electric ? 0 : premium ? 142 : 118,
    acceleration0to100: electric ? (premium ? 5.6 : 7.8) : premium ? 7.9 : 11.2,
    topSpeedKmh: electric ? (premium ? 225 : 180) : premium ? 230 : 185,
    trunkLiters:
      input.category === "suv" ? 520 : input.category === "compacte" ? 311 : 391,
    weightKg: electric ? 1850 : premium ? 1620 : 1180,
    drivetrain: input.category === "suv" ? "4x4 optionnel" : "Traction avant",
    safetyRating: "5 étoiles Euro NCAP",
  };
}

export function defaultInteriorHotspots(): InteriorHotspot[] {
  return [
    { id: "dash", label: "Tableau de bord", x: 48, y: 38, description: "Écran tactile & instrumentation numérique" },
    { id: "wheel", label: "Volant", x: 32, y: 52, description: "Commandes multifonctions & régulateur" },
    { id: "seats", label: "Sièges", x: 58, y: 62, description: "Sellerie confort, réglages manuels ou électriques" },
    { id: "console", label: "Console centrale", x: 50, y: 72, description: "Chargeur sans fil, USB, rangements" },
  ];
}

export function buildPanorama360FromGallery(gallery: string[]): string[] {
  if (gallery.length === 0) return [];
  const frames: string[] = [];
  for (let i = 0; i < 24; i++) {
    frames.push(gallery[i % gallery.length]!);
  }
  return frames;
}
