"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { BookingAvailabilityCalendar } from "@/components/bookings/BookingAvailabilityCalendar";
import { AddToCartButton } from "@/components/bookings/AddToCartButton";
import { BookingPanel } from "@/components/vehicles/BookingPanel";
import { Vehicle360Viewer } from "@/components/vehicles/Vehicle360Viewer";
import { VehicleCard, type VehicleListItem } from "@/components/vehicles/VehicleCard";
import { VehicleConditionPanel } from "@/components/vehicles/VehicleConditionPanel";
import { VehicleHistoryTimeline } from "@/components/vehicles/VehicleHistoryTimeline";
import { VehicleImageGallery } from "@/components/vehicles/VehicleImageGallery";
import { VehicleInteriorTour } from "@/components/vehicles/VehicleInteriorTour";
import { VehicleSpecsSheet } from "@/components/vehicles/VehicleSpecsSheet";
import type { InteriorHotspot, VehicleTechnicalSpecs } from "@/lib/fleet/vehicle-specs";
import { resolveVehicleImageGallery } from "@/lib/vehicle-images";
import {
  formatCategory,
  formatFuel,
  formatMileage,
  formatTransmission,
  formatVehicleStatus,
} from "@/lib/format";
import { parseCatalogRentalType } from "@/lib/public/services-content";
import type { RentalType } from "@/lib/booking-options";

type VehicleDetail = {
  id: string;
  brand: string;
  model: string;
  year: number;
  category: string;
  transmission: string;
  fuelType: string;
  seats: number;
  doors: number;
  pricePerDay: number;
  defaultRentalType?: RentalType;
  currency: string;
  status: string;
  mileage: number;
  fuelLevel: number;
  imageUrl?: string | null;
  imageUrls?: string[];
  images?: string[];
  panorama360Urls?: string[];
  interiorTourUrl?: string | null;
  interiorHotspots?: InteriorHotspot[];
  specs?: VehicleTechnicalSpecs;
  description?: string | null;
  color?: string | null;
  availableForDates?: boolean;
  features: string[];
  licensePlateMasked: string;
  agency: {
    id: string;
    name: string;
    city: string;
    address: string;
    latitude: number;
    longitude: number;
    phone?: string | null;
  };
  similar: VehicleListItem[];
};

const STATUS_STYLES: Record<string, string> = {
  disponible: "bg-emerald-100 text-emerald-800",
  reserve: "bg-amber-100 text-amber-800",
  en_location: "bg-sky-100 text-sky-800",
  maintenance: "bg-orange-100 text-orange-800",
  hors_service: "bg-red-100 text-red-800",
};

type VehicleDetailViewProps = {
  vehicleId: string;
  initialStart?: string;
  initialEnd?: string;
  initialCity?: string;
  initialRentalType?: string;
};

