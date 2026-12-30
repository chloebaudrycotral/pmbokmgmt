import { describe, expect, it } from "vitest";
import {
  CycleDetecteError,
  ajouterJours,
  calculerCpm,
  type TacheCpm,
} from "@/lib/cpm";

function tache(
  id: string,
  dureeJours: number,
  predecessorIds: string[] = [],
  jalon = false,
): TacheCpm {
  return { id, dureeJours, jalon, predecessorIds };
}

// Résea de démonstration :
// A(jalon) → B(5) → C(10) → D(20) → E(10) → G(10) → H(jalon)
//                        └── F(8) ──────────────↗
const RESEAU: TacheCpm[] = [
  tache("A", 0, [], true),
  tache("B", 5, ["A"]),
  tache("C", 10, ["B"]),
  tache("D", 20, ["C"]),
  tache("E", 10, ["D"]),
  tache("F", 8, ["C"]),
  tache("G", 10, ["E", "F"]),
  tache("H", 0, ["G"], true),
];

describe("calculerCpm", () => {
  it("calcule les dates au plus tôt et la durée totale", () => {
    const { taches, dureeTotale } = calculerCpm(RESEAU);
    expect(dureeTotale).toBe(55);
    expect(taches.get("B")).toMatchObject({ debutTot: 0, finTot: 5 });
    expect(taches.get("C")).toMatchObject({ debutTot: 5, finTot: 15 });
    expect(taches.get("D")).toMatchObject({ debutTot: 15, finTot: 35 });
    expect(taches.get("G")).toMatchObject({ debutTot: 45, finTot: 55 });
    expect(taches.get("H")).toMatchObject({ debutTot: 55, finTot: 55 });
  });

  it("calcule les marges et identifie le chemin critique", () => {
    const { taches, cheminCritique } = calculerCpm(RESEAU);
    expect(taches.get("F")!.marge).toBe(22);
    expect(taches.get("F")!.critique).toBe(false);
    expect(taches.get("D")!.critique).toBe(true);
    expect(cheminCritique).toEqual(["A", "B", "C", "D", "E", "G", "H"]);
  });

  it("force la durée des jalons à zéro", () => {
    const { taches } = calculerCpm([tache("J", 5, [], true)]);
    expect(taches.get("J")!.finTot).toBe(0);
  });

  it("ignore les prédécesseurs inconnus ou auto-référents", () => {
    const { dureeTotale } = calculerCpm([
      tache("A", 3, ["INCONNUE", "A"]),
    ]);
    expect(dureeTotale).toBe(3);
  });

  it("détecte les cycles de dépendances", () => {
    expect(() =>
      calculerCpm([tache("X", 1, ["Y"]), tache("Y", 1, ["X"])]),
    ).toThrow(CycleDetecteError);
  });

  it("gère les tâches indépendantes", () => {
    const { taches, dureeTotale } = calculerCpm([
      tache("A", 4),
      tache("B", 7),
    ]);
    expect(dureeTotale).toBe(7);
    expect(taches.get("A")!.marge).toBe(3);
    expect(taches.get("B")!.critique).toBe(true);
  });
});

describe("ajouterJours", () => {
  it("ajoute des jours calendaires", () => {
    const debut = new Date("2026-01-01T00:00:00Z");
    expect(ajouterJours(debut, 10).toISOString()).toBe(
      "2026-01-11T00:00:00.000Z",
    );
  });
});
