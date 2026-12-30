export const DR_CODES = [
  "DR0",
  "DR1",
  "DR2",
  "DR3",
  "DR4",
  "DR5",
  "DR6",
  "DR7",
] as const;

export type DrCode = (typeof DR_CODES)[number];

export interface DrDefinition {
  code: DrCode;
  nom: string;
  objectif: string;
  phase: string;
  ordre: number;
}

export const DR_GATES: DrDefinition[] = [
  {
    code: "DR0",
    nom: "Revue d'opportunité",
    objectif: "Valider opportunité",
    phase: "Identification du marché, définition des opportunités",
    ordre: 0,
  },
  {
    code: "DR1",
    nom: "Revue de planification",
    objectif: "Valider planning",
    phase:
      "Identification de la solution, évaluation technique, planification et budget, registre des risques",
    ordre: 1,
  },
  {
    code: "DR2",
    nom: "Revue de développement technique",
    objectif: "Valider plan de développement technique",
    phase: "Développement et vérification produit",
    ordre: 2,
  },
  {
    code: "DR3",
    nom: "Revue commerciale",
    objectif: "Valider plan commercial",
    phase: "Préparation du plan marketing et commercial",
    ordre: 3,
  },
  {
    code: "DR4",
    nom: "Revue de lancement limité",
    objectif: "Valider lancement commercial limité",
    phase: "Validation du produit et des processus, lancement du plan marketing",
    ordre: 4,
  },
  {
    code: "DR5",
    nom: "Revue de lancement en volume",
    objectif: "Valider lancement commercial en volume",
    phase: "Déploiement limité",
    ordre: 5,
  },
  {
    code: "DR6",
    nom: "Revue d'arrêt produit",
    objectif: "Valider plan d'arrêt du produit",
    phase: "Déploiement en volume",
    ordre: 6,
  },
  {
    code: "DR7",
    nom: "Revue de clôture",
    objectif: "Clôturer produit",
    phase: "Fin de vie",
    ordre: 7,
  },
];

export type ExpectedStatus = "C" | "F" | "U" | "R";

export const EXPECTED_STATUS_LABELS: Record<ExpectedStatus, string> = {
  C: "Concept / brouillon",
  F: "Document final validé",
  U: "Version mise à jour",
  R: "Version révisée",
};

export type DeliverableStatus =
  | "A_FAIRE"
  | "BROUILLON"
  | "EN_COURS"
  | "VALIDE"
  | "REVISE";

export const DELIVERABLE_STATUSES: DeliverableStatus[] = [
  "A_FAIRE",
  "BROUILLON",
  "EN_COURS",
  "VALIDE",
  "REVISE",
];

export const DELIVERABLE_STATUS_LABELS: Record<DeliverableStatus, string> = {
  A_FAIRE: "À faire",
  BROUILLON: "Brouillon",
  EN_COURS: "En cours de mise à jour",
  VALIDE: "Validé",
  REVISE: "Révisé",
};

export type GateStatus =
  | "A_VENIR"
  | "EN_PREPARATION"
  | "EN_REVUE"
  | "VALIDE"
  | "REJETE";

export const GATE_STATUS_LABELS: Record<GateStatus, string> = {
  A_VENIR: "À venir",
  EN_PREPARATION: "En préparation",
  EN_REVUE: "En revue",
  VALIDE: "Validé",
  REJETE: "Rejeté",
};

export type Role = "ADMIN" | "PCTL" | "APPROBATEUR" | "MEMBRE" | "LECTEUR";

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  PCTL: "Chef de projet (PCTL)",
  APPROBATEUR: "Approbateur / Comité",
  MEMBRE: "Membre",
  LECTEUR: "Lecteur",
};

export type Attendus = Partial<Record<DrCode, ExpectedStatus>>;

export function parseAttendus(attendusJson: string): Attendus {
  try {
    const brut = JSON.parse(attendusJson) as Record<string, string>;
    const attendus: Attendus = {};
    for (const code of DR_CODES) {
      const valeur = brut[code];
      if (valeur === "C" || valeur === "F" || valeur === "U" || valeur === "R") {
        attendus[code] = valeur;
      }
    }
    return attendus;
  } catch {
    return {};
  }
}

