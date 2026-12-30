import { requireUser } from "@/lib/auth";
import { chargerProjet, jalonCourant } from "@/lib/projets";
import {
  DELIVERABLE_STATUS_LABELS,
  EXPECTED_STATUS_LABELS,
  GATE_STATUS_LABELS,
  evaluerJalon,
  peutModifier,
  type DeliverableStatus,
  type DrCode,
  type GateStatus,
} from "@/lib/plc";
import { formatDate, gateTone } from "@/lib/presentation";
import { ProjectHeader } from "@/components/project-header";
import { ReviewRequestForm } from "@/components/review-request-form";
import { Badge, Card } from "@/components/ui";

export default async function ProjetJalonsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const projet = await chargerProjet(id);
  const courant = jalonCourant(projet.gates);

  const livrables = projet.deliverables.map((l) => ({
    id: l.id,
    nom: l.nom,
    statut: l.statut as DeliverableStatus,
    attendusJson: l.attendusJson,
    actif: l.actif,
  }));

  return (
    <div>
      <ProjectHeader
        projetId={projet.id}
        nom={projet.nom}
        description={projet.description}
        actif="jalons"
      />

      <ol className="space-y-3">
        {projet.gates.map((gate) => {
          const evaluation = evaluerJalon(livrables, gate.code as DrCode);
          const estCourant = courant?.id === gate.id;
          const revueEnAttente = gate.reviews.find(
            (r) => r.statut === "EN_ATTENTE",
          );
          return (
            <li key={gate.id}>
              <Card
                className={`p-4 ${
                  estCourant ? "ring-2 ring-indigo-500" : ""
                } ${gate.statut === "VALIDE" ? "opacity-80" : ""}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-12 items-center justify-center rounded-md bg-indigo-700 text-sm font-bold text-white">
                      {gate.code}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-semibold text-slate-900">
                          {gate.objectif}
                        </h2>
                        <Badge tone={gateTone(gate.statut)}>
                          {GATE_STATUS_LABELS[gate.statut as GateStatus]}
                        </Badge>
                        {estCourant ? (
                          <Badge tone="indigo">Jalon courant</Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {gate.nom} · {gate.phase}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Cible : {formatDate(gate.dateCible)} · Validation réelle
                        : {formatDate(gate.dateReelle)}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-56 text-right">
                    <p className="text-xs text-slate-600">
                      Livrables conformes :{" "}
                      <span
                        className={
                          evaluation.pret
                            ? "font-semibold text-emerald-700"
                            : "font-semibold text-amber-700"
                        }
                      >
                        {evaluation.nbConformes}/{evaluation.nbAttendus}
                      </span>
                    </p>
                    {estCourant && peutModifier(user.role) ? (
                      revueEnAttente ? (
                        <p className="mt-2 text-xs text-sky-700">
                          Revue soumise le {formatDate(revueEnAttente.demandeLe)}{" "}
                          — en attente du comité.
                        </p>
                      ) : (
                        <div className="mt-2">
                          <ReviewRequestForm gateId={gate.id} />
                        </div>
                      )
                    ) : null}
                  </div>
                </div>

                {estCourant && evaluation.manquants.length > 0 ? (
                  <details className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-900 ring-1 ring-inset ring-amber-200">
                    <summary className="cursor-pointer font-medium">
                      {evaluation.manquants.length} livrable(s) à régulariser
                      avant la revue {gate.code}
                    </summary>
                    <ul className="mt-2 list-disc space-y-0.5 pl-5">
                      {evaluation.manquants.map((m) => (
                        <li key={m.id}>
                          {m.nom} — attendu :{" "}
                          {EXPECTED_STATUS_LABELS[m.attendu]}, statut actuel :{" "}
                          {DELIVERABLE_STATUS_LABELS[m.statut]}
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 text-xs text-slate-400">
        Note PLC : les revues DR4 et DR5 ont souvent lieu bien en amont du
        lancement officiel / déploiement / commercialisation.
      </p>
    </div>
  );
}
