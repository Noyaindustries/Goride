"use client";

import { useCallback, useEffect, useState } from "react";
import type { ChauffeurOnlineStatus } from "@prisma/client";
import { ChauffeurSidebar } from "./ChauffeurSidebar";
import { ChauffeurTopbar } from "./ChauffeurTopbar";
import type { ChauffeurPanel } from "./chauffeur-data";
import {
  useChauffeurDashboard,
  useChauffeurEarnings,
  useChauffeurMissions,
  useChauffeurProfile,
} from "@/hooks/useChauffeurData";
import { ChauffeurOverviewPanel } from "./panels/ChauffeurOverviewPanel";
import { ChauffeurMissionsPanel } from "./panels/ChauffeurMissionsPanel";
import { ChauffeurAvailabilityPanel } from "./panels/ChauffeurAvailabilityPanel";
import { ChauffeurEarningsPanel } from "./panels/ChauffeurEarningsPanel";
import { ChauffeurProfilePanel } from "./panels/ChauffeurProfilePanel";
import { ChauffeurPlanningPanel } from "./panels/ChauffeurPlanningPanel";
import { ChauffeurDocumentsPanel } from "./panels/ChauffeurDocumentsPanel";
import { ChauffeurNotificationsPanel } from "./panels/ChauffeurNotificationsPanel";
import { ChauffeurHelpPanel } from "./panels/ChauffeurHelpPanel";
import { notifyApiResponse } from "@/lib/action-feedback";

export function ChauffeurApp() {
  const [activePanel, setActivePanel] = useState<ChauffeurPanel>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [onlineStatus, setOnlineStatus] = useState<ChauffeurOnlineStatus>("offline");
  const [statusSaving, setStatusSaving] = useState(false);

  const { data: dashboard, loading, forbidden, reload: reloadDashboard } = useChauffeurDashboard(true);
  const needsMissions =
    activePanel === "missions" ||
    activePanel === "overview" ||
    activePanel === "planning" ||
    activePanel === "notifications";
  const { missions, reload: reloadMissions } = useChauffeurMissions(needsMissions);
  const { data: earnings, reload: reloadEarnings } = useChauffeurEarnings(activePanel === "earnings");
  const { data: profile, reload: reloadProfile } = useChauffeurProfile(
    activePanel === "profile" || activePanel === "documents",
  );

  useEffect(() => {
    if (dashboard?.profile.onlineStatus) {
      setOnlineStatus(dashboard.profile.onlineStatus);
    }
  }, [dashboard?.profile.onlineStatus]);

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  const refreshAll = useCallback(() => {
    void reloadDashboard();
    void reloadMissions();
    void reloadEarnings();
    void reloadProfile();
  }, [reloadDashboard, reloadMissions, reloadEarnings, reloadProfile]);

  async function handleOnlineChange(status: ChauffeurOnlineStatus) {
    setStatusSaving(true);
    try {
      const res = await fetch("/api/chauffeur/availability", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ onlineStatus: status }),
      });
      if (await notifyApiResponse(res, { successMessage: "Statut mis à jour." })) {
        setOnlineStatus(status);
        void reloadDashboard();
      }
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleMissionAction(id: string, status: string) {
    const res = await fetch(`/api/chauffeur/missions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Mission mise à jour." })) {
      refreshAll();
    }
  }

  if (forbidden) {
    return (
      <div className="ch-forbidden">
        <div className="ch-logo-gem" style={{ marginBottom: "1.5rem" }}>
          <i className="fas fa-user-tie" />
        </div>
        <h1>Espace Chauffeur Premium</h1>
        <p>
          Connectez-vous avec un compte chauffeur autorisé. Ajoutez votre e-mail dans{" "}
          <code style={{ color: "var(--ch-gold)" }}>CHAUFFEUR_EMAILS</code> ou demandez l&apos;accès à
          l&apos;administrateur.
        </p>
        <a href="/sign-in?redirect=/chauffeur">Se connecter</a>
      </div>
    );
  }

  const driverName = dashboard?.profile.name ?? profile?.user.name ?? "Chauffeur";

  return (
    <div className={`chauffeur-app${sidebarOpen ? " sidebar-open" : ""}`}>
      {sidebarOpen ? (
        <button
          type="button"
          className="ch-sidebar-backdrop"
          aria-label="Fermer le menu"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <ChauffeurSidebar
        activePanel={activePanel}
        onPanelChange={(p) => {
          setActivePanel(p);
          setSidebarOpen(false);
        }}
        onlineStatus={onlineStatus}
        driverName={driverName}
      />

      <div className="ch-main">
        <ChauffeurTopbar
          activePanel={activePanel}
          menuOpen={sidebarOpen}
          onMenuToggle={() => setSidebarOpen((o) => !o)}
          onRefresh={refreshAll}
        />
        <div className={`ch-content${loading ? " ch-loading" : ""}`}>
          <ChauffeurOverviewPanel
            active={activePanel === "overview"}
            data={dashboard}
            onMissionAction={handleMissionAction}
            onGoMissions={() => setActivePanel("missions")}
          />
          <ChauffeurMissionsPanel
            active={activePanel === "missions"}
            missions={missions}
            onMissionAction={handleMissionAction}
          />
          <ChauffeurPlanningPanel active={activePanel === "planning"} missions={missions} />
          <ChauffeurAvailabilityPanel
            active={activePanel === "availability"}
            current={onlineStatus}
            onChange={handleOnlineChange}
            saving={statusSaving}
          />
          <ChauffeurEarningsPanel active={activePanel === "earnings"} data={earnings} />
          <ChauffeurDocumentsPanel active={activePanel === "documents"} profile={profile} />
          <ChauffeurNotificationsPanel active={activePanel === "notifications"} missions={missions} />
          <ChauffeurHelpPanel active={activePanel === "help"} />
          <ChauffeurProfilePanel
            active={activePanel === "profile"}
            data={profile}
            onSaved={() => {
              void reloadProfile();
              void reloadDashboard();
            }}
          />
        </div>
      </div>
    </div>
  );
}
