"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminCharts } from "./AdminCharts";
import { AdminSidebar } from "./AdminSidebar";
import { AdminTopbar, type AdminPeriod } from "./AdminTopbar";
import { dashboardKpis, panelMeta, type AdminPanel } from "./admin-data";
import {
  buildDashboardKpis,
  buildFinanceKpis,
  buildFinanceOpsKpis,
  buildMaintenanceKpis,
  buildMaintenanceOpsKpis,
  buildOverviewKpis,
  buildOverviewOpsKpis,
} from "./admin-kpis";
import { useAdminOps } from "@/hooks/useAdminOps";
import { BookingsPanel } from "./panels/BookingsPanel";
import { ClientsPanel } from "./panels/ClientsPanel";
import { DashboardPanel } from "./panels/DashboardPanel";
import { FinancePanel } from "./panels/FinancePanel";
import { FleetPanel } from "./panels/FleetPanel";
import { MaintenancePanel } from "./panels/MaintenancePanel";
import { MarketplaceAnalyticsPanel } from "./panels/MarketplaceAnalyticsPanel";
import { OverviewPanel } from "./panels/OverviewPanel";
import { IdentityPanel } from "./panels/IdentityPanel";
import { SecurityPanel } from "./panels/SecurityPanel";
import { SettingsPanel } from "./panels/SettingsPanel";
import { PromotionsPanel } from "./panels/PromotionsPanel";
import { InboxPanel } from "./panels/InboxPanel";
import { HrPanel } from "./panels/HrPanel";
import { useAdminData } from "@/hooks/useAdminData";
import { buildAdminChartData } from "@/lib/admin-chart-data";
import { notifyApiResponse } from "@/lib/action-feedback";
import { mergeOpsChartData } from "@/lib/admin/chart-merge";
import type { AdminAlert } from "@/lib/admin/types";

