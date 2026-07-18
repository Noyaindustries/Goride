import type { ReactNode } from "react";

type Props = {
  active: boolean;
  id: string;
  tag: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function ChauffeurPanelShell({
  active,
  id,
  tag,
  title,
  subtitle,
  actions,
  children,
}: Props) {
  return (
    <div className={`ch-panel${active ? " active" : ""}`} id={id}>
      <div
        className="ch-panel-header"
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: "1rem",
          flexWrap: "wrap",
          alignItems: "flex-start",
        }}
      >
        <div>
          <span className="ch-panel-tag">{tag}</span>
          <h2 className="ch-panel-title">{title}</h2>
          {subtitle ? <p className="ch-panel-sub">{subtitle}</p> : null}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}


