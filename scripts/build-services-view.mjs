import { writeFileSync } from "node:fs";
import { join } from "node:path";

const out = join(import.meta.dirname, "..", "src", "components", "services", "ServicesPageView.tsx");

const content = `import Link from "next/link";
import {
  chauffeurService,
  coreServices,
  exclusiveFeatures,
  premiumFleet,
  processSteps,
  tailorMade,
  whyGoRide,
  type ServiceBlock,
} from "@/lib/public/services-content";

type Props = {
  supportPhone: string;
  supportTel: string;
};

function ServiceCard({ service }: { service: ServiceBlock }) {
  return (
    <article className="site-service-card">
      <div className="site-service-icon">
        <i className={\`fas \${service.icon}\`} aria-hidden />
      </div>
      <h3>{service.title}</h3>
      <p>{service.desc}</p>
      <ul>
        {service.highlights.map((item) => (
          <li key={item}>
            <i className="fas fa-check" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}

function ExclusiveCard({ service }: { service: ServiceBlock }) {
  return (
    <article className="site-exclusive-card">
      <div className="site-service-icon">
        <i className={\`fas \${service.icon}\`} aria-hidden />
      </div>
      <h3>{service.title}</h3>
      <p>{service.desc}</p>
      <ul>
        {service.highlights.map((item) => (
          <li key={item}>
            <i className="fas fa-check" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </article>
  );
}

function ServiceDetail({ service }: { service: ServiceBlock }) {
  return (
    <article className="site-service-detail">
      <motionIcon />
    </article>
  );
}

export function ServicesPageView({ supportPhone, supportTel }: Props) {
  return (
    <div className="site-page">PLACEHOLDER</div>
  );
}
`;

writeFileSync(out, content.replace("      <motionIcon />\n    </article>", `      <div className="site-service-icon site-service-icon--lg">
        <i className={\`fas \${service.icon}\`} aria-hidden />
      </div>
      <div>
        <h3 className="site-service-detail-title">{service.title}</h3>
        <p className="site-page-sub">{service.desc}</p>
        <ul className="site-page-checklist">
          {service.highlights.map((item) => (
            <li key={item}>
              <i className="fas fa-check" aria-hidden />
              {item}
            </li>
          ))}
        </ul>
      </motionIcon>
    </article>`).replace("PLACEHOLDER", "TODO"));

console.log("wrote stub");
