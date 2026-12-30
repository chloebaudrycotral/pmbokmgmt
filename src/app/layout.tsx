import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { getSessionUser } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { ROLE_LABELS } from "@/lib/plc";
import "./globals.css";

export const metadata: Metadata = {
  title: "PMBOK Mgmt — Pilotage de projets PLC",
  description:
    "Pilotage de projets selon le PMBOK 8e édition et le processus PLC à revues de décision DR0–DR7.",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getSessionUser();

  return (
    <html lang="fr">
      <body>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="text-base font-semibold text-indigo-700">
                PMBOK Mgmt
              </span>
              <span className="text-xs text-slate-500">
                Pilotage PLC · PMBOK 8
              </span>
            </Link>
            {user ? (
              <div className="flex items-center gap-3 text-sm">
                <span className="text-slate-600">
                  {user.nom}
                  <span className="ml-2 text-xs text-slate-400">
                    {ROLE_LABELS[user.role]}
                  </span>
                </span>
                <form action={logout}>
                  <button
                    type="submit"
                    className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Déconnexion
                  </button>
                </form>
              </div>
            ) : null}
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
