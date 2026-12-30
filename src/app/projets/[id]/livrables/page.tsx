import { requireUser } from "@/lib/auth";
import { chargerProjet, jalonCourant } from "@/lib/projets";
import { majLivrable } from "@/app/actions/projets";
import {
  DELIVERABLE_STATUSES,
  DELIVERABLE_STATUS_LABELS,
  DR_CODES,
  EXPECTED_STATUS_LABELS,
  parseAttendus,
  peutModifier,
  type ExpectedStatus,
} from "@/lib/plc";
import { ProjectHeader } from "@/components/project-header";
import { SubmitButton } from "@/components/submit-button";
import { Badge, Card, inputClass, secondaryButtonClass } from "@/components/ui";

export default async function ProjetLivrablesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireUser();
  const projet = await chargerProjet(id);
  const courant = jalonCourant(projet.gates);
  const editing = peutModifier(user.role);

  return (
    <div>
      <ProjectHeader
        projetId={projet.id}
        nom={projet.nom}
        description={projet.description}
        actif="livrables"
      />

      <Card className="mb-4 flex flex-wrap gap-x-6 gap-y-1 px-4 py-3 text-xs text-slate-600">
        {(Object.keys(EXPECTED_STATUS_LABELS) as ExpectedStatus[]).map(
          (cle) => (
            <span key={cle}>
              <Badge tone="indigo">{cle}</Badge>{" "}
              {EXPECTED_STATUS_LABELS[cle]}
            </span>
          ),
        )}
        <span className="text-slate-400">
          Colonne surlignée = jalon courant ({courant?.code ?? "terminé"}). Décocher
          « Applicable » exclut un livrable non requis pour ce projet (tailoring).
        </span>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-left uppercase tracking-wide text-slate-500">
              <th className="sticky left-0 bg-white px-3 py-2 font-medium">
                Livrable
              </th>
              <th className="px-2 py-2 font-medium">Responsable</th>
              {DR_CODES.map((code) => (
                <th
                  key={code}
                  className={`px-2 py-2 text-center font-medium ${
                    courant?.code === code ? "bg-indigo-50 text-indigo-700" : ""
                  }`}
                >
                  {code}
                </th>
              ))}
              <th className="px-3 py-2 font-medium">Statut réel</th>
              <th className="px-3 py-2 font-medium">Version</th>
              <th className="px-3 py-2 font-medium">Applicable</th>
              {editing ? <th className="px-3 py-2" /> : null}
            </tr>
          </thead>
          <tbody>
            {projet.deliverables.map((livrable) => {
              const attendus = parseAttendus(livrable.attendusJson);
              return (
                <tr
                  key={livrable.id}
                  className={`border-b border-slate-100 last:border-0 ${
                    livrable.actif ? "" : "opacity-40"
                  }`}
                >
                  <td className="sticky left-0 max-w-64 bg-white px-3 py-2">
                    <div className="font-medium text-slate-900">
                      {livrable.nom}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {livrable.groupe ? `${livrable.groupe} · ` : ""}
                      Approb. : {livrable.approbateurs || "—"}
                    </div>
                  </td>
                  <td className="max-w-40 px-2 py-2 text-slate-600">
                    {livrable.responsable || "—"}
                  </td>
                  {DR_CODES.map((code) => {
                    const attendu = attendus[code];
                    return (
                      <td
                        key={code}
                        className={`px-2 py-2 text-center ${
                          courant?.code === code ? "bg-indigo-50" : ""
                        }`}
                      >
                        {attendu ? (
                          <Badge
                            tone={
                              attendu === "F"
                                ? "green"
                                : attendu === "R"
                                  ? "indigo"
                                  : attendu === "U"
                                    ? "amber"
                                    : "sky"
                            }
                          >
                            {attendu}
                          </Badge>
                        ) : (
                          <span className="text-slate-300">·</span>
                        )}
                      </td>
                    );
                  })}
                  {editing ? (
                    <form action={majLivrable} className="contents">
                      <input
                        type="hidden"
                        name="livrableId"
                        value={livrable.id}
                      />
                      <td className="px-3 py-2">
                        <select
                          name="statut"
                          defaultValue={livrable.statut}
                          className={`${inputClass} w-40 py-1 text-xs`}
                        >
                          {DELIVERABLE_STATUSES.map((statut) => (
                            <option key={statut} value={statut}>
                              {DELIVERABLE_STATUS_LABELS[statut]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          name="version"
                          defaultValue={livrable.version}
                          placeholder="ex. 1.0"
                          className={`${inputClass} w-20 py-1 text-xs`}
                        />
                      </td>
                      <td className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          name="actif"
                          defaultChecked={livrable.actif}
                          className="h-4 w-4 accent-indigo-600"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <SubmitButton
                          className={`${secondaryButtonClass} px-2 py-1 text-xs`}
                          pendingLabel="…"
                        >
                          Enregistrer
                        </SubmitButton>
                      </td>
                    </form>
                  ) : (
                    <>
                      <td className="px-3 py-2">
                        {DELIVERABLE_STATUS_LABELS[
                          livrable.statut as keyof typeof DELIVERABLE_STATUS_LABELS
                        ]}
                      </td>
                      <td className="px-3 py-2">{livrable.version || "—"}</td>
                      <td className="px-3 py-2 text-center">
                        {livrable.actif ? "Oui" : "Non"}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
