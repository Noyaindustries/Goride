import type { Metadata } from "next";
import { AccountLoyalty } from "@/components/compte/AccountLoyalty";

export const metadata: Metadata = {
  title: "Fidélité & parrainage",
  description: "Points de fidélité, historique et programme de parrainage GoRide.",
};

export default function FidelitePage() {
  return <AccountLoyalty />;
}
