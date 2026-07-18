"use client";

import type { VehicleTechnicalSpecs } from "@/lib/fleet/vehicle-specs";

type VehicleSpecsSheetProps = {
  specs: VehicleTechnicalSpecs;
  color?: string | null;
  description?: string | null;
};

export function VehicleSpecsSheet({ specs, color, description }: VehicleSpecsSheetProps) {
  const rows: { label: string; value: string }[] = [
    { label: "Motorisation", value: specs.engine },
    { label: "Puissance", value: `${specs.powerHp} ch` },
    ...(specs.torqueNm ? [{ label: "Couple", value: `${specs.torqueNm} Nm` }] : []),
    ...(specs.displacementL
      ? [{ label: "Cylindrée", value: `${specs.displacementL} L` }]
      : []),
    ...(specs.consumptionL100
      ? [{ label: "Consommation", value: `${specs.consumptionL100} L/100 km` }]
      : []),
    ...(specs.co2gKm !== undefined
      ? [{ label: "Émissions CO₂", value: `${specs.co2gKm} g/km` }]
      : []),
    ...(specs.acceleration0to100
      ? [{ label: "0-100 km/h", value: `${specs.acceleration0to100} s` }]
      : []),
    ...(specs.topSpeedKmh ? [{ label: "Vitesse max.", value: `${specs.topSpeedKmh} km/h` }] : []),
    ...(specs.trunkLiters ? [{ label: "Coffre", value: `${specs.trunkLiters} L` }] : []),
    ...(specs.weightKg ? [{ label: "Poids", value: `${specs.weightKg} kg` }] : []),
    ...(specs.drivetrain ? [{ label: "Transmission", value: specs.drivetrain }] : []),
    ...(specs.safetyRating ? [{ label: "Sécurité", value: specs.safetyRating }] : []),
    ...(color ? [{ label: "Couleur", value: color }] : []),
  ];

  return (
    <div className="space-y-4">
      {description ? (
        <p className="text-sm leading-relaxed text-zinc-600">{description}</p>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <div key={row.label} className="rounded-xl border border-zinc-100 bg-zinc-50 px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-zinc-500">{row.label}</p>
            <p className="mt-1 font-medium text-zinc-900">{row.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
