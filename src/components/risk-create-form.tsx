"use client";

import { useActionState } from "react";
import { creerRisque } from "@/app/actions/noyau";
import type { ActionState } from "@/app/actions/projets";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import {
  IMPACT_LABELS,
  NIVEAUX_ECHELLE,
  PROBABILITE_LABELS,
} from "@/lib/risques";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/ui";

export function RiskCreateForm({ projectId }: { projectId: string }) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    creerRisque,
    {},
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="projectId" value={projectId} />
      <div>
        <label htmlFor="description" className={labelClass}>
          Description du risque * (cause → événement → consequence)
        </label>
        <textarea
          id="description"
          name="description"
          required
          minLength={3}
          rows={2}
          className={inputClass}
          placeholder="Ex. Retard de livraison d'un composant critique pouvant décaler la qualification…"
        />
      </div>
      <div className="grid grid-cols-4 gap-3">
        <div>
          <label htmlFor="categorie" className={labelClass}>
            Catégorie
          </label>
          <input
            id="categorie"
            name="categorie"
            className={inputClass}
            placeholder="Technique, planning…"
          />
        </div>
        <div>
          <label htmlFor="probabilite" className={labelClass}>
            Probabilité
          </label>
          <select
            id="probabilite"
            name="probabilite"
            defaultValue="3"
            className={inputClass}
          >
            {NIVEAUX_ECHELLE.map((n) => (
              <option key={n} value={n}>
                {PROBABILITE_LABELS[n]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="impact" className={labelClass}>
            Impact
          </label>
          <select
            id="impact"
            name="impact"
            defaultValue="3"
            className={inputClass}
          >
            {NIVEAUX_ECHELLE.map((n) => (
              <option key={n} value={n}>
                {IMPACT_LABELS[n]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="proprietaire" className={labelClass}>
            Propriétaire du risque
          </label>
          <input
            id="proprietaire"
            name="proprietaire"
            className={inputClass}
          />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label htmlFor="attenuation" className={labelClass}>
            Plan d'atténuation
          </label>
          <textarea
            id="attenuation"
            name="attenuation"
            rows={2}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="contingence" className={labelClass}>
            Plan de contingence
          </label>
          <textarea
            id="contingence"
            name="contingence"
            rows={2}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="declencheur" className={labelClass}>
            Seuil / déclencheur
          </label>
          <textarea
            id="declencheur"
            name="declencheur"
            rows={2}
            className={inputClass}
          />
        </div>
      </div>

      <StateMessage state={state} />
      <SubmitButton className={primaryButtonClass}>
        Ajouter le risque
      </SubmitButton>
    </form>
  );
}
