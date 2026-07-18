"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { MultiVehicleBookingWizard } from "@/components/bookings/MultiVehicleBookingWizard";
import { VehicleImage } from "@/components/vehicles/VehicleImage";
import { useBookingCart } from "@/hooks/useBookingCart";
import { formatCategory, formatVehicleListingPrice } from "@/lib/format";
import { normalizeVehicleRentalType, rentalPriceUnitLabel } from "@/lib/fleet/vehicle-pricing";
import { resolveVehicleImageUrl } from "@/lib/vehicle-images";
import { MAX_CART_VEHICLES } from "@/lib/booking/cart";

export function BookingCartPage() {
  const router = useRouter();
  const { items, remove, count } = useBookingCart();
  const canCheckout = count >= 2;
  const [showCheckout, setShowCheckout] = useState(false);
  const enrichedItems = useMemo(
    () =>
      items.map((item) => {
        const rentalType = normalizeVehicleRentalType(item.defaultRentalType);
        return {
          ...item,
          rentalType,
          image: resolveVehicleImageUrl(item.brand, item.model, item.category, item.imageUrl),
          label: `${item.brand} ${item.model}`,
          categoryLabel: formatCategory(item.category),
          priceLabel: formatVehicleListingPrice(item.pricePerDay, rentalType, item.currency),
          priceUnit: rentalPriceUnitLabel(rentalType),
        };
      }),
    [items],
  );
  const selectedCities = useMemo(
    () => [...new Set(items.map((item) => item.agencyCity).filter(Boolean))],
    [items],
  );
  const selectedCategories = useMemo(
    () => [...new Set(enrichedItems.map((item) => item.categoryLabel))],
    [enrichedItems],
  );
  const primaryRentalType = enrichedItems[0]?.rentalType ?? "journaliere";
  const hasMixedRentalTypes = enrichedItems.some((item) => item.rentalType !== primaryRentalType);
  const totalReferencePrice = enrichedItems.reduce((sum, item) => sum + item.pricePerDay, 0);
  const totalLabel = hasMixedRentalTypes
    ? "Tarifs mixtes"
    : formatVehicleListingPrice(totalReferencePrice, primaryRentalType, enrichedItems[0]?.currency);

  useEffect(() => {
    if (!canCheckout) setShowCheckout(false);
  }, [canCheckout]);

  function startCheckout() {
    window.dispatchEvent(
      new CustomEvent("goride-marketplace-analytics", {
        detail: { type: "checkout_start" },
      }),
    );
    setShowCheckout(true);
  }

  if (count === 0) {
    return (
      <div className="premium-cart-page premium-cart-page--empty">
        <div className="premium-cart-shell">
          <section className="premium-cart-empty">
            <div className="premium-cart-empty__orb" aria-hidden>
              <i className="fas fa-layer-group" />
            </div>
            <p className="premium-cart-eyebrow">Sélection privée GoRide</p>
            <h1>Composez votre flotte idéale</h1>
            <p>
              Ajoutez vos véhicules favoris au panier, comparez les options puis lancez une
              réservation groupée avec un créneau unique.
            </p>
            <div className="premium-cart-empty__benefits">
              <span>
                <i className="fas fa-shield-halved" aria-hidden /> Flotte vérifiée
              </span>
              <span>
                <i className="fas fa-calendar-check" aria-hidden /> Réservation guidée
              </span>
              <span>
                <i className="fas fa-headset" aria-hidden /> Assistance 24/7
              </span>
            </div>
            <Link href="/vehicules" className="premium-cart-primary-action">
              Parcourir la flotte <i className="fas fa-arrow-right" aria-hidden />
            </Link>
          </section>
        </div>
      </div>
    );
  }

  if (canCheckout && showCheckout) {
    return (
      <div className="premium-cart-page">
        <div className="premium-cart-shell premium-cart-shell--wizard">
          <button
            type="button"
            className="premium-cart-back"
            onClick={() => setShowCheckout(false)}
          >
            <i className="fas fa-arrow-left" aria-hidden /> Retour à ma sélection
          </button>
          <div className="premium-cart-wizard-frame">
            <MultiVehicleBookingWizard items={items} />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="premium-cart-page">
      <div className="premium-cart-shell">
        <section className="premium-cart-hero">
          <div>
            <p className="premium-cart-eyebrow">
              <i className="fas fa-gem" aria-hidden /> Panier marketplace
            </p>
            <h1>Votre sélection premium</h1>
            <p>
              Vérifiez vos véhicules, ajustez la sélection et continuez vers une réservation
              fluide, sécurisée et coordonnée.
            </p>
          </div>
          <div className="premium-cart-hero__badge" aria-label={`${count} véhicules sélectionnés`}>
            <span>{count}</span>
            <small>véhicule{count > 1 ? "s" : ""}</small>
          </div>
        </section>

        <div className="premium-cart-layout">
          <section className="premium-cart-main" aria-label="Véhicules sélectionnés">
            <div className="premium-cart-section-head">
              <div>
                <span className="premium-cart-section-kicker">Sélection</span>
                <h2>Véhicules retenus</h2>
              </div>
              <Link href="/vehicules" className="premium-cart-link">
                Ajouter un véhicule <i className="fas fa-plus" aria-hidden />
              </Link>
            </div>

            <ul className="premium-cart-list">
              {enrichedItems.map((v, index) => (
                <li key={v.vehicleId} className="premium-cart-item">
                  <div className="premium-cart-item__rank">0{index + 1}</div>
                  <div className="premium-cart-item__image">
                    <VehicleImage src={v.image} alt={`${v.label} sélectionné`} />
                  </div>
                  <div className="premium-cart-item__body">
                    <div className="premium-cart-item__topline">
                      <span>{v.categoryLabel}</span>
                      <span>{v.agencyCity}</span>
                    </div>
                    <h3>{v.label}</h3>
                    <p>
                      {v.year} · {v.priceLabel}
                      {v.priceUnit}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="premium-cart-remove"
                    onClick={() => remove(v.vehicleId)}
                    aria-label={`Retirer ${v.label}`}
                  >
                    <i className="fas fa-trash-can" aria-hidden />
                    <span>Retirer</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <aside className="premium-cart-summary" aria-label="Résumé du panier">
            <div className="premium-cart-summary__glass">
              <p className="premium-cart-section-kicker">Résumé</p>
              <h2>Prêt à réserver</h2>
              <div className="premium-cart-summary__price">
                <span>{totalLabel}</span>
                {!hasMixedRentalTypes ? (
                  <small>{rentalPriceUnitLabel(primaryRentalType)}</small>
                ) : (
                  <small>selon les véhicules</small>
                )}
              </div>
              <div className="premium-cart-progress" aria-label={`${count} sur ${MAX_CART_VEHICLES} véhicules`}>
                <div className="premium-cart-progress__line">
                  {Array.from({ length: MAX_CART_VEHICLES }).map((_, index) => (
                    <span
                      key={index}
                      className={index < count ? "premium-cart-progress__dot is-filled" : "premium-cart-progress__dot"}
                    />
                  ))}
                </div>
                <p>
                  {count}/{MAX_CART_VEHICLES} véhicules ·{" "}
                  {canCheckout ? "réservation groupée disponible" : "ajoutez un véhicule pour grouper"}
                </p>
              </div>
              <dl className="premium-cart-summary__facts">
                <div>
                  <dt>Catégories</dt>
                  <dd>{selectedCategories.slice(0, 3).join(", ")}</dd>
                </div>
                <div>
                  <dt>Ville{selectedCities.length > 1 ? "s" : ""}</dt>
                  <dd>{selectedCities.length ? selectedCities.join(", ") : "À confirmer"}</dd>
                </div>
                <div>
                  <dt>Parcours</dt>
                  <dd>{canCheckout ? "Groupé multi-véhicules" : "Réservation simple"}</dd>
                </div>
              </dl>
              {canCheckout ? (
                <button type="button" className="premium-cart-primary-action" onClick={startCheckout}>
                  Continuer la réservation <i className="fas fa-arrow-right" aria-hidden />
                </button>
              ) : (
                <button
                  type="button"
                  className="premium-cart-primary-action"
                  onClick={() => router.push(`/vehicules/${items[0].vehicleId}`)}
                >
                  Réserver ce véhicule <i className="fas fa-arrow-right" aria-hidden />
                </button>
              )}
              <Link href="/vehicules" className="premium-cart-secondary-action">
                Comparer d'autres véhicules
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
