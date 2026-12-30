import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { chargerProjet, jalonCourant } from "@/lib/projets";
import {
  DELIVERABLE_STATUS_LABELS,
  EXPECTED_STATUS_LABELS,
  evaluerJalon,
  peutApprouver,
  type DeliverableStatus,
  type DrCode,
} from "@/lib/plc";
import { formatDate } from "@/lib/presentation";
import { ProjectHeader } from "@/components/project-header";
import { ReviewDecisionForm } from "@/components/review-decision-form";
import { Badge, Card, PageTitle } from "@/components/ui";

export default async function ProjetRevuesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const projet = await chargerProjet(id);
  const courant = jalonCourant(projet.gates);

  const reviews = projet.gates.flatMap((gate) =>
    gate.reviews.map((review) => ({ gate, review })),
  );

  const livrables = projet.deliverables.map((l) => ({
    id: l.id,
    nom: l.nom,
    statut: l.statut as DeliverableStatus,
    attendusJson: l.attendusJson,
    actif: l.actif,
  }));
  const evaluationCourante = courant
    ? evaluerJalon(livrables, courant.code as DrCode)
    : null;

  return (
    <div>
      <ProjectHeader
        projetId={projet.id}
        nom={projet.nom}
        description={projet.description}
        actif="revues"
      />

      {courant && evaluationCourante ? (
        <Card className="mb-6 p-4">
          <PageTitle
            title={`Préparation de la revue ${courant.code}`}
            subtitle={courant.objectif}
          />
          {evaluationCourante.pret ? (
            <p className="text-sm text-emerald-700">
              Tous les livrables attendus sont conformes. Le PCTL peut soumettre
              le jalon au comité depuis l'onglet « Jalons DR ».
            </p>
          ) : (
            <div className="text-sm">
              <p className="mb-2 font-medium text-amber-800">
                {evaluationCourante.manquants.length} livrable(s) non conforme(s)
                :
              </p>
              <ul className="list-disc space-y-1 pl-5 text-slate-700">
                {evaluationCourante.manquants.map((m) => (
                  <li key={m.id}>
                    {m.nom} — attendu : {EXPECTED_STATUS_LABELS[m.attendu]},
                    statut : {DELIVERABLE_STATUS_LABELS[m.statut]}
                  </li>
                ))}
              </ul>
              <Link
                href={`/projets/${projet.id}/livrables`}
                className="mt-3 inline-block font-medium text-indigo-600 hover:text-indigo-800"
              >
                Mettre à jour les livrables →
              </Link>
            </div>
          )}
        </Card>
      ) : null}

      <h2 className="mb-3 text-sm font-semibold text-slate-900">
        Historique des revues de décision
      </h2>
      {reviews.length === 0 ? (
        <Card className="p-6 text-sm text-slate-500">
          Aucune revue soumise pour l'instant.
        </Card>
      ) : (
        <div className="space-y-3">
          {reviews.map(({ gate, review }) => {
            const dejaStatue = review.decisions.some(
              (d) => d.userId === user.userId,
            );
            return (
              <Card key={review.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="indigo">{gate.code}</Badge>
                    <span className="text-sm font-medium text-slate-900">
                      {gate.objectif}
                    </span>
                    <Badge
                      tone={
                        review.statut === "APPROUVEE"
                          ? "green"
                          : review.statut === "REJETEE"
                            ? "red"
                            : "sky"
                      }
                    >
                      {review.statut === "EN_ATTENTE"
                        ? "En attente"
                        : review.statut === "APPROUVEE"
                          ? "Approuvée"
                          : "Rejetée"}
                    </Badge>
                  </div>
                  <span className="text-xs text-slate-500">
                    Demandée le {formatDate(review.demandeLe)} par{" "}
                    {review.requestedBy?.nom ?? "—"}
                  </span>
                </div>

                {review.decisions.length > 0 ? (
                  <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    {review.decisions.map((d) => (
                      <li key={d.id}>
                        <span className="font-medium">{d.user.nom}</span> :{" "}
                        {d.decision === "APPROUVE" ? "Approuve" : "Rejette"}
                        {d.commentaire ? ` — « ${d.commentaire} »` : ""}{" "}
                        <span className="text-slate-400">
                          ({formatDate(d.createdAt)})
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {review.statut === "EN_ATTENTE" &&
                peutApprouver(user.role) &&
                !dejaStatue ? (
                  <ReviewDecisionForm reviewId={review.id} />
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
