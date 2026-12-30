export interface TacheCpm {
  id: string;
  dureeJours: number;
  jalon: boolean;
  predecessorIds: string[];
}

export interface ResultatTacheCpm {
  id: string;
  debutTot: number;
  finTot: number;
  debutTard: number;
  finTard: number;
  marge: number;
  critique: boolean;
}

export interface ResultatCpm {
  taches: Map<string, ResultatTacheCpm>;
  dureeTotale: number;
  cheminCritique: string[];
}

export class CycleDetecteError extends Error {
  constructor() {
    super(
      "Le graphe des dépendances contient un cycle : le planning ne peut pas être calculé.",
    );
    this.name = "CycleDetecteError";
  }
}

function dureeEffective(tache: TacheCpm): number {
  if (tache.jalon) return 0;
  return Math.max(0, Math.round(tache.dureeJours));
}

/**
 * Méthode du chemin critique (CPM) : calcul au plus tôt / au plus tard,
 * marges et chemin critique. Les offsets sont exprimés en jours calendaires
 * relatifs au démarrage du projet (offset 0).
 */
export function calculerCpm(taches: TacheCpm[]): ResultatCpm {
  const parId = new Map(taches.map((t) => [t.id, t]));
  const successeurs = new Map<string, string[]>();
  const degreEntrant = new Map<string, number>();

  for (const tache of taches) {
    degreEntrant.set(tache.id, 0);
    successeurs.set(tache.id, []);
  }
  for (const tache of taches) {
    for (const predId of tache.predecessorIds) {
      if (!parId.has(predId) || predId === tache.id) continue;
      successeurs.get(predId)!.push(tache.id);
      degreEntrant.set(tache.id, (degreEntrant.get(tache.id) ?? 0) + 1);
    }
  }

  // Tri topologique (Kahn)
  const file = taches
    .filter((t) => (degreEntrant.get(t.id) ?? 0) === 0)
    .map((t) => t.id);
  const ordre: string[] = [];
  while (file.length > 0) {
    const id = file.shift()!;
    ordre.push(id);
    for (const succId of successeurs.get(id) ?? []) {
      degreEntrant.set(succId, (degreEntrant.get(succId) ?? 1) - 1);
      if (degreEntrant.get(succId) === 0) file.push(succId);
    }
  }
  if (ordre.length !== taches.length) throw new CycleDetecteError();

  const debutTot = new Map<string, number>();
  const finTot = new Map<string, number>();
  for (const id of ordre) {
    const tache = parId.get(id)!;
    const preds = tache.predecessorIds.filter((p) => parId.has(p));
    const debut = preds.reduce((max, p) => Math.max(max, finTot.get(p) ?? 0), 0);
    debutTot.set(id, debut);
    finTot.set(id, debut + dureeEffective(tache));
  }

  const dureeTotale = taches.reduce(
    (max, t) => Math.max(max, finTot.get(t.id) ?? 0),
    0,
  );

  const finTard = new Map<string, number>();
  const debutTard = new Map<string, number>();
  for (const id of [...ordre].reverse()) {
    const tache = parId.get(id)!;
    const succs = successeurs.get(id) ?? [];
    const fin = succs.reduce(
      (min, s) => Math.min(min, debutTard.get(s) ?? dureeTotale),
      dureeTotale,
    );
    finTard.set(id, fin);
    debutTard.set(id, fin - dureeEffective(tache));
  }

  const resultat = new Map<string, ResultatTacheCpm>();
  for (const tache of taches) {
    const marge = (debutTard.get(tache.id) ?? 0) - (debutTot.get(tache.id) ?? 0);
    resultat.set(tache.id, {
      id: tache.id,
      debutTot: debutTot.get(tache.id) ?? 0,
      finTot: finTot.get(tache.id) ?? 0,
      debutTard: debutTard.get(tache.id) ?? 0,
      finTard: finTard.get(tache.id) ?? 0,
      marge,
      critique: marge === 0,
    });
  }

  // Chemin critique : chaîne des tâches critiques depuis les tâches sans
  // prédécesseur jusqu'aux tâches terminales, en privilégiant la continuité.
  const cheminCritique: string[] = [];
  const critiques = taches.filter((t) => resultat.get(t.id)!.critique);
  let courant = critiques.find((t) => {
    const preds = t.predecessorIds.filter((p) => parId.has(p));
    return preds.length === 0 || (resultat.get(t.id)!.debutTot === 0);
  });
  const visites = new Set<string>();
  while (courant && !visites.has(courant.id)) {
    visites.add(courant.id);
    cheminCritique.push(courant.id);
    const r = resultat.get(courant.id)!;
    courant = critiques.find((t) => {
      if (visites.has(t.id)) return false;
      const preds = t.predecessorIds.filter((p) => parId.has(p));
      return preds.includes(courant!.id) && resultat.get(t.id)!.debutTot === r.finTot;
    });
  }

  return { taches: resultat, dureeTotale, cheminCritique };
}

export function ajouterJours(date: Date, jours: number): Date {
  const resultat = new Date(date);
  resultat.setDate(resultat.getDate() + jours);
  return resultat;
}
