import { buildFleetMapPayload, checkParkingAtPoint, nearestChargingStation } from "@/lib/fleet/map-data";
import { computeLiveFuelLevel } from "@/lib/fleet/condition";
import { haversineKm } from "@/lib/fleet/geo";
import { RENTAL_ASSIST_CONFIG } from "@/lib/rental/config";
import type { Vehicle } from "@prisma/client";

export type RentalAlert = {
  id: string;
  type: "parking" | "traffic" | "fuel" | "geofence" | "charging";
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
};

function rushHourTrafficLevel(at = new Date()): "low" | "medium" | "high" {
  const h = at.getHours();
  const day = at.getDay();
  if (day === 0 || day === 6) return "low";
  if ((h >= 7 && h <= 9) || (h >= 17 && h <= 19)) return "high";
  if (h >= 11 && h <= 14) return "medium";
  return "low";
}

export async function buildRentalAlerts(input: {
  latitude: number;
  longitude: number;
  vehicle: Pick<Vehicle, "id" | "status" | "fuelLevel" | "fuelType" | "fuelUpdatedAt">;
  fuelAtPickup?: number | null;
  insideGeofence?: boolean;
  zoneName?: string;
}): Promise<RentalAlert[]> {
  const alerts: RentalAlert[] = [];
  const map = await buildFleetMapPayload();
  const parking = checkParkingAtPoint(input.latitude, input.longitude, map.parkingZones);

  if (parking.canPark || parking.canDropFreeFloating) {
    alerts.push({
      id: "parking-ok",
      type: "parking",
      severity: "info",
      title: "Stationnement autorisé",
      message: parking.zoneName
        ? `Vous êtes dans la zone « ${parking.zoneName} ».`
        : "Zone de stationnement compatible.",
    });
  } else {
    alerts.push({
      id: "parking-warn",
      type: "parking",
      severity: "warning",
      title: "Stationnement à vérifier",
      message:
        "Cette position n'est pas dans une zone de stationnement GoRide. Repérez une zone verte sur la carte.",
    });
  }

  const traffic = rushHourTrafficLevel();
  if (traffic === "high") {
    alerts.push({
      id: "traffic-high",
      type: "traffic",
      severity: "warning",
      title: "Trafic dense",
      message: "Heure de pointe détectée — prévoyez un temps de trajet allongé (+25 à 40 %).",
    });
  } else if (traffic === "medium") {
    alerts.push({
      id: "traffic-med",
      type: "traffic",
      severity: "info",
      title: "Trafic modéré",
      message: "Circulation fluide avec quelques ralentissements possibles.",
    });
  }

  if (input.insideGeofence === false && input.zoneName) {
    alerts.push({
      id: "geofence",
      type: "geofence",
      severity: "critical",
      title: "Hors zone autorisée",
      message: `Vous êtes hors de « ${input.zoneName} ». Revenez dans la zone de location.`,
    });
  }

  const fuel = computeLiveFuelLevel(input.vehicle);
  const pickup = input.fuelAtPickup ?? fuel.level;
  if (fuel.level <= RENTAL_ASSIST_CONFIG.fuelCriticalPercent) {
    alerts.push({
      id: "fuel-critical",
      type: "fuel",
      severity: "critical",
      title: `${fuel.label} très bas`,
      message: `Niveau estimé ${fuel.level} % (prise en main : ${pickup} %). Rechargez ou faites le plein avant de continuer.`,
    });
  } else if (fuel.level <= RENTAL_ASSIST_CONFIG.fuelWarningPercent) {
    alerts.push({
      id: "fuel-warn",
      type: "fuel",
      severity: "warning",
      title: `${fuel.label} bas`,
      message: `Niveau estimé ${fuel.level} %. Pensez à une station-service ou borne proche.`,
    });
  }

  if (input.vehicle.fuelType === "electrique") {
    const nearest = nearestChargingStation(input.latitude, input.longitude, map.chargingStations);
    if (nearest && nearest.distanceKm < 8) {
      alerts.push({
        id: "charging-near",
        type: "charging",
        severity: "info",
        title: "Borne à proximité",
        message: `${nearest.station.name} à ${nearest.distanceKm.toFixed(1)} km (${nearest.station.availableSlots} place(s)).`,
      });
    }
  }

  return alerts;
}

export function estimateTrafficDelayFactor(at = new Date()): number {
  const level = rushHourTrafficLevel(at);
  if (level === "high") return 1.35;
  if (level === "medium") return 1.12;
  return 1;
}

export function distanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  return haversineKm(a.latitude, a.longitude, b.latitude, b.longitude);
}
