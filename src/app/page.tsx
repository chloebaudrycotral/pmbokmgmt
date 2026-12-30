import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { GATE_STATUS_LABELS, DR_GATES, peutModifier, type GateStatus } from "@/lib/plc";
import { formatDate, gateTone } from "@/lib/presentation";
import { Badge, Card, PageTitle, primaryButtonClass } from "@/components/ui";

export default async function DashboardPage() {
  const user = await requireUser();
  const projets = await db.project.findMany({
    include: { gates: { orderBy: { ordre: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <PageTitle
        title="Portefeuille de projets"
        subtitle="Suivi des revues de décision DR0 à DR7 et de la conformité des livrables PLC."
        actions={
          peutModifier(user.role) ? (
            <Link href="/projets/nouveau" className={primaryButtonClass}>
              Nouveau projet
            </Link>
          ) : undefined
        }
      />

      {projets.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Aucun projet pour le moment. Créez un premier projet pour instancier
          le référentiel PLC (jalons DR0–DR7 et matrice des livrables).
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                <th className="px-4 py-2.5 font-medium">Projet</th>
                <th className="px-4 py-2.5 font-medium">Progression PLC</th>
                <th className="px-4 py-2.5 font-medium">Jalon courant</th>
                <th className="px-4 py-2.5 font-medium">Fin cible</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {projets.map((projet) => {
                const valides = projet.gates.filter(
                  (g) => g.statut === "VALIDE",
                ).length;
                const courant = projet.gates.find((g) => g.statut !== "VALIDE");
                return (
                  <tr
                    key={projet.id}
                    className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {projet.nom}
                      </div>
                      {projet.description ? (
                        <div className="mt-0.5 max-w-md truncate text-xs text-slate-500">
                          {projet.description}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-200">
                          <div
                            className="h-full rounded-full bg-indigo-600"
                            style={{
                              width: `${(valides / DR_GATES.length) * 100}%`,
                            }}
                          />
                        </div>
                        <span className="text-xs text-slate-500">
                          {valides}/{DR_GATES.length}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {courant ? (
                        <div className="flex items-center gap-2">
                          <Badge tone="indigo">{courant.code}</Badge>
                          <Badge tone={gateTone(courant.statut)}>
                            {
                              GATE_STATUS_LABELS[
                                courant.statut as GateStatus
                              ]
                            }
                          </Badge>
                        </div>
                      ) : (
                        <Badge tone="green">PLC terminé</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {formatDate(projet.dateFinCible)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/projets/${projet.id}`}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                      >
                        Ouvrir →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
