import Link from "next/link";
import { HomeLinkButton, PageMessageShell } from "@/components/ui/PageShell";

export default function NotFound() {
  return (
    <PageMessageShell
      title="Page introuvable"
      description="Cette adresse n'existe pas ou a été déplacée. Explorez le catalogue ou retournez à l'accueil."
    >
      <Link
        href="/vehicules"
        className="rounded-xl border border-zinc-200 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-800 hover:bg-zinc-50"
      >
        Voir les véhicules
      </Link>
      <HomeLinkButton />
    </PageMessageShell>
  );
}
