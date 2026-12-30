"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { peutModifier } from "@/lib/plc";
import {
  RISK_STATUSES,
  TASK_STATUSES,
  borneEchelle,
  type RiskStatus,
  type TaskStatus,
} from "@/lib/risques";
import type { ActionState } from "@/app/actions/projets";

async function verifierAccesProjet(projectId: string) {
  const user = await requireUser();
  if (!peutModifier(user.role)) return null;
  const projet = await db.project.findUnique({ where: { id: projectId } });
  if (!projet) return null;
  return { user, projet };
}

function revaliderProjet(projectId: string, onglet: string) {
  revalidatePath(`/projets/${projectId}`);
  revalidatePath(`/projets/${projectId}/${onglet}`);
}

// ---------------------------------------------------------------- Charte

const charteSchema = z.object({
  projectId: z.string().min(1),
  justification: z.string().trim().max(5000).optional(),
  objectifs: z.string().trim().max(5000).optional(),
  perimetre: z.string().trim().max(5000).optional(),
  budgetAuthorise: z.string().optional(),
  sponsor: z.string().trim().max(200).optional(),
  autoritePctl: z.string().trim().max(2000).optional(),
  dateApprobation: z.string().optional(),
  approbateur: z.string().trim().max(200).optional(),
});

export async function majCharte(
  _precedent: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const brut = Object.fromEntries(formData.entries());
  const resultat = charteSchema.safeParse(brut);
  if (!resultat.success) return { erreur: "Entrée invalide." };
  const donnees = resultat.data;

  const acces = await verifierAccesProjet(donnees.projectId);
  if (!acces) {
    return { erreur: "Projet introuvable ou droits insuffisants." };
  }

  const budget = donnees.budgetAuthorise
    ? Number(donnees.budgetAuthorise.replace(",", "."))
    : null;
  if (budget !== null && (!Number.isFinite(budget) || budget < 0)) {
    return { erreur: "Budget autorisé invalide." };
  }
  const dateApprobation = donnees.dateApprobation
    ? new Date(donnees.dateApprobation)
    : null;

  await db.charter.upsert({
    where: { projectId: donnees.projectId },
    create: {
      projectId: donnees.projectId,
      justification: donnees.justification ?? "",
      objectifs: donnees.objectifs ?? "",
      perimetre: donnees.perimetre ?? "",
      budgetAuthorise: budget,
      sponsor: donnees.sponsor ?? "",
      autoritePctl: donnees.autoritePctl ?? "",
      dateApprobation,
      approbateur: donnees.approbateur ?? "",
    },
    update: {
      justification: donnees.justification ?? "",
      objectifs: donnees.objectifs ?? "",
      perimetre: donnees.perimetre ?? "",
      budgetAuthorise: budget,
      sponsor: donnees.sponsor ?? "",
      autoritePctl: donnees.autoritePctl ?? "",
      dateApprobation,
      approbateur: donnees.approbateur ?? "",
    },
  });

  revaliderProjet(donnees.projectId, "charte");
  return { succes: "Charte projet enregistrée." };
}

// ---------------------------------------------------------------- Tâches

const tacheSchema = z.object({
  projectId: z.string().min(1),
  nom: z.string().trim().min(2, "Le nom de la tâche est requis."),
  code: z.string().trim().max(50).optional(),
  parentId: z.string().optional(),
  dureeJours: z.coerce.number().int().min(0).max(10000).default(1),
  jalon: z.string().optional(),
  responsableId: z.string().optional(),
});

function idsValides(formData: FormData, cle: string): string[] {
  return formData
    .getAll(cle)
    .map(String)
    .filter((v) => v.length > 0);
}

export async function creerTache(
  _precedent: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const resultat = tacheSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!resultat.success) {
    return {
      erreur: resultat.error.issues[0]?.message ?? "Entrée invalide.",
    };
  }
  const donnees = resultat.data;
  const acces = await verifierAccesProjet(donnees.projectId);
  if (!acces) return { erreur: "Projet introuvable ou droits insuffisants." };

  const predecessors = idsValides(formData, "predecessors");
  const parentId = donnees.parentId || null;

  const tache = await db.task.create({
    data: {
      projectId: donnees.projectId,
      nom: donnees.nom,
      code: donnees.code ?? "",
      parentId,
      dureeJours: donnees.jalon === "on" ? 0 : donnees.dureeJours,
      jalon: donnees.jalon === "on",
      responsableId: donnees.responsableId || null,
      predecessors: { connect: predecessors.map((id) => ({ id })) },
    },
  });

  revaliderProjet(donnees.projectId, "taches");
  return { succes: `Tâche « ${tache.nom} » créée.` };
}

