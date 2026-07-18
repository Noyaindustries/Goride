import type { Metadata } from "next";
import { AccountSessions } from "@/components/compte/AccountSessions";

export const metadata: Metadata = {
  title: "Sessions",
  description: "Appareils connectés et gestion des sessions GoRide.",
};

export default function SessionsPage() {
  return <AccountSessions />;
}
