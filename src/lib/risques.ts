export const NIVEAUX_ECHELLE = [1, 2, 3, 4, 5] as const;

export const PROBABILITE_LABELS: Record<number, string> = {
  1: "1 — Très faible",
  2: "2 — Faible",
  3: "3 — Moyenne",
  4: "4 — Élevée",
  5: "5 — Très élevée",
};

export const IMPACT_LABELS: Record<number, string> = {
  1: "1 — Négligeable",
  2: "2 — Mineur",
  3: "3 — Modéré",
  4: "4 — Majeur",
  5: "5 — Critique",
};

export type NiveauRisque = "Faible" | "Moyen" | "Élevé" | "Critique";

export const RISK_STATUSES = ["OUVERT", "EN_TRAITEMENT", "CLOS"] as const;
export type RiskStatus = (typeof RISK_STATUSES)[number];

export const RISK_STATUS_LABELS: Record<RiskStatus, string> = {
  OUVERT: "Ouvert",
  EN_TRAITEMENT: "En traitement",
  CLOS: "Clos",
};

export const TASK_STATUSES = ["A_FAIRE", "EN_COURS", "TERMINE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  A_FAIRE: "À faire",
  EN_COURS: "En cours",
  TERMINE: "Terminé",
};

export function scoreRisque(probabilite: number, impact: number): number {
  return borneEchelle(probabilite) * borneEchelle(impact);
}

export function niveauRisque(score: number): NiveauRisque {
  if (score >= 20) return "Critique";
  if (score >= 12) return "Élevé";
  if (score >= 6) return "Moyen";
  return "Faible";
}

export function borneEchelle(valeur: number): number {
  if (!Number.isFinite(valeur)) return 1;
  return Math.min(5, Math.max(1, Math.round(valeur)));
}

export const NIVEAU_TONES: Record<
  NiveauRisque,
  "green" | "amber" | "red" | "indigo"
> = {
  Faible: "green",
  Moyen: "amber",
  Élevé: "red",
  Critique: "indigo",
};

/** Couleur de fond de la matrice 5×5 (probabilité en lignes, impact en colonnes). */
export function couleurCelluleMatrice(
  probabilite: number,
  impact: number,
): string {
  const niveau = niveauRisque(scoreRisque(probabilite, impact));
  switch (niveau) {
    case "Faible":
      return "bg-emerald-100 text-emerald-900";
    case "Moyen":
      return "bg-amber-100 text-amber-900";
    case "Élevé":
      return "bg-orange-200 text-orange-900";
    case "Critique":
      return "bg-red-200 text-red-900";
  }
}
