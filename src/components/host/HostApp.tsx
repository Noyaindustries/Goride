"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BrandName } from "@/components/brand/BrandName";
import { HostSidebar } from "./HostSidebar";
import { useBranding } from "@/components/providers/BrandingProvider";
import { HostTopbar } from "./HostTopbar";
import type { HostPanel } from "./host-data";
import {
  useHostBookings,
  useHostDashboard,
  useHostEarnings,
  useHostVehicles,
} from "@/hooks/useHostData";
import {
  HostBookingsPanel,
  HostEarningsPanel,
  HostOverviewPanel,
  HostProfilePanel,
  HostPublishPanel,
  HostVehiclesPanel,
} from "./HostPanels";
import { notifyApiResponse } from "@/lib/action-feedback";

export function HostApp() {
  const { appName } = useBranding();
  const [activePanel, setActivePanel] = useState<HostPanel>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { data: dashboard, loading, forbidden, reload: reloadDashboard } = useHostDashboard(true);
  const { vehicles, reload: reloadVehicles } = useHostVehicles(
    activePanel === "vehicles" || activePanel === "overview" || activePanel === "publish",
  );
  const { bookings, reload: reloadBookings } = useHostBookings(activePanel === "bookings");
  const { data: earnings, reload: reloadEarnings } = useHostEarnings(activePanel === "earnings");

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const refreshAll = useCallback(() => {
    void reloadDashboard();
    void reloadVehicles();
    void reloadBookings();
    void reloadEarnings();
  }, [reloadDashboard, reloadVehicles, reloadBookings, reloadEarnings]);

  async function handleVehicleAction(id: string, action: "submit" | "retire") {
    const res = await fetch(`/api/host/vehicles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    if (await notifyApiResponse(res, { successMessage: "Annonce mise à jour." })) {
      refreshAll();
    }
  }

  if (forbidden) {
    return (
      <div className="ch-forbidden host-app">
        <div className="ch-logo-gem host-logo-gem" style={{ marginBottom: "1.5rem" }}>
          <i className="fas fa-car" />
        </div>
        <h1>
          Louez votre voiture sur <BrandName />
        </h1>
        <p>Connectez-vous pour déposer une annonce et recevoir des réservations.</p>
        <Link href="/sign-in?redirect=/hote">Se connecter</Link>
        <p style={{ marginTop: "1.5rem", fontSize: "0.85rem" }}>
          Pas encore de compte ? <Link href="/sign-up?redirect=/hote">Créer un compte</Link>
        </p>
      </div>
    );
  }

  const userName = `Hôte ${appName}`;

  return (
    <div className={`host-app chauffeur-app${sidebarOpen ? " sidebar-open" : ""}`}>
      {sidebarOpen ? (
        <button
          type="button"
          className="ch-sidebar-backdrop"
          aria-label="Fermer le menu"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <HostSidebar
        activePanel={activePanel}
        onPanelChange={(p) => {
          setActivePanel(p);
          setSidebarOpen(false);
        }}
        userName={userName}
      />

      <div className="ch-main">
        <HostTopbar
          activePanel={activePanel}
          menuOpen={sidebarOpen}
          onMenuToggle={() => setSidebarOpen((o) => !o)}
          onRefresh={refreshAll}
        />
        <div className={`ch-content${loading ? " ch-loading" : ""}`}>
          <HostOverviewPanel
            active={activePanel === "overview"}
            data={dashboard}
            onPublish={() => setActivePanel("publish")}
            onVehicles={() => setActivePanel("vehicles")}
          />
          <HostVehiclesPanel
            active={activePanel === "vehicles"}
            vehicles={vehicles}
            onAction={handleVehicleAction}
            onPublish={() => setActivePanel("publish")}
          />
          <HostPublishPanel
            active={activePanel === "publish"}
            onCreated={() => {
              refreshAll();
              setActivePanel("vehicles");
            }}
          />
          <HostBookingsPanel active={activePanel === "bookings"} bookings={bookings} />
          <HostEarningsPanel active={activePanel === "earnings"} data={earnings} />
          <HostProfilePanel active={activePanel === "profile"} />
        </div>
      </div>
    </div>
  );
}

