import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export async function chargerProjet(id: string) {
  const projet = await db.project.findUnique({
    where: { id },
    include: {
      gates: {
        orderBy: { ordre: "asc" },
        include: {
          reviews: {
            orderBy: { demandeLe: "desc" },
            include: {
              requestedBy: true,
              decisions: { include: { user: true } },
            },
          },
        },
      },
      deliverables: { orderBy: { nom: "asc" } },
      charter: true,
      tasks: {
        orderBy: [{ ordre: "asc" }, { code: "asc" }],
        include: {
          predecessors: { select: { id: true, code: true, nom: true } },
          responsable: { select: { id: true, nom: true } },
        },
      },
      risks: { orderBy: { createdAt: "asc" } },
      members: { include: { user: { select: { nom: true, email: true } } } },
    },
  });
  if (!projet) notFound();
  return projet;
}

export type ProjetComplet = NonNullable<
  Awaited<ReturnType<typeof chargerProjet>>
>;

export function jalonCourant<
  T extends { code: string; statut: string; ordre: number },
>(gates: T[]): T | null {
  return gates.find((g) => g.statut !== "VALIDE") ?? null;
}
