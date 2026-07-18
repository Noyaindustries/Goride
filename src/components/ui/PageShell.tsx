import Link from "next/link";
import type { ReactNode } from "react";

export function PageLoadingShell() {
  return (
    <div className="mx-auto flex min-h-[40vh] max-w-6xl flex-col items-center justify-center gap-4 px-6 py-16">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-200 border-t-emerald-600" aria-hidden />
      <p className="text-sm text-zinc-500">Chargement…</p>
    </div>
  );
}

type PageMessageShellProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function PageMessageShell({ title, description, children }: PageMessageShellProps) {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg flex-col items-center justify-center px-6 py-16 text-center">
      <h1 className="font-[family-name:var(--font-syne)] text-2xl font-bold text-zinc-900">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-zinc-600">{description}</p>
      {children ? <div className="mt-8 flex flex-wrap justify-center gap-3">{children}</div> : null}
    </div>
  );
}

export function HomeLinkButton() {
  return (
    <Link
      href="/"
      className="rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
    >
      Retour à l&apos;accueil
    </Link>
  );
}
