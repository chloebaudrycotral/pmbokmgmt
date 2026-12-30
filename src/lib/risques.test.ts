import { describe, expect, it } from "vitest";
import {
  borneEchelle,
  niveauRisque,
  scoreRisque,
} from "@/lib/risques";

describe("scoreRisque", () => {
  it("multiplie probabilité et impact", () => {
    expect(scoreRisque(4, 5)).toBe(20);
    expect(scoreRisque(1, 1)).toBe(1);
    expect(scoreRisque(3, 3)).toBe(9);
  });

  it("borde les valeurs hors échelle 1–5", () => {
    expect(scoreRisque(0, 5)).toBe(5);
    expect(scoreRisque(9, 9)).toBe(25);
    expect(borneEchelle(Number.NaN)).toBe(1);
    expect(borneEchelle(3.6)).toBe(4);
  });
});

describe("niveauRisque", () => {
  it("applique les seuils Faible / Moyen / Élevé / Critique", () => {
    expect(niveauRisque(1)).toBe("Faible");
    expect(niveauRisque(5)).toBe("Faible");
    expect(niveauRisque(6)).toBe("Moyen");
    expect(niveauRisque(11)).toBe("Moyen");
    expect(niveauRisque(12)).toBe("Élevé");
    expect(niveauRisque(19)).toBe("Élevé");
    expect(niveauRisque(20)).toBe("Critique");
    expect(niveauRisque(25)).toBe("Critique");
  });
});