export function AdminApp() {
  const [activePanel, setActivePanel] = useState<AdminPanel>("overview");
  const [period, setPeriod] = useState<AdminPeriod>("week");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [inboxAttention, setInboxAttention] = useState(0);
  const [hrPending, setHrPending] = useState(0);
  const [fleetFormOpen, setFleetFormOpen] = useState(false);

  const {
    stats,
    bookings,
    fleet,
    users,
    payments,
    loading,
    forbidden,
    reload,
  } = useAdminData(period);

  const { overview, dashboard, finance, maintenance, opsLoading, reloadOps } = useAdminOps(
    activePanel,
    period,
    !forbidden,
  );

  useEffect(() => {
    document.body.style.overflow = sidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  useEffect(() => {
    if (forbidden) return;
    void fetch("/api/admin/inbox")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { counts?: { totalAttention?: number } } | null) => {
        setInboxAttention(data?.counts?.totalAttention ?? 0);
      })
      .catch(() => setInboxAttention(0));
    void fetch("/api/admin/hr")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { counts?: { pendingAssignments?: number } } | null) => {
        setHrPending(data?.counts?.pendingAssignments ?? 0);
      })
      .catch(() => setHrPending(0));
  }, [forbidden, loading, activePanel]);

  const overviewKpis = useMemo(
    () =>
      overview
        ? buildOverviewOpsKpis(overview, period)
        : stats
          ? buildOverviewKpis(stats, period)
          : dashboardKpis,
    [stats, overview, period],
  );

  const dashboardKpiItems = useMemo(
    () =>
      stats && dashboard
        ? buildDashboardKpis(stats, dashboard, period)
        : overviewKpis,
    [stats, dashboard, period, overviewKpis],
  );

  const financeKpis = useMemo(
    () =>
      finance
        ? buildFinanceOpsKpis(finance)
        : buildFinanceKpis(payments),
    [finance, payments],
  );

  const maintenanceKpiItems = useMemo(
    () =>
      maintenance
        ? buildMaintenanceOpsKpis(maintenance)
        : stats
          ? buildMaintenanceKpis(stats, fleet)
          : dashboardKpis,
    [maintenance, stats, fleet],
  );

  const maintenanceFleet = useMemo(
    () => fleet.filter((v) => v.status === "maintenance" || v.status === "hors_service"),
    [fleet],
  );

  const chartData = useMemo(
    () =>
      mergeOpsChartData(
        buildAdminChartData(bookings, payments, fleet),
        dashboard,
        maintenance,
        overview,
      ),
    [bookings, payments, fleet, dashboard, maintenance, overview],
  );

  const breadcrumb = panelMeta[activePanel].breadcrumb;

  const topbarNotifications = useMemo<AdminAlert[]>(() => {
    const liveAlerts = (overview?.alerts?.length ? overview.alerts : dashboard?.alerts ?? []).filter(
      (alert) => alert.severity !== "success",
    );
    const quickAlerts: AdminAlert[] = [];

    if (stats && stats.pendingBookings > 0) {
      quickAlerts.push({
        id: "quick-pending-bookings",
        severity: "warning",
        title: `${stats.pendingBookings} réservation(s) à valider`,
        description: "Ouvrir les réservations en attente de validation admin.",
        href: "#bookings",
      });
    }

    if (stats && stats.maintenanceVehicles > 0) {
      quickAlerts.push({
        id: "quick-maintenance-fleet",
        severity: "danger",
        title: `${stats.maintenanceVehicles} véhicule(s) en maintenance`,
        description: "Suivre les véhicules indisponibles et interventions.",
        href: "#maintenance",
      });
    }

    if (inboxAttention > 0) {
      quickAlerts.push({
        id: "quick-inbox-attention",
        severity: "warning",
        title: `${inboxAttention} demande(s) client à traiter`,
        description: "Messages, demandes support ou RGPD nécessitant une réponse.",
        href: "#inbox",
      });
    }

    if (hrPending > 0) {
      quickAlerts.push({
        id: "quick-hr-pending",
        severity: "info",
        title: `${hrPending} assignation(s) chauffeur en attente`,
        description: "Finaliser les affectations chauffeur côté RH.",
        href: "#hr",
      });
    }

    const seen = new Set<string>();
    return [...quickAlerts, ...liveAlerts].filter((alert) => {
      const key = alert.href ? `${alert.href}:${alert.title}` : alert.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [dashboard, hrPending, inboxAttention, overview, stats]);

  function handlePanelChange(panel: AdminPanel) {
    setActivePanel(panel);
    setSidebarOpen(false);
    if (panel !== "fleet") setFleetFormOpen(false);
  }

  function handleAddVehicle() {
    setActivePanel("fleet");
    setFleetFormOpen(true);
    setSidebarOpen(false);
  }

  async function handleBookingStatusChange(id: string, status: string) {
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Statut de réservation mis à jour." })) {
      void reload();
    }
  }

  async function handleBookingValidate(id: string) {
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve" }),
    });
    if (
      await notifyApiResponse(res, {
        successMessage: "Réservation validée. Le client peut régler l'acompte.",
      })
    ) {
      void reload();
    }
  }

  async function handleBookingReject(id: string) {
    const reason = window.prompt("Motif du refus (optionnel) :") ?? undefined;
    if (reason === null) return;
    const res = await fetch(`/api/admin/bookings/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject", reason: reason || undefined }),
    });
    if (await notifyApiResponse(res, { successMessage: "Réservation refusée." })) {
      void reload();
    }
  }

  async function handleBookingDelete(id: string) {
    if (
      !window.confirm(
        "Supprimer définitivement cette réservation ?\n\nPaiements, check-in et données liées seront effacés. Cette action est irréversible.",
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/bookings/${id}`, { method: "DELETE" });
    if (await notifyApiResponse(res, { successMessage: "Réservation supprimée." })) {
      void reload();
    }
  }

  async function handleVehicleStatusChange(id: string, status: string) {
    const res = await fetch(`/api/admin/vehicles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (await notifyApiResponse(res, { successMessage: "Statut véhicule mis à jour." })) {
      void reload();
    }
  }

  if (forbidden) {
    return (
      <div className="admin-forbidden">
        <h1>Accès refusé</h1>
        <p>Vous devez disposer du rôle administrateur pour accéder à cet espace.</p>
      </div>
    );
  }

  return (
    <div className={`admin-app${sidebarOpen ? " sidebar-open" : ""}`}>
      {sidebarOpen ? (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="Fermer le menu"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}

      <AdminSidebar
        activePanel={activePanel}
        onPanelChange={handlePanelChange}
        pendingBookings={stats?.pendingBookings ?? 0}
        inboxAttention={inboxAttention}
        hrPending={hrPending}
        maintenanceVehicles={stats?.maintenanceVehicles ?? 0}
      />

      <div className="main">
        <AdminTopbar
          breadcrumb={breadcrumb}
          period={period}
          onPeriodChange={setPeriod}
          onMenuToggle={() => setSidebarOpen((open) => !open)}
          menuOpen={sidebarOpen}
          notifications={topbarNotifications}
          notificationsLoading={loading || opsLoading}
          onNotificationNavigate={handlePanelChange}
        />
        <div className={`content${loading || opsLoading ? " admin-loading" : ""}`}>
          <OverviewPanel
            active={activePanel === "overview"}
            kpis={overviewKpis}
            stats={stats}
            bookings={bookings}
            fleet={fleet}
            period={period}
            overview={overview}
            overviewLoading={opsLoading}
            inboxAttention={inboxAttention}
            hrPending={hrPending}
            onNavigate={handlePanelChange}
            onRefresh={() => void reloadOps()}
            onAddVehicle={handleAddVehicle}
          />
          <BookingsPanel
            active={activePanel === "bookings"}
            bookings={bookings}
            period={period}
            loading={loading}
            onStatusChange={handleBookingStatusChange}
            onValidate={handleBookingValidate}
            onReject={handleBookingReject}
            onDelete={handleBookingDelete}
            onRefresh={() => void reload()}
          />
          <InboxPanel
            active={activePanel === "inbox"}
            period={period}
            onAttentionChange={setInboxAttention}
          />
          <HrPanel
            active={activePanel === "hr"}
            period={period}
            onPendingCountChange={setHrPending}
          />
          <FleetPanel
            active={activePanel === "fleet"}
            fleet={fleet}
            stats={stats}
            loading={loading}
            formOpen={fleetFormOpen}
            onFormOpenChange={setFleetFormOpen}
            onStatusChange={handleVehicleStatusChange}
            onReload={() => void reload()}
          />
          <ClientsPanel
            active={activePanel === "clients"}
            users={users}
            loading={loading}
            onReload={() => void reload()}
          />
          <MarketplaceAnalyticsPanel active={activePanel === "marketplace"} period={period} />
          <DashboardPanel
            active={activePanel === "dashboard"}
            kpis={dashboardKpiItems}
            data={dashboard}
            period={period}
            loading={opsLoading}
            inboxAttention={inboxAttention}
            hrPending={hrPending}
            onRefresh={() => void reloadOps()}
            onNavigate={handlePanelChange}
          />
          <FinancePanel
            active={activePanel === "finance"}
            kpis={financeKpis}
            finance={finance}
            payments={payments}
            bookings={bookings}
            paymentBreakdown={chartData.paymentMethods.breakdown}
            paymentStats={chartData.paymentMethods.stats}
            onFinanceReload={() => void reloadOps()}
          />
          <MaintenancePanel
            active={activePanel === "maintenance"}
            kpis={maintenanceKpiItems}
            maintenance={maintenance}
            maintenanceFleet={maintenanceFleet}
            onStatusChange={handleVehicleStatusChange}
            onReload={() => {
              void reloadOps();
              void reload();
            }}
          />
          <SettingsPanel active={activePanel === "settings"} />
          <IdentityPanel active={activePanel === "identity"} />
          <SecurityPanel active={activePanel === "security"} />
          <PromotionsPanel active={activePanel === "promotions"} />
        </div>
        <AdminCharts activePanel={activePanel} chartData={chartData} />
      </div>
    </div>
  );
}
