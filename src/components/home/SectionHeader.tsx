import type { ReactNode } from "react";
import Link from "next/link";

type SectionHeaderProps = {
  label: string;
  title: ReactNode;
  subtitle?: string;
  align?: "left" | "center";
  className?: string;
  catalogHref?: string;
  catalogLabel?: string;
  children?: ReactNode;
};

export function SectionHeader({
  label,
  title,
  subtitle,
  align = "left",
  className = "",
  catalogHref,
  catalogLabel = "Voir tout le catalogue",
  children,
}: SectionHeaderProps) {
  return (
    <div className={`section-header section-header--${align} ${className}`.trim()}>
      <p className="section-label">{label}</p>
      <div className="section-header__title-row">
        <h2 className="section-title">{title}</h2>
        {catalogHref ? (
          <Link href={catalogHref} className="section-header-catalog">
            {catalogLabel} <i className="fas fa-arrow-right" aria-hidden />
          </Link>
        ) : null}
      </div>
      {subtitle ? <p className="section-sub">{subtitle}</p> : null}
      {children}
    </div>
  );
}