/**
 * Détermine si le statut réel d'un livrable satisfait le statut attendu
 * par la matrice PLC pour une revue DR donnée.
 *
 * C (concept) : au moins un brouillon existe.
 * F (final)   : document validé, ou révisé par rapport à sa version validée.
 * U (à jour)  : mise à jour en cours ou aboutie.
 * R (révisé)  : examen du réel par rapport à la version validée effectué.
 */
export function statutSatisfait(
  attendu: ExpectedStatus,
  statutReel: DeliverableStatus,
): boolean {
  switch (attendu) {
    case "C":
      return (
        statutReel === "BROUILLON" ||
        statutReel === "EN_COURS" ||
        statutReel === "VALIDE" ||
        statutReel === "REVISE"
      );
    case "F":
      return statutReel === "VALIDE" || statutReel === "REVISE";
    case "U":
      return (
        statutReel === "EN_COURS" ||
        statutReel === "VALIDE" ||
        statutReel === "REVISE"
      );
    case "R":
      return statutReel === "REVISE";
  }
}

export interface LivrablePourJalon {
  id: string;
  nom: string;
  statut: DeliverableStatus;
  attendusJson: string;
  actif: boolean;
}

export interface LivrableManquant {
  id: string;
  nom: string;
  attendu: ExpectedStatus;
  statut: DeliverableStatus;
}

export interface EvaluationJalon {
  code: DrCode;
  nbAttendus: number;
  nbConformes: number;
  manquants: LivrableManquant[];
  pret: boolean;
}

export function evaluerJalon(
  livrables: LivrablePourJalon[],
  code: DrCode,
): EvaluationJalon {
  const manquants: LivrableManquant[] = [];
  let nbAttendus = 0;

  for (const livrable of livrables) {
    if (!livrable.actif) continue;
    const attendu = parseAttendus(livrable.attendusJson)[code];
    if (!attendu) continue;
    nbAttendus += 1;
    if (!statutSatisfait(attendu, livrable.statut)) {
      manquants.push({
        id: livrable.id,
        nom: livrable.nom,
        attendu,
        statut: livrable.statut,
      });
    }
  }

  return {
    code,
    nbAttendus,
    nbConformes: nbAttendus - manquants.length,
    manquants,
    pret: nbAttendus > 0 && manquants.length === 0,
  };
}

/**
 * Un jalon ne peut passer en revue que si le jalon précédent est validé
 * (DR0 excepté) et si tous les livrables attendus sont conformes.
 */
export function verifierPassageJalon(
  gates: { code: string; statut: string; ordre: number }[],
  livrables: LivrablePourJalon[],
  code: DrCode,
): { authorised: boolean; motif: string; evaluation: EvaluationJalon } {
  const evaluation = evaluerJalon(livrables, code);
  const definition = DR_GATES.find((g) => g.code === code);
  if (!definition) {
    return { authorised: false, motif: "Jalon inconnu.", evaluation };
  }

  if (definition.ordre > 0) {
    const precedent = DR_GATES[definition.ordre - 1];
    const gatePrecedent = gates.find((g) => g.code === precedent.code);
    if (gatePrecedent?.statut !== "VALIDE") {
      return {
        authorised: false,
        motif: `Le jalon ${precedent.code} doit être validé avant de passer ${code} en revue.`,
        evaluation,
      };
    }
  }

  if (!evaluation.pret) {
    return {
      authorised: false,
      motif: `${evaluation.manquants.length} livrable(s) non conforme(s) pour ${code}.`,
      evaluation,
    };
  }

  return { authorised: true, motif: "", evaluation };
}

export function estRole(val: string): val is Role {
  return ["ADMIN", "PCTL", "APPROBATEUR", "MEMBRE", "LECTEUR"].includes(val);
}

export function peutModifier(role: Role): boolean {
  return role === "ADMIN" || role === "PCTL" || role === "MEMBRE";
}

export function peutApprouver(role: Role): boolean {
  return role === "ADMIN" || role === "APPROBATEUR";
}
