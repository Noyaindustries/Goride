"use client";

import { AppLogo } from "@/components/brand/AppLogo";

type AuthBrandProps = {
  mobile?: boolean;
};

export function AuthBrand({ mobile }: AuthBrandProps) {
  return <AppLogo href="/" variant="auth" className={mobile ? "mobile" : undefined} />;
}
