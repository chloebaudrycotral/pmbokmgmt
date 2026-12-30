import { requireUser } from "@/lib/auth";
import { chargerProjet } from "@/lib/projets";
import { peutModifier } from "@/lib/plc";
import { CycleDetecteError, calculerCpm } from "@/lib/cpm";
import {
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/risques";
import { ProjectHeader } from "@/components/project-header";
import { TaskCreateForm } from "@/components/task-create-form";
import { TaskRowActions } from "@/components/task-row-actions";
import { Gantt, type LigneGantt } from "@/components/gantt";
import { Badge, Card } from "@/components/ui";

export default async function ProjetTachesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const projet = await chargerProjet(id);
  const editing = peutModifier(user.role);

  const membres = projet.members.map((m) => ({
    id: m.userId,
    nom: m.user.nom,
  }));
  const optionsTaches = projet.tasks.map((t) => ({
    id: t.id,
    code: t.code,
    nom: t.nom,
  }));

  let lignes: LigneGantt[] = [];
  let dureeTotale = 0;
  let erreurCpm: string | null = null;
  try {
    const cpm = calculerCpm(
      projet.tasks.map((t) => ({
        id: t.id,
        dureeJours: t.dureeJours,
        jalon: t.jalon,
        predecessorIds: t.predecessors.map((p) => p.id),
      })),
    );
    dureeTotale = cpm.dureeTotale;
    lignes = projet.tasks.map((t) => {
      const r = cpm.taches.get(t.id)!;
      return {
        id: t.id,
        code: t.code,
        nom: t.nom,
        jalon: t.jalon,
        statut: t.statut,
        avancement: t.avancement,
        critique: r.critique,
        debutTot: r.debutTot,
        finTot: r.finTot,
        marge: r.marge,
      };
    });
  } catch (e) {
    if (e instanceof CycleDetecteError) erreurCpm = e.message;
    else throw e;
  }

  const cpmParId = new Map(lignes.map((l) => [l.id, l]));
  const dateDebut = projet.dateDebut ?? projet.createdAt;

  const profondeur = (taskId: string): number => {
    let depth = 0;
    let courant = projet.tasks.find((t) => t.id === taskId);
    const vus = new Set<string>();
    while (courant?.parentId && !vus.has(courant.id)) {
      vus.add(courant.id);
      depth += 1;
      courant = projet.tasks.find((t) => t.id === courant?.parentId);
    }
    return depth;
  };

  return (
    <div>
      <ProjectHeader
        projetId={projet.id}
        nom={projet.nom}
        description={projet.description}
        actif="taches"
      />

      {erreurCpm ? (
        <Card className="mb-4 border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {erreurCpm} Corrigez les dépendances ci-dessous.
        </Card>
      ) : null}

      <Card className="mb-6">
        <Gantt lignes={lignes} dateDebut={dateDebut} dureeTotale={dureeTotale} />
      </Card>

      {editing ? (
        <Card className="mb-6 p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Ajouter une tâche / un paquet de travail (WBS)
          </h2>
          <TaskCreateForm
            projectId={projet.id}
            taches={optionsTaches}
            membres={membres}
          />
        </Card>
      ) : null}

      <Card className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left uppercase tracking-wide text-slate-500">
              <th className="px-3 py-2 font-medium">WBS / Tâche</th>
              <th className="px-2 py-2 font-medium">Durée</th>
              <th className="px-2 py-2 font-medium">Responsable</th>
              <th className="px-2 py-2 font-medium">Prédécesseurs</th>
              <th className="px-2 py-2 font-medium">Planning CPM</th>
              <th className="px-2 py-2 font-medium">Statut</th>
              <th className="px-2 py-2 font-medium">Avancement</th>
              {editing ? <th className="px-3 py-2" /> : null}
            </tr>
          </thead>
          <tbody>
            {projet.tasks.map((tache) => {
              const cpm = cpmParId.get(tache.id);
              return (
                <tr
                  key={tache.id}
                  className="border-b border-slate-100 align-top last:border-0"
                >
                  <td className="max-w-64 px-3 py-2">
                    <div
                      className="font-medium text-slate-900"
                      style={{ paddingLeft: `${profondeur(tache.id) * 14}px` }}
                    >
                      <span className="mr-1 text-slate-400">{tache.code}</span>
                      {tache.nom}{" "}
                      {tache.jalon ? <Badge tone="indigo">Jalon</Badge> : null}
                    </div>
                  </td>
                  <td className="px-2 py-2 text-slate-600">
                    {tache.jalon ? "0" : `${tache.dureeJours} j`}
                  </td>
                  <td className="px-2 py-2 text-slate-600">
                    {tache.responsable?.nom ?? "—"}
                  </td>
                  <td className="max-w-40 px-2 py-2 text-slate-500">
                    {tache.predecessors.map((p) => p.code).join(", ") || "—"}
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-slate-600">
                    {cpm ? (
                      <>
                        J{cpm.debutTot} → J{cpm.finTot}{" "}
                        {cpm.critique ? (
                          <Badge tone="indigo">Critique</Badge>
                        ) : (
                          <span className="text-slate-400">
                            marge {cpm.marge} j
                          </span>
                        )}
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  {editing ? (
                    <TaskRowActions
                      tache={{
                        id: tache.id,
                        nom: tache.nom,
                        code: tache.code,
                        dureeJours: tache.dureeJours,
                        jalon: tache.jalon,
                        parentId: tache.parentId,
                        responsableId: tache.responsableId,
                        statut: tache.statut,
                        avancement: tache.avancement,
                        predecessors: tache.predecessors,
                      }}
                      taches={optionsTaches}
                      membres={membres}
                    />
                  ) : (
                    <>
                      <td className="px-2 py-2">
                        {TASK_STATUS_LABELS[tache.statut as TaskStatus]}
                      </td>
                      <td className="px-2 py-2">{tache.avancement} %</td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
        {projet.tasks.length === 0 ? (
          <p className="p-4 text-sm text-slate-500">
            La WBS est vide. Créez vos paquets de travail et tâches ci-dessus.
          </p>
        ) : null}
      </Card>

      <p className="mt-3 text-xs text-slate-400">
        Planning calculé par la méthode du chemin critique (CPM) en jours
        calendaires, ancré sur la date de début du projet (
        {dateDebut.toLocaleDateString("fr-FR")}). Domaines Scope & Schedule —
        PMBOK 8.
      </p>
    </div>
  );
}
