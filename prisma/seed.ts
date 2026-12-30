import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { DR_GATES } from "../src/lib/plc";
import catalogue from "../src/lib/plc-catalog.json";

const db = new PrismaClient();

const UTILISATEURS = [
  { email: "admin@cotral.fr", nom: "Admin Cotral", role: "ADMIN" },
  { email: "pctl@cotral.fr", nom: "Paul Cheffe de Projet", role: "PCTL" },
  {
    email: "marcom@cotral.fr",
    nom: "Marie Directrice MarCom",
    role: "APPROBATEUR",
  },
  {
    email: "qualite@cotral.fr",
    nom: "Quentin Qualité",
    role: "APPROBATEUR",
  },
  { email: "membre@cotral.fr", nom: "Mila Membre R&D", role: "MEMBRE" },
  { email: "lecteur@cotral.fr", nom: "Léo Lecteur", role: "LECTEUR" },
];

async function main() {
  const passwordHash = await bcrypt.hash("demo1234", 12);

  const users = new Map<string, string>();
  for (const u of UTILISATEURS) {
    const user = await db.user.upsert({
      where: { email: u.email },
      update: { nom: u.nom, role: u.role, passwordHash, actif: true },
      create: { ...u, passwordHash },
    });
    users.set(u.email, user.id);
  }

  const existant = await db.project.findFirst({
    where: { nom: "Projet Athéra (démonstration)" },
  });
  if (existant) {
    console.log("Seed : projet de démonstration déjà présent, rien à faire.");
    return;
  }

  const projet = await db.project.create({
    data: {
      nom: "Projet Athéra (démonstration)",
      description:
        "Projet de démonstration instancié avec le référentiel PLC Cotral Lab : jalons DR0–DR7 et matrice des livrables.",
      dateDebut: new Date(),
      members: {
        create: UTILISATEURS.map((u) => ({
          userId: users.get(u.email)!,
          role: u.role,
          fonction: u.role === "APPROBATEUR" ? "Comité de direction" : u.role,
        })),
      },
      gates: {
        create: DR_GATES.map((g) => ({
          code: g.code,
          nom: g.nom,
          objectif: g.objectif,
          phase: g.phase,
          ordre: g.ordre,
          statut: g.ordre === 0 ? "EN_PREPARATION" : "A_VENIR",
        })),
      },
      deliverables: {
        create: catalogue.map((l) => ({
          nom: l.nom,
          groupe: l.groupe,
          responsable: l.responsable,
          revue: l.revue,
          approbateurs: l.approbateurs.join(", "),
          attendusJson: JSON.stringify(l.attendus),
        })),
      },
    },
    include: { deliverables: true },
  });

  // Pré-remplissage DR0 : la plupart des livrables attendus en DR0 sont au
  // statut attendu. « Plan Qualité » et « Statut AMDEC » sont laissés À FAIRE
  // pour illustrer le blocage de la revue tant que la matrice n'est pas conforme.
  const brouillonsDR0 = projet.deliverables.filter((l) => {
    const attendus = JSON.parse(l.attendusJson) as Record<string, string>;
    return attendus.DR0 === "C";
  });
  await db.projectDeliverable.updateMany({
    where: {
      id: { in: brouillonsDR0.map((l) => l.id) },
      nom: { notIn: ["Plan Qualité", "Statut AMDEC"] },
    },
    data: { statut: "BROUILLON", version: "0.1" },
  });
  await db.projectDeliverable.updateMany({
    where: {
      projectId: projet.id,
      nom: { in: ["Présentation DR0"] },
    },
    data: { statut: "VALIDE", version: "1.0" },
  });

  await db.charter.create({
    data: {
      projectId: projet.id,
      justification:
        "Opportunity de marché identifiée en DR0 : les clients cibles demandent une solution plus fiable. Rentabilité validée par la Justification Commerciale (TRI projeté sur 3 ans).",
      objectifs:
        "Mettre sur le marché le produit Athéra d'ici la DR5, dans l'enveloppe de 750 k€, avec un taux de défaut inférieur à 1 % et une première résolution support améliorée de 15 %.",
      perimetre:
        "Inclus : développement produit, industrialisation, qualification CE, plan commercial. Exclus : déclinaisons du produit pour d'autres marchés (plan d'évolution ultérieur).",
      budgetAuthorise: 750000,
      sponsor: "Marie Directrice MarCom",
      autoritePctl:
        "Le PCTL arbitre les décisions techniques et planning courantes. Tout dépassement de budget > 50 k€ ou changement de périmètre est escaladé au comité de direction.",
      dateApprobation: new Date(),
      approbateur: "Marie Directrice MarCom",
    },
  });

  const definitionsTaches = [
    { code: "1.1", nom: "Charte projet validée", duree: 0, jalon: true, preds: [] as string[], resp: "pctl@cotral.fr", statut: "TERMINE", avancement: 100 },
    { code: "1.2", nom: "Plan de développement projet", duree: 5, jalon: false, preds: ["1.1"], resp: "pctl@cotral.fr", statut: "EN_COURS", avancement: 50 },
    { code: "2.1", nom: "Spécifications techniques", duree: 10, jalon: false, preds: ["1.2"], resp: "membre@cotral.fr", statut: "A_FAIRE", avancement: 0 },
    { code: "2.2", nom: "Développement produit", duree: 20, jalon: false, preds: ["2.1"], resp: "membre@cotral.fr", statut: "A_FAIRE", avancement: 0 },
    { code: "2.3", nom: "Vérification produit", duree: 10, jalon: false, preds: ["2.2"], resp: "membre@cotral.fr", statut: "A_FAIRE", avancement: 0 },
    { code: "3.1", nom: "Plan d'industrialisation", duree: 8, jalon: false, preds: ["2.1"], resp: "pctl@cotral.fr", statut: "A_FAIRE", avancement: 0 },
    { code: "3.2", nom: "Qualification produit", duree: 10, jalon: false, preds: ["2.3", "3.1"], resp: "qualite@cotral.fr", statut: "A_FAIRE", avancement: 0 },
    { code: "4.1", nom: "Lancement commercial limité", duree: 0, jalon: true, preds: ["3.2"], resp: "marcom@cotral.fr", statut: "A_FAIRE", avancement: 0 },
  ];
  const tachesParCode = new Map<string, string>();
  for (const t of definitionsTaches) {
    const creee = await db.task.create({
      data: {
        projectId: projet.id,
        code: t.code,
        nom: t.nom,
        dureeJours: t.duree,
        jalon: t.jalon,
        statut: t.statut,
        avancement: t.avancement,
        responsableId: users.get(t.resp),
        predecessors: {
          connect: t.preds
            .map((p) => tachesParCode.get(p))
            .filter((id): id is string => Boolean(id))
            .map((id) => ({ id })),
        },
      },
    });
    tachesParCode.set(t.code, creee.id);
  }

  await db.risk.createMany({
    data: [
      {
        projectId: projet.id,
        description:
          "Retard de livraison d'un composant électronique critique pouvant décaler la qualification produit et la DR4.",
        categorie: "Approvisionnement",
        probabilite: 4,
        impact: 4,
        proprietaire: "Représentant Projet des Achats",
        attenuation:
          "Double sourçage qualifié et commandes anticipées dès DR2.",
        contingence: "Stock de sécurité sur les composants critiques.",
        declencheur: "Retard fournisseur supérieur à 2 semaines.",
      },
      {
        projectId: projet.id,
        description:
          "Non-conformité CE détectée lors des tests de qualification, nécessitant une reprise de conception.",
        categorie: "Qualité",
        probabilite: 2,
        impact: 5,
        proprietaire: "Représentant Projet de la Qualité",
        attenuation: "Revue de conception prématurée avec le laboratoire certifié.",
        contingence: "Reserve planning de 2 semaines avant DR4.",
        declencheur: "Échec à un essai de type.",
      },
      {
        projectId: projet.id,
        description:
          "Sous-estimation de la charge de développement logiciel (biais d'optimisme sur les tâches nouvelles).",
        categorie: "Planning",
        probabilite: 3,
        impact: 3,
        proprietaire: "PCTL",
        attenuation: "Estimations à trois points et revue hebdomadaire de l'avancement.",
        contingence: "Renfort ponctuel de la R&D.",
        declencheur: "Derive > 10 % sur le chemin critique.",
      },
      {
        projectId: projet.id,
        description: "Indisponibilité de la salle d'essais sur le créneau prévu.",
        categorie: "Ressources",
        probabilite: 1,
        impact: 2,
        statut: "CLOS",
        proprietaire: "Représentant Projet de la Qualité",
      },
    ],
  });

  console.log(
    `Seed terminé : ${UTILISATEURS.length} utilisateurs, projet « ${projet.nom} » avec ${DR_GATES.length} jalons, ${projet.deliverables.length} livrables, ${definitionsTaches.length} tâches et 4 risques.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
