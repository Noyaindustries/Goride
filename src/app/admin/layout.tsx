import type { Metadata } from "next";
import { DEFAULT_APP_NAME } from "@/lib/public/brand";

export const metadata: Metadata = {
  title: {
    default: `${DEFAULT_APP_NAME} Admin`,
    template: `%s — ${DEFAULT_APP_NAME} Admin`,
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
