import Link from "next/link";

const ONGLETS = [
  { cle: "jalons", label: "Jalons DR", suffixe: "" },
  { cle: "charte", label: "Charte", suffixe: "/charte" },
  { cle: "taches", label: "WBS & Planning", suffixe: "/taches" },
  { cle: "risques", label: "Risques", suffixe: "/risques" },
  { cle: "livrables", label: "Livrables", suffixe: "/livrables" },
  { cle: "revues", label: "Revues & décisions", suffixe: "/revues" },
] as const;

export type Onglet = (typeof ONGLETS)[number]["cle"];

export function ProjectHeader({
  projetId,
  nom,
  description,
  actif,
}: {
  projetId: string;
  nom: string;
  description: string;
  actif: Onglet;
}) {
  return (
    <div className="mb-6">
      <Link
        href="/"
        className="text-xs font-medium text-slate-500 hover:text-slate-700"
      >
        ← Portefeuille
      </Link>
      <h1 className="mt-1 text-xl font-semibold text-slate-900">{nom}</h1>
      {description ? (
        <p className="mt-1 max-w-3xl text-sm text-slate-500">{description}</p>
      ) : null}
      <nav className="mt-4 flex gap-1 border-b border-slate-200">
        {ONGLETS.map((onglet) => (
          <Link
            key={onglet.cle}
            href={`/projets/${projetId}${onglet.suffixe}`}
            className={`rounded-t-md px-3 py-2 text-sm font-medium ${
              actif === onglet.cle
                ? "border border-b-white border-slate-200 bg-white text-indigo-700"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            {onglet.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
