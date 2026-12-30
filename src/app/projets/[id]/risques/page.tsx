import { requireUser } from "@/lib/auth";
import { chargerProjet } from "@/lib/projets";
import { peutModifier } from "@/lib/plc";
import {
  NIVEAUX_ECHELLE,
  NIVEAU_TONES,
  RISK_STATUS_LABELS,
  couleurCelluleMatrice,
  niveauRisque,
  scoreRisque,
  type RiskStatus,
} from "@/lib/risques";
import { ProjectHeader } from "@/components/project-header";
import { RiskCreateForm } from "@/components/risk-create-form";
import { RiskRowActions } from "@/components/risk-row-actions";
import { Badge, Card } from "@/components/ui";

export default async function ProjetRisquesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const projet = await chargerProjet(id);
  const editing = peutModifier(user.role);

  const tries = [...projet.risks].sort(
    (a, b) =>
      scoreRisque(b.probabilite, b.impact) -
      scoreRisque(a.probabilite, a.impact),
  );
  const ouverts = projet.risks.filter((r) => r.statut !== "CLOS");

  return (
    <div>
      <ProjectHeader
        projetId={projet.id}
        nom={projet.nom}
        description={projet.description}
        actif="risques"
      />

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Matrice probabilité × impact (risques ouverts : {ouverts.length})
          </h2>
          <table className="w-full border-collapse text-center text-[11px]">
            <thead>
              <tr>
                <th className="p-1 text-left font-medium text-slate-500">
                  P \ I
                </th>
                {NIVEAUX_ECHELLE.map((i) => (
                  <th key={i} className="p-1 font-medium text-slate-500">
                    {i}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...NIVEAUX_ECHELLE].reverse().map((p) => (
                <tr key={p}>
                  <th className="p-1 text-left font-medium text-slate-500">
                    {p}
                  </th>
                  {NIVEAUX_ECHELLE.map((i) => {
                    const score = scoreRisque(p, i);
                    const nb = ouverts.filter(
                      (r) => r.probabilite === p && r.impact === i,
                    ).length;
                    return (
                      <td
                        key={i}
                        title={`P${p} × I${i} = ${score} (${niveauRisque(score)})`}
                        className={`border border-white p-1.5 font-medium ${couleurCelluleMatrice(p, i)}`}
                      >
                        {nb > 0 ? `${nb} risque${nb > 1 ? "s" : ""}` : score}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-slate-400">
            Lignes : probabilité (1 → 5) · Colonnes : impact (1 → 5). Seuils :
            Faible &lt; 6, Moyen 6–11, Élevé 12–19, Critique ≥ 20.
          </p>
        </Card>

        {editing ? (
          <Card className="p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              Identifier un risque
            </h2>
            <RiskCreateForm projectId={projet.id} />
          </Card>
        ) : null}
      </div>

      <Card className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2 font-medium">Risque</th>
              <th className="px-2 py-2 font-medium">Propriétaire</th>
              <th className="px-2 py-2 font-medium">P</th>
              <th className="px-2 py-2 font-medium">I</th>
              <th className="px-2 py-2 font-medium">Score</th>
              <th className="px-2 py-2 font-medium">Statut</th>
              {editing ? <th className="px-3 py-2" /> : null}
            </tr>
          </thead>
          <tbody>
            {tries.map((risque) => {
              const score = scoreRisque(risque.probabilite, risque.impact);
              const niveau = niveauRisque(score);
              return (
                <tr
                  key={risque.id}
                  className="border-b border-slate-100 align-top last:border-0"
                >
                  <td className="max-w-96 px-3 py-2">
                    <div className="font-medium text-slate-900">
                      {risque.description}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {risque.categorie || "Sans catégorie"}
                    </div>
                    {risque.attenuation ||
                    risque.contingence ||
                    risque.declencheur ? (
                      <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
                        {risque.attenuation ? (
                          <p>
                            <strong>Atténuation :</strong> {risque.attenuation}
                          </p>
                        ) : null}
                        {risque.contingence ? (
                          <p>
                            <strong>Contingence :</strong> {risque.contingence}
                          </p>
                        ) : null}
                        {risque.declencheur ? (
                          <p>
                            <strong>Déclencheur :</strong> {risque.declencheur}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                  </td>
                  {editing ? (
                    <RiskRowActions
                      risque={{
                        id: risque.id,
                        description: risque.description,
                        probabilite: risque.probabilite,
                        impact: risque.impact,
                        statut: risque.statut,
                        proprietaire: risque.proprietaire,
                        attenuation: risque.attenuation,
                        contingence: risque.contingence,
                        declencheur: risque.declencheur,
                      }}
                    />
                  ) : (
                    <>
                      <td className="px-2 py-2 text-slate-600">
                        {risque.proprietaire || "—"}
                      </td>
                      <td className="px-2 py-2 text-center">
                        {risque.probabilite}
                      </td>
                      <td className="px-2 py-2 text-center">{risque.impact}</td>
                      <td className="px-2 py-2">
                        <Badge tone={NIVEAU_TONES[niveau]}>
                          {score} · {niveau}
                        </Badge>
                      </td>
                      <td className="px-2 py-2">
                        {RISK_STATUS_LABELS[risque.statut as RiskStatus]}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {projet.risks.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">
            Le registre est vide. Alimentez-le lors du brainstorming de début de
            projet (attendu en DR1 avec le Plan de Management des Risques).
          </p>
        ) : null}
      </Card>
    </div>
  );
}
