"use client";

import type { AdminFleetRow } from "../admin-types";
import { vehicleStatusBadgeClass } from "../admin-kpis";
import { FLEET_STATUS_LABELS } from "@/lib/admin/fleet-panel-data";
import { formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType } from "@/lib/fleet/vehicle-pricing";

type FleetHighlightsProps = {
  pendingHost: AdminFleetRow[];
  attention: AdminFleetRow[];
  onEdit: (id: string) => void;
  onReviewListing: (id: string, approve: boolean) => void;
};

function VehicleMiniRow({
  vehicle,
  actions,
}: {
  vehicle: AdminFleetRow;
  actions?: React.ReactNode;
}) {
  return (
    <li className="admin-fleet-mini">
      <img
        src={vehicle.imageUrl}
        alt=""
        className="admin-fleet-mini__thumb"
        width={56}
        height={40}
        loading="lazy"
      />
      <div className="admin-fleet-mini__main">
        <span className="bold">{vehicle.label}</span>
        <span className="card-sub">
          {vehicle.agencyCity} · {vehicle.licensePlate}
        </span>
      </div>
      <span className={`badge ${vehicleStatusBadgeClass(vehicle.status)}`}>
        {FLEET_STATUS_LABELS[vehicle.status] ?? vehicle.status.replace("_", " ")}
      </span>
      <span className="admin-fleet-mini__price">
        {formatVehicleListingPrice(
          vehicle.pricePerDay,
          normalizeVehicleRentalType(vehicle.defaultRentalType),
          vehicle.currency,
        )}
      </span>
      {actions ? <div className="admin-fleet-mini__actions">{actions}</div> : null}
    </li>
  );
}

export function FleetHighlights({
  pendingHost,
  attention,
  onEdit,
  onReviewListing,
}: FleetHighlightsProps) {
  if (!pendingHost.length && !attention.length) return null;

  return (
    <div className="grid-2 admin-fleet-highlights">
      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Annonces hôtes à modérer</span>
            <span className="card-sub">Publication ou refus avant mise en ligne</span>
          </div>
          <span className="badge pending">{pendingHost.length}</span>
        </div>
        {pendingHost.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Aucune annonce en attente</p>
        ) : (
          <ul className="admin-fleet-mini-list">
            {pendingHost.map((v) => (
              <VehicleMiniRow
                key={v.id}
                vehicle={v}
                actions={
                  <>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => onReviewListing(v.id, true)}>
                      Publier
                    </button>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => onReviewListing(v.id, false)}>
                      Refuser
                    </button>
                    <button type="button" className="admin-btn" onClick={() => onEdit(v.id)}>
                      Fiche
                    </button>
                  </>
                }
              />
            ))}
          </ul>
        )}
      </div>

      <div className="card card-elevated">
        <div className="card-header">
          <div>
            <span className="card-title">Indisponibilités</span>
            <span className="card-sub">Maintenance et hors service</span>
          </div>
          <span className="badge danger">{attention.length}</span>
        </div>
        {attention.length === 0 ? (
          <p className="card-sub admin-bookings-empty">Flotte opérationnelle</p>
        ) : (
          <ul className="admin-fleet-mini-list">
            {attention.map((v) => (
              <VehicleMiniRow
                key={v.id}
                vehicle={v}
                actions={
                  <button type="button" className="admin-btn" onClick={() => onEdit(v.id)}>
                    Modifier
                  </button>
                }
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
