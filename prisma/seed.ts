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

  console.log(
    `Seed terminé : ${UTILISATEURS.length} utilisateurs, projet « ${projet.nom} » avec ${DR_GATES.length} jalons et ${projet.deliverables.length} livrables.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
