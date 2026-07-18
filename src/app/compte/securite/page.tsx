import type { Metadata } from "next";
import { AccountSecurity } from "@/components/compte/AccountSecurity";

export const metadata: Metadata = {
  title: "Sécurité",
  description: "2FA, biométrie, sessions et alertes de sécurité GoRide.",
};

export default function SecuritePage() {
  return <AccountSecurity />;
}
