"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { majRisque, supprimerRisque } from "@/app/actions/noyau";
import {
  NIVEAUX_ECHELLE,
  NIVEAU_TONES,
  RISK_STATUSES,
  RISK_STATUS_LABELS,
  niveauRisque,
  scoreRisque,
  type RiskStatus,
} from "@/lib/risques";
import {
  Badge,
  inputClass,
  labelClass,
  secondaryButtonClass,
} from "@/components/ui";

interface RisqueLigne {
  id: string;
  probabilite: number;
  impact: number;
  statut: string;
  proprietaire: string;
  attenuation: string;
  contingence: string;
  declencheur: string;
  description: string;
}

export function RiskRowActions({ risque }: { risque: RisqueLigne }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [probabilite, setProbabilite] = useState(risque.probabilite);
  const [impact, setImpact] = useState(risque.impact);
  const [statut, setStatut] = useState(risque.statut);
  const [proprietaire, setProprietaire] = useState(risque.proprietaire);

  const score = scoreRisque(probabilite, impact);
  const niveau = niveauRisque(score);

  function executer(action: (fd: FormData) => Promise<void>, fd: FormData) {
    startTransition(async () => {
      await action(fd);
      router.refresh();
    });
  }

  function enregistrer() {
    const fd = new FormData();
    fd.set("riskId", risque.id);
    fd.set("probabilite", String(probabilite));
    fd.set("impact", String(impact));
    fd.set("statut", statut);
    fd.set("proprietaire", proprietaire);
    fd.set("attenuation", risque.attenuation);
    fd.set("contingence", risque.contingence);
    fd.set("declencheur", risque.declencheur);
    executer(majRisque, fd);
  }

  function supprimer() {
    if (!window.confirm("Supprimer ce risque du registre ?")) return;
    const fd = new FormData();
    fd.set("riskId", risque.id);
    executer(supprimerRisque, fd);
  }

  return (
    <>
      <td className="px-2 py-2">
        <input
          value={proprietaire}
          onChange={(e) => setProprietaire(e.target.value)}
          className={`${inputClass} w-28 py-1 text-xs`}
        />
      </td>
      <td className="px-2 py-2">
        <select
          value={probabilite}
          onChange={(e) => setProbabilite(Number(e.target.value))}
          className={`${inputClass} w-16 py-1 text-xs`}
        >
          {NIVEAUX_ECHELLE.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </td>
      <td className="px-2 py-2">
        <select
          value={impact}
          onChange={(e) => setImpact(Number(e.target.value))}
          className={`${inputClass} w-16 py-1 text-xs`}
        >
          {NIVEAUX_ECHELLE.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </td>
      <td className="whitespace-nowrap px-2 py-2">
        <Badge tone={NIVEAU_TONES[niveau]}>
          {score} · {niveau}
        </Badge>
      </td>
      <td className="px-2 py-2">
        <select
          value={statut}
          onChange={(e) => setStatut(e.target.value)}
          className={`${inputClass} w-32 py-1 text-xs`}
        >
          {RISK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {RISK_STATUS_LABELS[s as RiskStatus]}
            </option>
          ))}
        </select>
      </td>
      <td className="relative px-3 py-2">
        <div className="flex flex-col gap-1">
          <button
            type="button"
            disabled={isPending}
            onClick={enregistrer}
            className={`${secondaryButtonClass} px-2 py-1 text-xs`}
          >
            {isPending ? "…" : "Enregistrer"}
          </button>
          <details>
            <summary className="cursor-pointer text-indigo-600">
              Plans de réponse
            </summary>
            <div className="absolute right-0 z-10 mt-1 w-96 rounded-md border border-slate-200 bg-white p-3 text-left shadow-lg">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  fd.set("probabilite", String(probabilite));
                  fd.set("impact", String(impact));
                  fd.set("statut", statut);
                  fd.set("proprietaire", proprietaire);
                  executer(majRisque, fd);
                }}
                className="space-y-2"
              >
                <input type="hidden" name="riskId" value={risque.id} />
                <div>
                  <label className={labelClass}>Plan d'atténuation</label>
                  <textarea
                    name="attenuation"
                    rows={2}
                    defaultValue={risque.attenuation}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Plan de contingence</label>
                  <textarea
                    name="contingence"
                    rows={2}
                    defaultValue={risque.contingence}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className={labelClass}>Seuil / déclencheur</label>
                  <textarea
                    name="declencheur"
                    rows={2}
                    defaultValue={risque.declencheur}
                    className={inputClass}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className={`${secondaryButtonClass} w-full px-2 py-1 text-xs`}
                >
                  Enregistrer les plans de réponse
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
