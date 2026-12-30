"use client";

import { useActionState } from "react";
import {
  creerProjet,
  type ActionState,
} from "@/app/actions/projets";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/ui";

export function ProjectForm() {
  const [state, formAction] = useActionState<ActionState, FormData>(
    creerProjet,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="nom" className={labelClass}>
          Nom du projet *
        </label>
        <input
          id="nom"
          name="nom"
          required
          minLength={2}
          className={inputClass}
          placeholder="Ex. Projet Athéra"
        />
      </div>
      <div>
        <label htmlFor="description" className={labelClass}>
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          className={inputClass}
          placeholder="Contexte, objectifs, périmètre…"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="dateDebut" className={labelClass}>
            Date de début
          </label>
          <input
            id="dateDebut"
            name="dateDebut"
            type="date"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="dateFinCible" className={labelClass}>
            Date de fin cible
          </label>
          <input
            id="dateFinCible"
            name="dateFinCible"
            type="date"
            className={inputClass}
          />
        </div>
      </div>
      <p className="text-xs text-slate-500">
        Le référentiel PLC sera instancié automatiquement : jalons DR0 à DR7 et
        matrice des 43 livrables avec leurs statuts attendus (C / F / U / R).
      </p>
      <StateMessage state={state} />
      <SubmitButton className={primaryButtonClass}>
        Créer le projet
      </SubmitButton>
    </form>
  );
}
