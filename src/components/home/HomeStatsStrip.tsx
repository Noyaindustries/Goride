"use client";

export type HomeStatItem = {
  icon: string;
  value: string;
  label: string;
};

type HomeStatsStripProps = {
  items: HomeStatItem[];
};

export function HomeStatsStrip({ items }: HomeStatsStripProps) {
  return (
    <div className="home-stats-strip" aria-label="Chiffres clés">
      <div className="section-shell">
        <div className="hero-stats hero-stats--inline">
          {items.map((item) => (
            <div key={item.label} className="stat-item">
              <span className="stat-icon" aria-hidden>
                <i className={`fas ${item.icon}`} />
              </span>
              <span className="stat-num">{item.value}</span>
              <span className="stat-label">{item.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
