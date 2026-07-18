import type { KpiCard } from "./admin-data";

const deltaIcon = {
  up: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="18 15 12 9 6 15" />
    </svg>
  ),
  down: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <polyline points="18 9 12 15 6 9" />
    </svg>
  ),
  flat: (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  ),
};

const kpiIcons: Record<KpiCard["icon"], React.ReactNode> = {
  gold: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M19 17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2z" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  ),
  success: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  ),
  warning: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
    </svg>
  ),
  danger: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
    </svg>
  ),
};

type AdminKpiGridProps = {
  items: KpiCard[];
  className?: string;
};

export function AdminKpiGrid({ items, className }: AdminKpiGridProps) {
  return (
    <div className={className ? `grid-4 ${className}` : "grid-4"}>
      {items.map((kpi, index) => (
        <div
          key={kpi.label}
          className={`kpi-card kpi-card--${kpi.icon}`}
          style={{ ["--kpi-index" as string]: String(index) }}
        >
          <div className={`kpi-icon ${kpi.icon}`}>{kpiIcons[kpi.icon]}</div>
          <div className="kpi-num">{kpi.value}</div>
          <div className="kpi-label">{kpi.label}</div>
          <div className={`kpi-delta ${kpi.deltaType}`}>
            {deltaIcon[kpi.deltaType]}
            {kpi.delta}
          </div>
        </div>
      ))}
    </div>
  );
}
