"use client";

import Link from "next/link";
import { BrandName } from "@/components/brand/BrandName";
import { useBranding } from "@/components/providers/BrandingProvider";
import { vehicleImageDisplayUrl } from "@/lib/uploads/blob-url";

type AppLogoVariant = "landing" | "header" | "auth" | "sidebar";

type AppLogoProps = {
  href?: string;
  className?: string;
  onClick?: () => void;
  variant?: AppLogoVariant;
};

export function AppLogo({
  href = "/",
  className = "logo",
  onClick,
  variant = "landing",
}: AppLogoProps) {
  const { logoUrl, logoPrimary, logoAccent } = useBranding();
  const markLetter = (logoPrimary.trim().charAt(0) || "G").toUpperCase();
  const logoSrc = logoUrl ? vehicleImageDisplayUrl(logoUrl) : null;

  if (variant === "landing") {
    const content = logoSrc ? (
      <span className={`${className} logo--image`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} alt={logoPrimary + logoAccent} className="logo-img" />
      </span>
    ) : (
      <span className={className}>
        {logoPrimary}
        {logoAccent ? <span>{logoAccent}</span> : null}
      </span>
    );

    if (href) {
      return (
        <Link href={href} className="logo-link" onClick={onClick}>
          {content}
        </Link>
      );
    }
    return content;
  }

  const inner = logoSrc ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={logoSrc} alt={logoPrimary + logoAccent} className="app-brand-img" />
  ) : (
    <>
      {variant !== "sidebar" ? (
        <span className="app-brand-mark" aria-hidden>
          {markLetter}
        </span>
      ) : null}
      <BrandName
        className={`app-brand-name${logoAccent ? " app-brand-name--split" : ""}`}
        split={Boolean(logoAccent)}
      />
    </>
  );

  const linkClass = [
    "app-brand-link",
    variant === "auth" ? "auth-premium-brand" : "",
    variant === "auth" && className?.includes("mobile") ? "auth-premium-mobile-brand" : "",
    className && !className.includes("mobile") ? className : "",
  ]
    .filter(Boolean)
    .join(" ");

  if (href) {
    return (
      <Link href={href} className={linkClass} onClick={onClick}>
        {inner}
      </Link>
    );
  }

  return <span className={linkClass}>{inner}</span>;
}
