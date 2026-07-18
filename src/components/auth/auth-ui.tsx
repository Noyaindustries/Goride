import type { ReactNode } from "react";

export { AuthPasswordInput } from "@/components/auth/AuthPasswordInput";

type AuthFieldProps = {
  label: string;
  icon?: string;
  children: ReactNode;
};

export function AuthField({ label, icon, children }: AuthFieldProps) {
  return (
    <div className="auth-premium-field">
      <label>{label}</label>
      <div className="auth-premium-input-wrap">
        {icon ? <i className={`fas ${icon}`} aria-hidden /> : null}
        {children}
      </div>
    </div>
  );
}

type AuthInputProps = React.InputHTMLAttributes<HTMLInputElement> & { noIcon?: boolean };

export function AuthInput({ noIcon, className = "", ...props }: AuthInputProps) {
  return (
    <input
      className={`auth-premium-input${noIcon ? " auth-premium-input--no-icon" : ""} ${className}`.trim()}
      {...props}
    />
  );
}

export function AuthSelect({ className = "", ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`auth-premium-select ${className}`.trim()} {...props} />;
}

type AuthTabsProps<T extends string> = {
  tabs: { id: T; label: string }[];
  active: T;
  onChange: (id: T) => void;
};

export function AuthTabs<T extends string>({ tabs, active, onChange }: AuthTabsProps<T>) {
  return (
    <div className="auth-premium-tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={active === tab.id}
          className={`auth-premium-tab${active === tab.id ? " is-active" : ""}`}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

type AuthButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "dark";
  loading?: boolean;
  loadingLabel?: string;
};

export function AuthButton({
  variant = "primary",
  loading,
  loadingLabel,
  children,
  disabled,
  type = "submit",
  ...props
}: AuthButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`auth-premium-btn auth-premium-btn--${variant}`}
      {...props}
    >
      {loading ? (loadingLabel ?? "Chargement…") : children}
    </button>
  );
}

export function AuthDivider({ label = "ou continuer avec" }: { label?: string }) {
  return (
    <div className="auth-premium-divider">
      <span>{label}</span>
    </div>
  );
}

type AuthAlertProps = {
  variant: "error" | "info" | "warn";
  children: ReactNode;
};

export function AuthAlert({ variant, children }: AuthAlertProps) {
  return <div className={`auth-premium-alert auth-premium-alert--${variant}`}>{children}</div>;
}

export function AuthFoot({ children }: { children: ReactNode }) {
  return <p className="auth-premium-foot">{children}</p>;
}
