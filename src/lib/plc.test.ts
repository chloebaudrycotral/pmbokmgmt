import { describe, expect, it } from "vitest";
import {
  DR_CODES,
  DR_GATES,
  evaluerJalon,
  parseAttendus,
  statutSatisfait,
  verifierPassageJalon,
  type DeliverableStatus,
} from "@/lib/plc";
import catalogue from "@/lib/plc-catalog.json";

describe("Référentiel PLC", () => {
  it("définit les 8 revues DR0 à DR7 dans l'ordre", () => {
    expect(DR_GATES.map((g) => g.code)).toEqual([...DR_CODES]);
    expect(DR_GATES).toHaveLength(8);
    expect(DR_GATES.map((g) => g.ordre)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });

  it("correspond aux objectifs du processus PLC Cotral Lab", () => {
    const objectifs = Object.fromEntries(
      DR_GATES.map((g) => [g.code, g.objectif]),
    );
    expect(objectifs.DR0).toBe("Valider opportunité");
    expect(objectifs.DR1).toBe("Valider planning");
    expect(objectifs.DR7).toBe("Clôturer produit");
  });
});

describe("Catalogue des livrables (matrice Excel ID04.018)", () => {
  it("contient les 43 livrables de la matrice", () => {
    expect(catalogue).toHaveLength(43);
  });

  it("ne contient que des statuts attendus valides sur des DR connues", () => {
    for (const livrable of catalogue) {
      expect(livrable.nom.length).toBeGreaterThan(0);
      for (const [code, statut] of Object.entries(livrable.attendus)) {
        expect(DR_CODES).toContain(code);
        expect(["C", "F", "U", "R"]).toContain(statut);
      }
    }
  });

  it("reprend les attendus clés de la matrice source", () => {
    const parNom = Object.fromEntries(catalogue.map((l) => [l.nom, l]));
    expect(parNom["Présentation DR0"].attendus).toEqual({ DR0: "F" });
    expect(parNom["Justification Commerciale"].attendus).toEqual({
      DR0: "C",
      DR1: "F",
      DR4: "R",
    });
    expect(parNom["Plan de Fin de Vie"].attendus).toEqual({
      DR5: "C",
      DR6: "F",
      DR7: "R",
    });
    // Coquille du fichier source corrigée : le F était en colonne DR0.
    expect(parNom["Synthèse des retours d’expérience"].attendus).toEqual({
      DR7: "F",
    });
  });
});

describe("parseAttendus", () => {
  it("ignore les valeurs invalides et le JSON corrompu", () => {
    expect(
      parseAttendus('{"DR0":"C","DR1":"X","DR9":"F"}'),
    ).toEqual({ DR0: "C" });
    expect(parseAttendus("pas du json")).toEqual({});
  });
});

describe("statutSatisfait", () => {
  const cas: [Expected, DeliverableStatus, boolean][] = [
    ["C", "A_FAIRE", false],
    ["C", "BROUILLON", true],
    ["C", "VALIDE", true],
    ["F", "BROUILLON", false],
    ["F", "EN_COURS", false],
    ["F", "VALIDE", true],
    ["F", "REVISE", true],
    ["U", "BROUILLON", false],
    ["U", "EN_COURS", true],
    ["U", "VALIDE", true],
    ["R", "VALIDE", false],
    ["R", "REVISE", true],
    ["R", "A_FAIRE", false],
  ];
  type Expected = "C" | "F" | "U" | "R";

  it.each(cas)("attendu %s + statut %s → %s", (attendu, reel, attenduResultat) => {
    expect(statutSatisfait(attendu, reel)).toBe(attenduResultat);
  });
});

describe("evaluerJalon", () => {
  const livrables = [
    {
      id: "1",
      nom: "Présentation DR0",
      statut: "VALIDE" as DeliverableStatus,
      attendusJson: '{"DR0":"F"}',
      actif: true,
    },
    {
      id: "2",
      nom: "Plan Qualité",
      statut: "A_FAIRE" as DeliverableStatus,
      attendusJson: '{"DR0":"C","DR1":"F"}',
      actif: true,
    },
    {
      id: "3",
      nom: "Livrable non applicable",
      statut: "A_FAIRE" as DeliverableStatus,
      attendusJson: '{"DR0":"C"}',
      actif: false,
    },
  ];

  it("compte les conformes et liste les manquants (hors livrables non applicables)", () => {
    const evaluation = evaluerJalon(livrables, "DR0");
    expect(evaluation.nbAttendus).toBe(2);
    expect(evaluation.nbConformes).toBe(1);
    expect(evaluation.pret).toBe(false);
    expect(evaluation.manquants.map((m) => m.nom)).toEqual(["Plan Qualité"]);
  });

  it("déclare le jalon prêt quand tout est conforme", () => {
    const evaluation = evaluerJalon(
      livrables.map((l) =>
        l.id === "2" ? { ...l, statut: "BROUILLON" as DeliverableStatus } : l,
      ),
      "DR0",
    );
    expect(evaluation.pret).toBe(true);
  });

  it("n'est jamais prêt sans livrable attendu", () => {
    expect(evaluerJalon(livrables, "DR7").pret).toBe(false);
  });
});

describe("verifierPassageJalon", () => {
  const livrablesConformes = [
    {
      id: "1",
      nom: "Présentation DR1",
      statut: "VALIDE" as DeliverableStatus,
      attendusJson: '{"DR1":"F"}',
      actif: true,
    },
  ];

  it("bloque DR1 tant que DR0 n'est pas validé", () => {
    const gates = [
      { code: "DR0", statut: "EN_PREPARATION", ordre: 0 },
      { code: "DR1", statut: "A_VENIR", ordre: 1 },
    ];
    const resultat = verifierPassageJalon(gates, livrablesConformes, "DR1");
    expect(resultat.authorised).toBe(false);
    expect(resultat.motif).toContain("DR0");
  });

  it("autorise DR1 quand DR0 est validé et les livrables conformes", () => {
    const gates = [
      { code: "DR0", statut: "VALIDE", ordre: 0 },
      { code: "DR1", statut: "EN_PREPARATION", ordre: 1 },
    ];
    expect(
      verifierPassageJalon(gates, livrablesConformes, "DR1").authorised,
    ).toBe(true);
  });

  it("autorise DR0 sans jalon précédent mais exige la conformité", () => {
    const gates = [{ code: "DR0", statut: "EN_PREPARATION", ordre: 0 }];
    expect(verifierPassageJalon(gates, [], "DR0").authorised).toBe(false);
  });
});
