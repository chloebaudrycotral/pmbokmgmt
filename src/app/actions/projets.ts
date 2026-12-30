"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import {
  DELIVERABLE_STATUSES,
  DR_GATES,
  estRole,
  peutApprouver,
  peutModifier,
  verifierPassageJalon,
  type DeliverableStatus,
} from "@/lib/plc";
import catalogue from "@/lib/plc-catalog.json";

export interface ActionState {
  erreur?: string;
  succes?: string;
}

const projetSchema = z.object({
  nom: z.string().trim().min(2, "Le nom du projet est requis (2 caractères min.)."),
  description: z.string().trim().max(2000).optional(),
  dateDebut: z.string().optional(),
  dateFinCible: z.string().optional(),
});

function dateOuNull(valeur: string | undefined): Date | null {
  if (!valeur) return null;
  const date = new Date(valeur);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function instancierReferentiel(projectId: string) {
  await db.drGate.createMany({
    data: DR_GATES.map((g) => ({
      projectId,
      code: g.code,
      nom: g.nom,
      objectif: g.objectif,
      phase: g.phase,
      ordre: g.ordre,
      statut: g.ordre === 0 ? "EN_PREPARATION" : "A_VENIR",
    })),
  });
  await db.projectDeliverable.createMany({
    data: catalogue.map((l) => ({
      projectId,
      nom: l.nom,
      groupe: l.groupe,
      responsable: l.responsable,
      revue: l.revue,
      approbateurs: l.approbateurs.join(", "),
      attendusJson: JSON.stringify(l.attendus),
    })),
  });
}

export async function creerProjet(
  _precedent: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!peutModifier(user.role)) {
    return { erreur: "Votre rôle ne permet pas de créer un projet." };
  }

  const resultat = projetSchema.safeParse({
    nom: formData.get("nom"),
    description: formData.get("description"),
    dateDebut: formData.get("dateDebut"),
    dateFinCible: formData.get("dateFinCible"),
  });
  if (!resultat.success) {
    return { erreur: resultat.error.issues[0]?.message ?? "Entrée invalide." };
  }

  const projet = await db.project.create({
    data: {
      nom: resultat.data.nom,
      description: resultat.data.description ?? "",
      dateDebut: dateOuNull(resultat.data.dateDebut),
      dateFinCible: dateOuNull(resultat.data.dateFinCible),
      members: {
        create: { userId: user.userId, role: "PCTL", fonction: "PCTL" },
      },
    },
  });
  await instancierReferentiel(projet.id);
  redirect(`/projets/${projet.id}`);
}

export async function majLivrable(formData: FormData): Promise<void> {
  const user = await requireUser();
  if (!peutModifier(user.role)) return;

  const livrableId = String(formData.get("livrableId") ?? "");
  const statut = String(formData.get("statut") ?? "");
  const livrable = await db.projectDeliverable.findUnique({
    where: { id: livrableId },
  });
  if (!livrable) return;
  if (!DELIVERABLE_STATUSES.includes(statut as DeliverableStatus)) return;

  await db.projectDeliverable.update({
    where: { id: livrableId },
    data: {
      statut,
      version: String(formData.get("version") ?? ""),
      emplacement: String(formData.get("emplacement") ?? ""),
      actif: formData.get("actif") === "on",
    },
  });
  revalidatePath(`/projets/${livrable.projectId}`);
  revalidatePath(`/projets/${livrable.projectId}/livrables`);
  revalidatePath(`/projets/${livrable.projectId}/revues`);
}

export async function demanderRevue(
  _precedent: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!peutModifier(user.role)) {
    return { erreur: "Votre rôle ne permet pas de demander une revue." };
  }

  const gateId = String(formData.get("gateId") ?? "");
  const gate = await db.drGate.findUnique({
    where: { id: gateId },
    include: {
      project: { include: { gates: true, deliverables: true } },
      reviews: { where: { statut: "EN_ATTENTE" } },
    },
  });
  if (!gate) return { erreur: "Jalon introuvable." };
  if (gate.statut === "VALIDE") {
    return { erreur: `${gate.code} est déjà validé.` };
  }
  if (gate.reviews.length > 0) {
    return { erreur: `Une revue ${gate.code} est déjà en attente de décision.` };
  }

  const verification = verifierPassageJalon(
    gate.project.gates,
    gate.project.deliverables.map((l) => ({
      id: l.id,
      nom: l.nom,
      statut: l.statut as DeliverableStatus,
      attendusJson: l.attendusJson,
      actif: l.actif,
    })),
    gate.code as (typeof DR_GATES)[number]["code"],
  );
  if (!verification.authorised) {
    return { erreur: verification.motif };
  }

  await db.$transaction([
    db.drReview.create({
      data: { gateId: gate.id, requestedById: user.userId },
    }),
    db.drGate.update({
      where: { id: gate.id },
      data: { statut: "EN_REVUE" },
    }),
  ]);

  revalidatePath(`/projets/${gate.projectId}`);
  revalidatePath(`/projets/${gate.projectId}/revues`);
  return {
    succes: `Revue ${gate.code} soumise au comité. Les approbateurs peuvent désormais statuer.`,
  };
}

const decisionSchema = z.object({
  reviewId: z.string().min(1),
  decision: z.enum(["APPROUVE", "REJETE"]),
  commentaire: z.string().trim().max(2000).optional(),
});

export async function deciderRevue(
  _precedent: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  if (!estRole(user.role) || !peutApprouver(user.role)) {
    return {
      erreur: "Seuls les approbateurs (sponsor / comité) peuvent statuer.",
    };
  }

  const resultat = decisionSchema.safeParse({
    reviewId: formData.get("reviewId"),
    decision: formData.get("decision"),
    commentaire: formData.get("commentaire"),
  });
  if (!resultat.success) return { erreur: "Décision invalide." };

  const review = await db.drReview.findUnique({
    where: { id: resultat.data.reviewId },
    include: { gate: true, decisions: { where: { userId: user.userId } } },
  });
  if (!review) return { erreur: "Revue introuvable." };
  if (review.statut !== "EN_ATTENTE") {
    return { erreur: "Cette revue a déjà été traitée." };
  }
  if (review.decisions.length > 0) {
    return { erreur: "Vous avez déjà statué sur cette revue." };
  }

  const approuvee = resultat.data.decision === "APPROUVE";
  await db.$transaction([
    db.reviewDecision.create({
      data: {
        reviewId: review.id,
        userId: user.userId,
        decision: resultat.data.decision,
        commentaire: resultat.data.commentaire ?? "",
      },
    }),
    db.drReview.update({
      where: { id: review.id },
      data: {
        statut: approuvee ? "APPROUVEE" : "REJETEE",
        decidedAt: new Date(),
        commentaire: resultat.data.commentaire ?? "",
      },
    }),
    db.drGate.update({
      where: { id: review.gateId },
      data: {
        statut: approuvee ? "VALIDE" : "REJETE",
        dateReelle: approuvee ? new Date() : null,
      },
    }),
  ]);

  if (approuvee) {
    const suivant = DR_GATES.find((g) => g.ordre === review.gate.ordre + 1);
    if (suivant) {
      await db.drGate.updateMany({
        where: { projectId: review.gate.projectId, code: suivant.code },
        data: { statut: "EN_PREPARATION" },
      });
    }
  }

  revalidatePath(`/projets/${review.gate.projectId}`);
  revalidatePath(`/projets/${review.gate.projectId}/revues`);
  return {
    succes: `Revue ${review.gate.code} ${approuvee ? "approuvée" : "rejetée"}.`,
  };
}
