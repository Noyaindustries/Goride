"use client";

import { useId, useState } from "react";

type AuthPasswordInputProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "type"
>;

export function AuthPasswordInput({ className = "", id, ...props }: AuthPasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const autoId = useId();
  const inputId = id ?? autoId;

  return (
    <>
      <input
        id={inputId}
        type={visible ? "text" : "password"}
        className={`auth-premium-input auth-premium-input--password ${className}`.trim()}
        {...props}
      />
      <button
        type="button"
        className="auth-premium-password-toggle"
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        <i className={`fas ${visible ? "fa-eye-slash" : "fa-eye"}`} aria-hidden />
      </button>
    </>
  );
}
