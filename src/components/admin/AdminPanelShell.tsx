import type { ReactNode } from "react";

type AdminPanelShellProps = {
  active: boolean;
  id: string;
  tag: string;
  title: string;
  subtitle?: string;
  icon?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function AdminPanelShell({
  active,
  id,
  tag,
  title,
  subtitle,
  icon,
  actions,
  children,
}: AdminPanelShellProps) {
  return (
    <div className={`panel${active ? " active" : ""}`} id={id}>
      <div className="admin-panel-header">
        <div className="admin-panel-header-main">
          {icon ? (
            <span className="admin-panel-header-icon" aria-hidden>
              <i className={`fas ${icon}`} />
            </span>
          ) : null}
          <div>
            <span className="section-tag">{tag}</span>
            <div className="section-title">{title}</div>
            {subtitle ? (
              <span className="admin-panel-subtitle">{subtitle}</span>
            ) : null}
          </div>
        </div>
        {actions ? <div className="admin-panel-actions">{actions}</div> : null}
      </div>
      {children}
    </div>
  );
}
