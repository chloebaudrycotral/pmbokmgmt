"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  majTacheStatut,
  majTacheStructure,
  supprimerTache,
} from "@/app/actions/noyau";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/risques";
import { inputClass, labelClass, secondaryButtonClass } from "@/components/ui";

interface TacheLigne {
  id: string;
  nom: string;
  code: string;
  dureeJours: number;
  jalon: boolean;
  parentId: string | null;
  responsableId: string | null;
  statut: string;
  avancement: number;
  predecessors: { id: string; code: string; nom: string }[];
}

interface Option {
  id: string;
  code: string;
  nom: string;
}

export function TaskRowActions({
  tache,
  taches,
  membres,
}: {
  tache: TacheLigne;
  taches: Option[];
  membres: { id: string; nom: string }[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [statut, setStatut] = useState(tache.statut);
  const [avancement, setAvancement] = useState(tache.avancement);

  function executer(action: (fd: FormData) => Promise<void>, fd: FormData) {
    startTransition(async () => {
      await action(fd);
      router.refresh();
    });
  }

  function enregistrerStatut() {
    const fd = new FormData();
    fd.set("taskId", tache.id);
    fd.set("statut", statut);
    fd.set("avancement", String(avancement));
    executer(majTacheStatut, fd);
  }

  function supprimer() {
    if (!window.confirm(`Supprimer la tâche « ${tache.nom} » ?`)) return;
    const fd = new FormData();
    fd.set("taskId", tache.id);
    executer(supprimerTache, fd);
  }

  const predIds = new Set(tache.predecessors.map((p) => p.id));

  return (
    <>
      <td className="px-2 py-2">
        <select
          value={statut}
          onChange={(e) => setStatut(e.target.value)}
          className={`${inputClass} w-28 py-1 text-xs`}
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {TASK_STATUS_LABELS[s as TaskStatus]}
            </option>
          ))}
        </select>
      </td>
      <td className="px-2 py-2">
        <div className="flex items-center gap-1">
          <input
            type="number"
            min="0"
            max="100"
            value={avancement}
            onChange={(e) => setAvancement(Number(e.target.value))}
            className={`${inputClass} w-16 py-1 text-xs`}
          />
          <span className="text-slate-400">%</span>
        </div>
      </td>
      <td className="relative px-3 py-2">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={isPending}
            onClick={enregistrerStatut}
            className={`${secondaryButtonClass} px-2 py-1 text-xs`}
          >
            {isPending ? "…" : "Enregistrer"}
          </button>
          <details>
            <summary className="cursor-pointer text-indigo-600">Modifier</summary>
            <div className="absolute right-0 z-10 mt-1 w-80 rounded-md border border-slate-200 bg-white p-3 text-left shadow-lg">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  executer(
                    majTacheStructure,
                    new FormData(e.currentTarget),
                  );
                }}
                className="space-y-2"
              >
                <input type="hidden" name="taskId" value={tache.id} />
                <div>
                  <label className={labelClass}>Nom</label>
                  <input
                    name="nom"
                    defaultValue={tache.nom}
                    required
                    className={inputClass}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Code WBS</label>
                    <input
                      name="code"
                      defaultValue={tache.code}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Durée (jours)</label>
                    <input
                      name="dureeJours"
                      type="number"
                      min="0"
                      defaultValue={tache.dureeJours}
                      className={inputClass}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Parent</label>
                    <select
                      name="parentId"
                      defaultValue={tache.parentId ?? ""}
                      className={inputClass}
                    >
                      <option value="">— Racine —</option>
                      {taches
                        .filter((t) => t.id !== tache.id)
                        .map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.code} {t.nom}
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Responsable</label>
                    <select
                      name="responsableId"
                      defaultValue={tache.responsableId ?? ""}
                      className={inputClass}
                    >
                      <option value="">— Non assigné —</option>
                      {membres.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.nom}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    name="jalon"
                    defaultChecked={tache.jalon}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  Jalon (durée 0)
                </label>
                <fieldset>
                  <legend className={labelClass}>Prédécesseurs</legend>
                  <div className="grid max-h-32 grid-cols-1 gap-1 overflow-y-auto rounded border border-slate-200 p-2">
                    {taches
                      .filter((t) => t.id !== tache.id)
                      .map((t) => (
                        <label
                          key={t.id}
                          className="flex items-center gap-1.5 text-xs text-slate-600"
                        >
                          <input
                            type="checkbox"
                            name="predecessors"
                            value={t.id}
                            defaultChecked={predIds.has(t.id)}
                            className="h-3.5 w-3.5 accent-indigo-600"
                          />
                          <span className="truncate">
                            {t.code} {t.nom}
                          </span>
                        </label>
                      ))}
                  </div>
                </fieldset>
                <button
                  type="submit"
                  disabled={isPending}
                  className={`${secondaryButtonClass} w-full px-2 py-1 text-xs`}
                >
                  Enregistrer les modifications
                </button>
              </form>
            </div>
          </details>
          <button
            type="button"
            disabled={isPending}
            onClick={supprimer}
            className="px-2 py-1 text-left text-xs text-red-600 hover:text-red-800"
          >
            Supprimer
          </button>
        </div>
      </td>
    </>
  );
}
