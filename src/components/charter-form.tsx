"use client";

import { useActionState } from "react";
import { majCharte } from "@/app/actions/noyau";
import type { ActionState } from "@/app/actions/projets";
import { StateMessage } from "@/components/state-message";
import { SubmitButton } from "@/components/submit-button";
import {
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/components/ui";

interface CharterValues {
  justification: string;
  objectifs: string;
  perimetre: string;
  budgetAuthorise: number | null;
  sponsor: string;
  autoritePctl: string;
  dateApprobation: Date | null;
  approbateur: string;
}

export function CharterForm({
  projectId,
  charter,
}: {
  projectId: string;
  charter: CharterValues | null;
}) {
  const [state, formAction] = useActionState<ActionState, FormData>(
    majCharte,
    {},
  );

  const dateValeur = charter?.dateApprobation
    ? new Date(charter.dateApprobation).toISOString().slice(0, 10)
    : "";

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div>
        <label htmlFor="justification" className={labelClass}>
          Justification commerciale / business case
        </label>
        <textarea
          id="justification"
          name="justification"
          rows={3}
          defaultValue={charter?.justification}
          className={inputClass}
          placeholder="Pourquoi ce projet ? Opportunité de marché, analyse de rentabilité, alignement stratégique…"
        />
      </div>
      <div>
        <label htmlFor="objectifs" className={labelClass}>
          Objectifs (spécifiques, mesurables)
        </label>
        <textarea
          id="objectifs"
          name="objectifs"
          rows={3}
          defaultValue={charter?.objectifs}
          className={inputClass}
          placeholder="Ex. Mettre sur le marché le produit X d'ici DR5, avec un taux de défaut < 1 %…"
        />
      </div>
      <div>
        <label htmlFor="perimetre" className={labelClass}>
          Périmètre de haut niveau (inclus / exclus)
        </label>
        <textarea
          id="perimetre"
          name="perimetre"
          rows={3}
          defaultValue={charter?.perimetre}
          className={inputClass}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="budgetAuthorise" className={labelClass}>
            Budget autorisé (€)
          </label>
          <input
            id="budgetAuthorise"
            name="budgetAuthorise"
            type="number"
            min="0"
            step="1000"
            defaultValue={charter?.budgetAuthorise ?? ""}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sponsor" className={labelClass}>
            Sponsor
          </label>
          <input
            id="sponsor"
            name="sponsor"
            defaultValue={charter?.sponsor}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label htmlFor="autoritePctl" className={labelClass}>
          Niveau d'autorité du chef de projet (PCTL)
        </label>
        <textarea
          id="autoritePctl"
          name="autoritePctl"
          rows={2}
          defaultValue={charter?.autoritePctl}
          className={inputClass}
          placeholder="Décisions déléguées, seuils d'escalade au sponsor / comité…"
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="dateApprobation" className={labelClass}>
            Date d'approbation
          </label>
          <input
            id="dateApprobation"
            name="dateApprobation"
            type="date"
            defaultValue={dateValeur}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="approbateur" className={labelClass}>
            Approbateur de la charte
          </label>
          <input
            id="approbateur"
            name="approbateur"
            defaultValue={charter?.approbateur}
            className={inputClass}
          />
        </div>
      </div>

      <StateMessage state={state} />
      <SubmitButton className={primaryButtonClass}>
        Enregistrer la charte
      </SubmitButton>
    </form>
  );
}
