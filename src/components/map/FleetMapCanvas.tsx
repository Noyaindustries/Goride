"use client";

import { Circle, MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import type {
  FleetMapChargingStation,
  FleetMapParkingZone,
  FleetMapVehicle,
} from "@/lib/fleet/map-data";
import { chargingDivIcon, vehicleDivIcon } from "@/components/map/map-icons";
import "leaflet/dist/leaflet.css";

const ZONE_STYLE: Record<
  string,
  { color: string; fillColor: string; fillOpacity: number }
> = {
  free_floating: { color: "#2563eb", fillColor: "#3b82f6", fillOpacity: 0.08 },
  stationnement: { color: "#059669", fillColor: "#10b981", fillOpacity: 0.12 },
  agence: { color: "#047857", fillColor: "#34d399", fillOpacity: 0.18 },
};

type FleetMapCanvasProps = {
  center: [number, number];
  zoom: number;
  vehicles: FleetMapVehicle[];
  parkingZones: FleetMapParkingZone[];
  chargingStations: FleetMapChargingStation[];
  showZones: boolean;
  showCharging: boolean;
  onVehicleSelect?: (id: string) => void;
};

export function FleetMapCanvas({
  center,
  zoom,
  vehicles,
  parkingZones,
  chargingStations,
  showZones,
  showCharging,
  onVehicleSelect,
}: FleetMapCanvasProps) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      className="h-full w-full rounded-2xl z-0"
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {showZones
        ? parkingZones.map((zone) => {
            const style = ZONE_STYLE[zone.type] ?? ZONE_STYLE.stationnement;
            return (
              <Circle
                key={zone.id}
                center={[zone.centerLat, zone.centerLng]}
                radius={zone.radiusKm * 1000}
                pathOptions={style}
              >
                <Popup>
                  <strong>{zone.name}</strong>
                  <br />
                  {zone.type === "free_floating"
                    ? "Free-floating — prise / dépose libre"
                    : zone.type === "stationnement"
                      ? "Zone de stationnement autorisée"
                      : "Zone agence"}
                </Popup>
              </Circle>
            );
          })
        : null}

      {showCharging
        ? chargingStations.map((s) => (
            <Marker
              key={s.id}
              position={[s.latitude, s.longitude]}
              icon={chargingDivIcon(s.availableSlots, s.totalSlots)}
            >
              <Popup>
                <strong>{s.name}</strong>
                <br />
                {s.powerKw} kW · {s.availableSlots}/{s.totalSlots} places
                <br />
                {s.connectorTypes.join(", ")}
              </Popup>
            </Marker>
          ))
        : null}

      {vehicles.map((v) => (
        <Marker
          key={v.id}
          position={[v.latitude, v.longitude]}
          icon={vehicleDivIcon(v.status, v.available, v.liveGps)}
          eventHandlers={{
            click: () => onVehicleSelect?.(v.id),
          }}
        >
          <Popup>
            <strong>
              {v.label}
              {v.liveGps ? " · GPS live" : ""}
            </strong>
            <br />
            {v.agencyCity} · {v.status}
            <br />
            {v.available ? "Disponible" : "Indisponible"} · {v.fuelLevel}%
            {v.fuelType === "electrique" ? " charge" : " carburant"} · {v.mileage.toLocaleString("fr-FR")} km
            <br />
            <a href={`/vehicules/${v.id}`} className="text-emerald-700 underline">
              Voir la fiche
            </a>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
