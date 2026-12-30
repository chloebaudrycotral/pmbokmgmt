import { requireUser } from "@/lib/auth";
import { chargerProjet } from "@/lib/projets";
import { peutModifier } from "@/lib/plc";
import { formatDate } from "@/lib/presentation";
import { ProjectHeader } from "@/components/project-header";
import { CharterForm } from "@/components/charter-form";
import { Card } from "@/components/ui";

export default async function ProjetChartePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const projet = await chargerProjet(id);
  const charter = projet.charter;
  const editing = peutModifier(user.role);

  return (
    <div>
      <ProjectHeader
        projetId={projet.id}
        nom={projet.nom}
        description={projet.description}
        actif="charte"
      />

      <Card className="max-w-3xl p-6">
        <h2 className="mb-1 text-sm font-semibold text-slate-900">
          Charte projet
        </h2>
        <p className="mb-5 text-xs text-slate-500">
          Domaine Governance (PMBOK 8) : autorise officiellement le projet et
          formalise le lien avec la Justification Commerciale validée en DR1.
        </p>

        {editing ? (
          <CharterForm projectId={projet.id} charter={charter} />
        ) : (
          <dl className="space-y-4 text-sm">
            {[
              ["Justification commerciale", charter?.justification],
              ["Objectifs", charter?.objectifs],
              ["Périmètre", charter?.perimetre],
              [
                "Budget autorisé",
                charter?.budgetAuthorise
                  ? `${charter.budgetAuthorise.toLocaleString("fr-FR")} €`
                  : "",
              ],
              ["Sponsor", charter?.sponsor],
              ["Autorité du PCTL", charter?.autoritePctl],
              [
                "Approbation",
                charter?.dateApprobation
                  ? `${formatDate(charter.dateApprobation)} — ${charter.approbateur}`
                  : "",
              ],
            ].map(([label, valeur]) => (
              <div key={label}>
                <dt className="text-xs font-medium text-slate-500">{label}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap text-slate-800">
                  {valeur || "—"}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
    </div>
  );
}
