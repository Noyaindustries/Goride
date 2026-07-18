"use client";

import { useMemo } from "react";
import { useZoneTariffs } from "@/hooks/useZoneTariffs";
import { SERVICE_ZONE_OPTIONS, type ServiceZone } from "@/lib/fleet/service-zones";
import type { FleetVehicleFormState } from "./FleetVehicleFloatModal";

type FleetVehicleZoneFieldsProps = {
  form: FleetVehicleFormState;
  onChange: (next: FleetVehicleFormState) => void;
  defaultRentalType: FleetVehicleFormState["defaultRentalType"];
};

function tariffsForZone(
  tariffs: ReturnType<typeof useZoneTariffs>["tariffs"],
  zone: ServiceZone,
) {
  return tariffs.filter((t) => t.zone === zone);
}

export function FleetVehicleZoneFields({
  form,
  onChange,
  defaultRentalType,
}: FleetVehicleZoneFieldsProps) {
  const { tariffs, loading } = useZoneTariffs();

  const abidjanTariffs = useMemo(() => tariffsForZone(tariffs, "abidjan"), [tariffs]);
  const horsTariffs = useMemo(() => tariffsForZone(tariffs, "hors_abidjan"), [tariffs]);

  const set = (patch: Partial<FleetVehicleFormState>) => onChange({ ...form, ...patch });

  const priceLabel =
    defaultRentalType === "journaliere" ? "Tarif / jour (FCFA)" : "Tarif / h (FCFA)";

  return (
    <div className="admin-field admin-field--full" style={{ gridColumn: "1 / -1" }}>
      <span className="admin-field" style={{ display: "block", marginBottom: "0.5rem" }}>
        Zones de circulation
      </span>
      <p className="admin-promo-field-hint" style={{ marginBottom: "0.75rem" }}>
        Indiquez où ce véhicule peut rouler et associez une grille tarifaire ou un tarif
        personnalisé par zone.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", marginBottom: "1rem" }}>
        {SERVICE_ZONE_OPTIONS.map((zone) => {
          const checked =
            zone.value === "abidjan" ? form.operatesAbidjan : form.operatesHorsAbidjan;
          return (
            <label
              key={zone.value}
              style={{ display: "flex", alignItems: "center", gap: "0.4rem", cursor: "pointer" }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  if (zone.value === "abidjan") {
                    set({ operatesAbidjan: e.target.checked });
                  } else {
                    set({ operatesHorsAbidjan: e.target.checked });
                  }
                }}
              />
              <span>{zone.label}</span>
            </label>
          );
        })}
      </div>

      {form.operatesAbidjan ? (
        <div
          className="admin-float-form__grid"
          style={{ marginBottom: "1rem", paddingBottom: "1rem", borderBottom: "1px solid var(--border)" }}
        >
          <p className="admin-field admin-field--full" style={{ margin: 0, fontWeight: 600 }}>
            Tarif Abidjan
          </p>
          <label className="admin-field admin-field--full" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={form.useCustomAbidjanPrice}
              onChange={(e) =>
                set({
                  useCustomAbidjanPrice: e.target.checked,
                  abidjanTariffId: e.target.checked ? null : form.abidjanTariffId,
                    customAbidjanPrice:
                      e.target.checked && form.customAbidjanPrice == null
                        ? form.pricePerDay
                        : form.customAbidjanPrice,
                })
              }
            />
            <span>Tarif personnalisé (sinon grille)</span>
          </label>
          {form.useCustomAbidjanPrice ? (
            <label className="admin-field">
              <span>{priceLabel}</span>
              <input
                className="admin-select"
                type="number"
                min={1000}
                step={1000}
                value={form.customAbidjanPrice ?? form.pricePerDay}
                onChange={(e) => {
                  const nextPrice = Number(e.target.value);
                  set({ pricePerDay: nextPrice, customAbidjanPrice: nextPrice });
                }}
              />
            </label>
          ) : (
            <label className="admin-field admin-field--full">
              <span>Grille tarifaire</span>
              <select
                className="admin-select"
                value={form.abidjanTariffId ?? ""}
                onChange={(e) => set({ abidjanTariffId: e.target.value || null })}
                disabled={loading}
              >
                <option value="">— Sélectionner —</option>
                {abidjanTariffs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} — {t.pricePerDay.toLocaleString("fr-FR")} FCFA/h
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ) : null}

      {form.operatesHorsAbidjan ? (
        <div className="admin-float-form__grid">
          <p className="admin-field admin-field--full" style={{ margin: 0, fontWeight: 600 }}>
            Tarif hors Abidjan
          </p>
          <label className="admin-field admin-field--full" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="checkbox"
              checked={form.useCustomHorsAbidjanPrice}
              onChange={(e) =>
                set({
                  useCustomHorsAbidjanPrice: e.target.checked,
                  horsAbidjanTariffId: e.target.checked ? null : form.horsAbidjanTariffId,
                    customHorsAbidjanPrice:
                      e.target.checked && form.customHorsAbidjanPrice == null
                        ? form.pricePerDay
                        : form.customHorsAbidjanPrice,
                })
              }
            />
            <span>Tarif personnalisé (sinon grille)</span>
          </label>
          {form.useCustomHorsAbidjanPrice ? (
            <label className="admin-field">
              <span>{priceLabel}</span>
              <input
                className="admin-select"
                type="number"
                min={1000}
                step={1000}
                value={form.customHorsAbidjanPrice ?? ""}
                onChange={(e) => {
                  const nextPrice = Number(e.target.value);
                  set({
                    pricePerDay: form.operatesAbidjan ? form.pricePerDay : nextPrice,
                    customHorsAbidjanPrice: nextPrice,
                  });
                }}
              />
            </label>
          ) : (
            <label className="admin-field admin-field--full">
              <span>Grille tarifaire</span>
              <select
                className="admin-select"
                value={form.horsAbidjanTariffId ?? ""}
                onChange={(e) => set({ horsAbidjanTariffId: e.target.value || null })}
                disabled={loading}
              >
                <option value="">— Sélectionner —</option>
                {horsTariffs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} — {t.pricePerDay.toLocaleString("fr-FR")} FCFA/h
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      ) : null}
    </div>
  );
}
