import type { DeliverableStatus, GateStatus } from "@/lib/plc";

type Tone = "slate" | "green" | "amber" | "red" | "indigo" | "sky";

export function gateTone(statut: string): Tone {
  const map: Record<GateStatus, Tone> = {
    A_VENIR: "slate",
    EN_PREPARATION: "amber",
    EN_REVUE: "sky",
    VALIDE: "green",
    REJETE: "red",
  };
  return map[statut as GateStatus] ?? "slate";
}

export function deliverableTone(statut: string): Tone {
  const map: Record<DeliverableStatus, Tone> = {
    A_FAIRE: "slate",
    BROUILLON: "sky",
    EN_COURS: "amber",
    VALIDE: "green",
    REVISE: "indigo",
  };
  return map[statut as DeliverableStatus] ?? "slate";
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
