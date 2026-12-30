"use client";

import { useActionState } from "react";
import { creerTache } from "@/app/actions/noyau";
import type { ActionState } from "@/app/actions/projets";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/ui";

interface TacheOption {
  id: string;
  code: string;
  nom: string;
}

interface MembreOption {
  id: string;
  nom: string;
}

export function TaskCreateForm({
  projectId,
  taches,
  membres,
}: {
  projectId: string;
  taches: TacheOption[];
  membres: MembreOption[];
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    creerTache,
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      <div className="grid grid-cols-6 gap-3">
        <div className="col-span-2">
          <label htmlFor="nom" className={labelClass}>
            Nom de la tâche *
          </label>
          <input
            id="nom"
            name="nom"
            required
            minLength={2}
            className={inputClass}
            placeholder="Ex. Spécifications techniques"
          />
        </div>
        <div>
          <label htmlFor="code" className={labelClass}>
            Code WBS
          </label>
          <input
            id="code"
            name="code"
            className={inputClass}
            placeholder="Ex. 2.1"
          />
        </div>
        <div>
          <label htmlFor="dureeJours" className={labelClass}>
            Durée (jours)
          </label>
          <input
            id="dureeJours"
            name="dureeJours"
            type="number"
            min="0"
            defaultValue={1}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="parentId" className={labelClass}>
            Tâche parente
          </label>
          <select
            id="parentId"
            name="parentId"
            className={inputClass}
            defaultValue=""
          >
            <option value="">— Racine —</option>
            {taches.map((t) => (
              <option key={t.id} value={t.id}>
                {t.code} {t.nom}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="responsableId" className={labelClass}>
            Responsable
          </label>
          <select
            id="responsableId"
            name="responsableId"
            className={inputClass}
            defaultValue=""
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

      <div className="flex flex-wrap items-start gap-4">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="jalon" className="h-4 w-4 accent-indigo-600" />
          Jalon (durée 0)
        </label>
        {taches.length > 0 ? (
          <fieldset className="min-w-72 flex-1">
            <legend className={labelClass}>
              Prédécesseurs (fin → début)
            </legend>
            <div className="grid max-h-28 grid-cols-2 gap-x-3 overflow-y-auto rounded-md border border-slate-200 p-2">
              {taches.map((t) => (
                <label
                  key={t.id}
                  className="flex items-center gap-1.5 text-xs text-slate-600"
                >
                  <input
                    type="checkbox"
                    name="predecessors"
                    value={t.id}
                    className="h-3.5 w-3.5 accent-indigo-600"
                  />
                  <span className="truncate">
                    {t.code} {t.nom}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        ) : null}
      </div>

      <StateMessage state={state} />
      <SubmitButton className={primaryButtonClass}>
        Ajouter la tâche
      </SubmitButton>
    </form>
  );
}
