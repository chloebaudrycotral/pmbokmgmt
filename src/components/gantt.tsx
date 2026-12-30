import { ajouterJours } from "@/lib/cpm";
import { formatDate } from "@/lib/presentation";

export interface LigneGantt {
  id: string;
  code: string;
  nom: string;
  jalon: boolean;
  statut: string;
  avancement: number;
  critique: boolean;
  debutTot: number;
  finTot: number;
  marge: number;
}

export function Gantt({
  lignes,
  dateDebut,
  dureeTotale,
}: {
  lignes: LigneGantt[];
  dateDebut: Date;
  dureeTotale: number;
}) {
  if (lignes.length === 0) {
    return (
      <p className="p-4 text-sm text-slate-500">
        Aucune tâche planifiée. Ajoutez des tâches ci-dessous pour générer le
        diagramme de Gantt.
      </p>
    );
  }

  const total = Math.max(dureeTotale, 1);
  const dateFin = ajouterJours(dateDebut, dureeTotale);
  const tries = [...lignes].sort(
    (a, b) => a.debutTot - b.debutTot || a.code.localeCompare(b.code),
  );

  return (
    <div className="overflow-x-auto p-4">
      <div className="min-w-[46rem]">
        <div className="mb-2 flex justify-between text-xs text-slate-500">
          <span>
            Début : <strong>{formatDate(dateDebut)}</strong>
          </span>
          <span>
            Durée totale : <strong>{dureeTotale} jours</strong> (chemin
            critique en indigo)
          </span>
          <span>
            Fin calculée : <strong>{formatDate(dateFin)}</strong>
          </span>
        </div>
        <div className="space-y-1">
          {tries.map((ligne) => {
            const left = (ligne.debutTot / total) * 100;
            const width = Math.max(
              ((ligne.finTot - ligne.debutTot) / total) * 100,
              0.8,
            );
            return (
              <div key={ligne.id} className="flex items-center gap-2">
                <div className="w-64 shrink-0 truncate text-xs text-slate-700">
                  <span className="mr-1 font-medium text-slate-400">
                    {ligne.code}
                  </span>
                  {ligne.nom}
                </div>
                <div className="relative h-5 flex-1 rounded bg-slate-100">
                  {ligne.jalon ? (
                    <span
                      title={`Jalon ${ligne.nom} — jour ${ligne.debutTot}`}
                      className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-indigo-700"
                      style={{ left: `${left}%` }}
                    />
                  ) : (
                    <div
                      title={`${ligne.nom} : jour ${ligne.debutTot} → ${ligne.finTot} (marge ${ligne.marge} j)`}
                      className={`absolute top-0.5 h-4 rounded-sm ${
                        ligne.statut === "TERMINE"
                          ? "bg-emerald-500"
                          : ligne.critique
                            ? "bg-indigo-600"
                            : "bg-slate-400"
                      }`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                    >
                      {ligne.avancement > 0 && ligne.avancement < 100 ? (
                        <div
                          className="h-full rounded-sm bg-white/40"
                          style={{ width: `${ligne.avancement}%` }}
                        />
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="w-24 shrink-0 text-right text-[11px] text-slate-500">
                  J{ligne.debutTot} → J{ligne.finTot}
                  {ligne.marge > 0 ? ` · m${ligne.marge}` : ""}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex gap-4 text-[11px] text-slate-500">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-indigo-600" />
            Chemin critique
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-400" />
            Marge disponible
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
            Terminé
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rotate-45 bg-indigo-700" />
            Jalon
          </span>
        </div>
      </div>
    </div>
  );
}
