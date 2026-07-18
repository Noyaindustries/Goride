"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AdminPanelShell } from "../AdminPanelShell";
import { periodLabel, type AdminPeriod } from "@/lib/admin-period";
import { formatRelativeTime } from "@/lib/admin/format-ops";
import type { MarketplaceAnalyticsDashboard } from "@/lib/analytics/marketplace";

type MarketplaceAnalyticsPanelProps = {
  active: boolean;
  period: AdminPeriod;
};

const KPI_META = [
  { key: "visitors", label: "Visiteurs", icon: "fa-users", tone: "info" },
  { key: "onlineNow", label: "En ligne", icon: "fa-signal", tone: "success" },
  { key: "pageViews", label: "Pages vues", icon: "fa-eye", tone: "gold" },
  { key: "vehicleViews", label: "Véhicules vus", icon: "fa-car-side", tone: "info" },
  { key: "addToCart", label: "Ajouts panier", icon: "fa-cart-plus", tone: "warning" },
  { key: "checkoutStarts", label: "Débuts réservation", icon: "fa-calendar-check", tone: "success" },
] as const;

export function MarketplaceAnalyticsPanel({ active, period }: MarketplaceAnalyticsPanelProps) {
  const [data, setData] = useState<MarketplaceAnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(false);

  async function reload() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/analytics/marketplace?period=${period}`);
      setData(res.ok ? ((await res.json()) as MarketplaceAnalyticsDashboard) : null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!active) return;
    void reload();
    const id = window.setInterval(() => void reload(), 30_000);
    return () => window.clearInterval(id);
  }, [active, period]);

  return (
    <AdminPanelShell
      active={active}
      id="panel-marketplace"
      tag="Acquisition"
      icon="fa-chart-simple"
      title="Visiteurs marketplace"
      subtitle={
        data
          ? `${periodLabel(period)} · mis à jour ${formatRelativeTime(data.generatedAt)}`
          : "Visites anonymisées, véhicules consultés et sources d'acquisition"
      }
      actions={
        <button type="button" className="btn btn-outline" onClick={() => void reload()} disabled={loading}>
          <i className="fas fa-rotate" aria-hidden /> Actualiser
        </button>
      }
    >
      {!data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="gr-skeleton h-28 rounded-2xl" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-6">
            {KPI_META.map((meta) => (
              <div key={meta.key} className="gr-card gr-card--pad">
                <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                  <i className={`fas ${meta.icon} mr-1 text-amber-600`} aria-hidden /> {meta.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-zinc-950">
                  {data.totals[meta.key].toLocaleString("fr-FR")}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <AnalyticsCard title="Pages les plus visitées" empty="Aucune page suivie">
              {data.topPages.map((page) => (
                <MetricRow key={page.path} label={page.path} value={`${page.views} vue(s)`} />
              ))}
            </AnalyticsCard>
            <AnalyticsCard title="Véhicules consultés" empty="Aucun véhicule consulté">
              {data.topVehicles.map((vehicle) => (
                <MetricRow
                  key={`${vehicle.vehicleId ?? vehicle.vehicleName}`}
                  label={vehicle.vehicleName}
                  value={`${vehicle.views} vue(s)`}
                />
              ))}
            </AnalyticsCard>
            <AnalyticsCard title="Sources d'acquisition" empty="Aucune source détectée">
              {data.sources.map((source) => (
                <MetricRow key={source.source} label={source.source} value={`${source.sessions} session(s)`} />
              ))}
            </AnalyticsCard>
          </div>

          <div className="gr-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Visiteur</th>
                  <th>Dernière activité</th>
                  <th>Source</th>
                  <th>Entrée</th>
                  <th>Dernière page</th>
                  <th>Parcours</th>
                </tr>
              </thead>
              <tbody>
                {data.recentSessions.map((session) => (
                  <tr key={session.id}>
                    <td>
                      <div className="font-semibold text-zinc-900">
                        {session.userName ?? session.visitorLabel}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {session.userEmail ?? `${session.deviceType}${session.browser ? ` · ${session.browser}` : ""}`}
                      </div>
                    </td>
                    <td>{formatRelativeTime(session.lastSeenAt)}</td>
                    <td>
                      <span className="rounded-full bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800">
                        {session.source}
                      </span>
                      {session.campaign ? (
                        <span className="ml-1 text-xs text-zinc-500">{session.campaign}</span>
                      ) : null}
                    </td>
                    <td className="max-w-[180px] truncate">{session.landingPath}</td>
                    <td className="max-w-[180px] truncate">{session.lastPath}</td>
                    <td className="text-sm text-zinc-600">
                      {session.pageViews} page(s), {session.vehicleViews} véhicule(s),{" "}
                      {session.addToCartCount} panier, {session.checkoutStarts} réservation
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminPanelShell>
  );
}

function AnalyticsCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: ReactNode;
}) {
  const hasChildren = Array.isArray(children) ? children.length > 0 : Boolean(children);
  return (
    <section className="gr-card gr-card--pad">
      <h3 className="text-sm font-bold uppercase tracking-wide text-zinc-500">{title}</h3>
      <div className="mt-4 space-y-3">
        {hasChildren ? children : <p className="text-sm text-zinc-500">{empty}</p>}
      </div>
    </section>
  );
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-zinc-100 pb-2 last:border-0 last:pb-0">
      <span className="min-w-0 truncate text-sm font-medium text-zinc-800">{label}</span>
      <span className="shrink-0 text-sm font-semibold text-zinc-500">{value}</span>
    </div>
  );
}