export function VehicleDetailView({
  vehicleId,
  initialStart,
  initialEnd,
  initialCity,
  initialRentalType,
}: VehicleDetailViewProps) {
  const presetRentalType: RentalType | undefined = parseCatalogRentalType(initialRentalType);
  const [vehicle, setVehicle] = useState<VehicleDetail | null | undefined>(
    undefined
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (initialStart) params.set("start", initialStart);
    if (initialEnd) params.set("end", initialEnd);
    const qs = params.toString();
    void fetch(`/api/vehicles/${vehicleId}${qs ? `?${qs}` : ""}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setVehicle);
  }, [vehicleId, initialStart, initialEnd]);

  if (vehicle === undefined) {
    return <VehicleDetailSkeleton />;
  }

  if (!vehicle) {
    return (
      <p className="rounded-2xl border border-dashed border-zinc-300 p-12 text-center text-zinc-600">
        Véhicule introuvable.
      </p>
    );
  }

  const isBookable =
    vehicle.status === "disponible" &&
    (vehicle.availableForDates === undefined || vehicle.availableForDates === true);
  const isElectric = vehicle.fuelType === "electrique";
  const galleryImages =
    vehicle.images && vehicle.images.length > 0
      ? vehicle.images
      : vehicle.imageUrls && vehicle.imageUrls.length > 0
        ? vehicle.imageUrls
        : resolveVehicleImageGallery(
            vehicle.brand,
            vehicle.model,
            vehicle.category,
            vehicle.imageUrl,
            vehicle.imageUrls,
          );

  return (
    <div className="vehicle-detail vehicle-detail--premium space-y-6 sm:space-y-8">
      <nav className="vehicle-detail__breadcrumb flex flex-wrap items-center gap-2 text-sm text-zinc-500">
        <Link href="/" className="hover:text-emerald-700">
          Accueil
        </Link>
        <span aria-hidden>/</span>
        <Link href="/vehicules" className="hover:text-emerald-700">
          Véhicules
        </Link>
        <span aria-hidden>/</span>
        <span className="font-medium text-zinc-800">
          {vehicle.brand} {vehicle.model}
        </span>
      </nav>

      <div className="vehicle-detail__layout grid gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="vehicle-detail__main space-y-6 lg:col-span-2">
          <VehicleImageGallery
            images={galleryImages}
            alt={`${vehicle.brand} ${vehicle.model}`}
            badges={
              <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-zinc-800 shadow-sm">
                  {formatCategory(vehicle.category)}
                </span>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${STATUS_STYLES[vehicle.status] ?? "bg-zinc-100 text-zinc-700"}`}
                >
                  {formatVehicleStatus(vehicle.status)}
                </span>
              </div>
            }
          />

          {vehicle.panorama360Urls && vehicle.panorama360Urls.length > 1 ? (
            <Section title="Vue 360° extérieure">
              <Vehicle360Viewer
                frames={vehicle.panorama360Urls}
                alt={`${vehicle.brand} ${vehicle.model}`}
              />
            </Section>
          ) : null}

          {vehicle.interiorTourUrl ? (
            <Section title="Visite virtuelle intérieure">
              <VehicleInteriorTour
                imageUrl={vehicle.interiorTourUrl}
                alt={`Habitacle ${vehicle.brand} ${vehicle.model}`}
                hotspots={vehicle.interiorHotspots ?? []}
              />
            </Section>
          ) : null}

          {vehicle.specs ? (
            <Section title="Fiche technique détaillée">
              <VehicleSpecsSheet
                specs={vehicle.specs}
                color={vehicle.color}
                description={vehicle.description}
              />
            </Section>
          ) : null}

          <div className="vehicle-detail__summary rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
            <p className="vehicle-detail__eyebrow">
              <i className="fas fa-gem" aria-hidden /> Signature GoRide
            </p>
            <h1 className="vehicle-detail__title text-2xl font-bold text-zinc-900 sm:text-3xl">
              {vehicle.brand} {vehicle.model}
            </h1>
            <p className="vehicle-detail__meta mt-2 text-zinc-500">
              {vehicle.year} · {vehicle.agency.city} · Immat.{" "}
              {vehicle.licensePlateMasked}
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Spec label="Transmission" value={formatTransmission(vehicle.transmission)} />
              <Spec label="Carburant" value={formatFuel(vehicle.fuelType)} />
              <Spec label="Places" value={String(vehicle.seats)} />
              <Spec label="Portes" value={String(vehicle.doors)} />
              <Spec label="Kilométrage" value={formatMileage(vehicle.mileage)} />
              <Spec
                label={isElectric ? "Charge" : "Niveau carburant"}
                value={`${vehicle.fuelLevel} %`}
              />
            </div>

            <FuelLevelBar level={vehicle.fuelLevel} electric={isElectric} />
          </div>

          {vehicle.features.length > 0 && (
            <Section title="Équipements inclus">
              <div className="flex flex-wrap gap-2">
                {vehicle.features.map((feature) => (
                  <span
                    key={feature}
                    className="rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900"
                  >
                    {feature}
                  </span>
                ))}
              </div>
            </Section>
          )}

          <VehicleConditionPanel vehicleId={vehicleId} />

          <Section title="Historique du véhicule">
            <VehicleHistoryTimeline vehicleId={vehicleId} />
          </Section>

          <Section title="Conditions de location">
            <ul className="space-y-2 text-sm text-zinc-600">
              <li>· Permis valide depuis au moins 1 an, âge minimum 21 ans</li>
              <li>· Assurance responsabilité civile incluse — voir politique d&apos;assurance</li>
              <li>· Caution par empreinte bancaire à la prise en charge (montant sur le devis TTC)</li>
              <li>
                · Restitution avec le même niveau de{" "}
                {isElectric ? "charge" : "carburant"}, sauf option plein
              </li>
              <li>· Annulation gratuite jusqu&apos;à 48 h avant le début (offre flexible)</li>
            </ul>
            <p className="mt-3 text-sm">
              <Link href="/legal/conditions-location" className="font-semibold text-amber-700 underline">
                Conditions Générales de Location
              </Link>
              {" · "}
              <Link href="/legal/politique-annulation" className="font-semibold text-amber-700 underline">
                Annulation
              </Link>
              {" · "}
              <Link href="/legal/politique-assurance" className="font-semibold text-amber-700 underline">
                Assurance
              </Link>
            </p>
          </Section>
        </div>

        <div className="vehicle-detail__side space-y-4 lg:sticky lg:top-6 lg:self-start">
          {!isBookable && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {vehicle.availableForDates === false
                ? "Ce véhicule n'est pas disponible sur les dates sélectionnées."
                : `Ce véhicule n'est pas disponible à la réservation pour le moment (${formatVehicleStatus(vehicle.status).toLowerCase()}).`}
            </p>
          )}
          {isBookable && vehicle.availableForDates && initialStart && initialEnd ? (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              Disponible pour vos dates du {initialStart} au {initialEnd}.
            </p>
          ) : null}

          <BookingAvailabilityCalendar vehicleId={vehicleId} showForecast />

          {isBookable ? (
            <div className="vehicle-detail__multi rounded-xl border border-zinc-200 bg-zinc-50 p-4">
              <p className="text-sm font-medium text-zinc-800">Réservation multi-véhicules</p>
              <p className="mt-1 text-xs text-zinc-500">
                Ajoutez ce véhicule à votre sélection pour réserver plusieurs modèles sur le même
                créneau.
              </p>
              <div className="mt-3">
                <AddToCartButton
                  vehicle={{
                    id: vehicle.id,
                    brand: vehicle.brand,
                    model: vehicle.model,
                    year: vehicle.year,
                    category: vehicle.category,
                    transmission: vehicle.transmission,
                    fuelType: vehicle.fuelType,
                    seats: vehicle.seats,
                    pricePerDay: vehicle.pricePerDay,
                    defaultRentalType: vehicle.defaultRentalType,
                    currency: vehicle.currency,
                    fuelLevel: vehicle.fuelLevel,
                    imageUrl: vehicle.imageUrl,
                    agencyCity: vehicle.agency.city,
                    features: vehicle.features,
                  }}
                  className="btn btn-outline w-full justify-center gap-2 py-2.5 text-sm"
                />
              </div>
            </div>
          ) : null}

          <BookingPanel
            vehicleId={vehicleId}
            initialStartDate={initialStart}
            initialEndDate={initialEnd}
            initialPickupCity={initialCity}
            initialRentalType={presetRentalType ?? vehicle.defaultRentalType}
            disabled={!isBookable}
          />
        </div>
      </div>

      {vehicle.similar.length > 0 && (
        <Section title="Véhicules similaires" variant="suggestions">
          <div className="gr-vehicle-grid">
            {vehicle.similar.map((v) => (
              <VehicleCard key={v.id} vehicle={v} hideImageOverlay />
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function Section({
  title,
  children,
  variant,
}: {
  title: string;
  children: ReactNode;
  variant?: "suggestions";
}) {
  return (
    <section
      className={`vehicle-detail-section rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm ${
        variant === "suggestions" ? "vehicle-detail-section--suggestions" : ""
      }`}
    >
      <h2 className="vehicle-detail-section__title text-lg font-semibold text-zinc-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Spec({ label, value }: { label: string; value: string }) {
  return (
    <div className="vehicle-detail-spec rounded-xl bg-zinc-50 px-4 py-3">
      <p className="text-xs uppercase tracking-wide text-zinc-500">{label}</p>
      <p className="mt-1 font-medium text-zinc-900">{value}</p>
    </div>
  );
}

function FuelLevelBar({ level, electric }: { level: number; electric: boolean }) {
  const barColor =
    level > 50 ? "bg-emerald-500" : level > 25 ? "bg-amber-500" : "bg-red-500";
  const widthClass = fuelLevelWidthClass(level);

  return (
    <div className="mt-6">
      <div className="mb-2 flex justify-between text-xs text-zinc-500">
        <span>{electric ? "Niveau de charge estimé" : "Niveau de carburant estimé"}</span>
        <span className="font-medium text-zinc-700">{level} %</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
        <div className={`h-full rounded-full transition-all ${barColor} ${widthClass}`} />
      </div>
    </div>
  );
}

function fuelLevelWidthClass(level: number): string {
  const clamped = Math.min(100, Math.max(0, level));
  if (clamped <= 0) return "w-0";
  if (clamped <= 10) return "w-[10%]";
  if (clamped <= 20) return "w-[20%]";
  if (clamped <= 30) return "w-[30%]";
  if (clamped <= 40) return "w-[40%]";
  if (clamped <= 50) return "w-1/2";
  if (clamped <= 60) return "w-[60%]";
  if (clamped <= 70) return "w-[70%]";
  if (clamped <= 80) return "w-4/5";
  if (clamped <= 90) return "w-[90%]";
  return "w-full";
}

function VehicleDetailSkeleton() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="h-4 w-64 animate-pulse rounded bg-zinc-200" />
      <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-50">
            <div className="aspect-16/10 animate-pulse bg-zinc-200" />
            <div className="grid grid-cols-4 gap-2 p-3 sm:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="aspect-4/3 animate-pulse rounded-lg bg-zinc-200" />
              ))}
            </div>
          </div>
          <div className="h-48 animate-pulse rounded-2xl bg-zinc-200" />
          <div className="h-32 animate-pulse rounded-2xl bg-zinc-200" />
        </div>
        <div className="h-96 animate-pulse rounded-2xl bg-zinc-200" />
      </div>
    </div>
  );
}