export async function majTacheStatut(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  const tache = await db.task.findUnique({ where: { id: taskId } });
  if (!tache) return;
  const acces = await verifierAccesProjet(tache.projectId);
  if (!acces) return;

  const statut = String(formData.get("statut") ?? "");
  const avancement = Number(formData.get("avancement") ?? "");
  if (!TASK_STATUSES.includes(statut as TaskStatus)) return;
  if (!Number.isFinite(avancement) || avancement < 0 || avancement > 100) return;

  await db.task.update({
    where: { id: taskId },
    data: {
      statut,
      avancement: Math.round(avancement),
    },
  });
  revaliderProjet(tache.projectId, "taches");
}

export async function majTacheStructure(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  const tache = await db.task.findUnique({ where: { id: taskId } });
  if (!tache) return;
  const acces = await verifierAccesProjet(tache.projectId);
  if (!acces) return;

  const nom = String(formData.get("nom") ?? "").trim();
  const dureeJours = Number(formData.get("dureeJours") ?? "");
  if (nom.length < 2 || !Number.isInteger(dureeJours) || dureeJours < 0) return;

  const jalon = formData.get("jalon") === "on";
  const parentId = String(formData.get("parentId") ?? "") || null;
  const responsableId = String(formData.get("responsableId") ?? "") || null;
  const predecessors = idsValides(formData, "predecessors").filter(
    (id) => id !== taskId,
  );

  await db.task.update({
    where: { id: taskId },
    data: {
      nom,
      code: String(formData.get("code") ?? "").trim(),
      dureeJours: jalon ? 0 : dureeJours,
      jalon,
      parentId: parentId === taskId ? null : parentId,
      responsableId,
      predecessors: { set: predecessors.map((id) => ({ id })) },
    },
  });
  revaliderProjet(tache.projectId, "taches");
}

export async function supprimerTache(formData: FormData): Promise<void> {
  const taskId = String(formData.get("taskId") ?? "");
  const tache = await db.task.findUnique({ where: { id: taskId } });
  if (!tache) return;
  const acces = await verifierAccesProjet(tache.projectId);
  if (!acces) return;

  await db.task.delete({ where: { id: taskId } });
  revaliderProjet(tache.projectId, "taches");
}

// ---------------------------------------------------------------- Risques

const risqueSchema = z.object({
  projectId: z.string().min(1),
  description: z
    .string()
    .trim()
    .min(3, "La description du risque est requise.")
    .max(2000),
  categorie: z.string().trim().max(200).optional(),
  proprietaire: z.string().trim().max(200).optional(),
  attenuation: z.string().trim().max(5000).optional(),
  contingence: z.string().trim().max(5000).optional(),
  declencheur: z.string().trim().max(2000).optional(),
});

export async function creerRisque(
  _precedent: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const resultat = risqueSchema.safeParse(
    Object.fromEntries(formData.entries()),
  );
  if (!resultat.success) {
    return {
      erreur: resultat.error.issues[0]?.message ?? "Entrée invalide.",
    };
  }
  const donnees = resultat.data;
  const acces = await verifierAccesProjet(donnees.projectId);
  if (!acces) return { erreur: "Projet introuvable ou droits insuffisants." };

  await db.risk.create({
    data: {
      projectId: donnees.projectId,
      description: donnees.description,
      categorie: donnees.categorie ?? "",
      proprietaire: donnees.proprietaire ?? "",
      attenuation: donnees.attenuation ?? "",
      contingence: donnees.contingence ?? "",
      declencheur: donnees.declencheur ?? "",
      probabilite: borneEchelle(Number(formData.get("probabilite"))),
      impact: borneEchelle(Number(formData.get("impact"))),
    },
  });

  revaliderProjet(donnees.projectId, "risques");
  return { succes: "Risque ajouté au registre." };
}

export async function majRisque(formData: FormData): Promise<void> {
  const riskId = String(formData.get("riskId") ?? "");
  const risque = await db.risk.findUnique({ where: { id: riskId } });
  if (!risque) return;
  const acces = await verifierAccesProjet(risque.projectId);
  if (!acces) return;

  const statut = String(formData.get("statut") ?? "");
  if (!RISK_STATUSES.includes(statut as RiskStatus)) return;

  await db.risk.update({
    where: { id: riskId },
    data: {
      statut,
      probabilite: borneEchelle(Number(formData.get("probabilite"))),
      impact: borneEchelle(Number(formData.get("impact"))),
      proprietaire: String(formData.get("proprietaire") ?? ""),
      attenuation: String(formData.get("attenuation") ?? ""),
      contingence: String(formData.get("contingence") ?? ""),
      declencheur: String(formData.get("declencheur") ?? ""),
    },
  });
  revaliderProjet(risque.projectId, "risques");
}

export async function supprimerRisque(formData: FormData): Promise<void> {
  const riskId = String(formData.get("riskId") ?? "");
  const risque = await db.risk.findUnique({ where: { id: riskId } });
  if (!risque) return;
  const acces = await verifierAccesProjet(risque.projectId);
  if (!acces) return;

  await db.risk.delete({ where: { id: riskId } });
  revaliderProjet(risque.projectId, "risques");
}
