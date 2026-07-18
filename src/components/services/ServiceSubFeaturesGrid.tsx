import type { ServiceSubFeature } from "@/lib/public/services-content";

type Props = {
  items: ServiceSubFeature[];
  title?: string;
};

export function ServiceSubFeaturesGrid({ items, title = "Fonctionnalités incluses" }: Props) {
  return (
    <div className="site-subfeatures">
      <h2 className="site-page-heading site-subfeatures-title">{title}</h2>
      <div className="site-subfeatures-grid">
        {items.map((item) => (
          <article key={item.title} className="site-subfeature-card">
            <span className="site-subfeature-icon" aria-hidden>
              <i className={`fas ${item.icon}`} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.desc}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
