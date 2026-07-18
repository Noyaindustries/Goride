"use client";

import { MapContainer, Marker, Polyline, Popup, TileLayer } from "react-leaflet";
import { vehicleDivIcon } from "@/components/map/map-icons";
import type { NavigationRoute } from "@/lib/rental/navigation";
import "leaflet/dist/leaflet.css";

type ActiveRentalMapProps = {
  center: [number, number];
  vehicleLabel: string;
  route?: NavigationRoute | null;
  destination?: { latitude: number; longitude: number; label: string } | null;
};

export function ActiveRentalMap({
  center,
  vehicleLabel,
  route,
  destination,
}: ActiveRentalMapProps) {
  const positions = route?.geometry ?? [center];

  return (
    <MapContainer center={center} zoom={14} className="h-72 w-full rounded-2xl z-0" scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {positions.length >= 2 ? (
        <Polyline positions={positions} pathOptions={{ color: "#059669", weight: 5, opacity: 0.85 }} />
      ) : null}
      <Marker position={center} icon={vehicleDivIcon("en_location", true, true)}>
        <Popup>
          <strong>{vehicleLabel}</strong>
          <br />
          Position véhicule
        </Popup>
      </Marker>
      {destination ? (
        <Marker position={[destination.latitude, destination.longitude]}>
          <Popup>
            <strong>{destination.label}</strong>
            <br />
            Destination
          </Popup>
        </Marker>
      ) : null}
    </MapContainer>
  );
}
