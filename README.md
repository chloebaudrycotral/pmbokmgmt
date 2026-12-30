# PMBOK Mgmt

Logiciel de pilotage de projets basé sur le **PMBOK 8e édition** (7 domaines de
performance, 12 principes, tailoring) et sur le **processus PLC Cotral Lab** à
revues de décision **DR0 → DR7**.

## Lot 1 — Socle & PLC (livré)

- Authentification par email/mot de passe (session JWT signée, cookie httpOnly)
  et rôles : Admin, PCTL, Approbateur (sponsor/comité), Membre, Lecteur.
- Portefeuille de projets avec progression PLC.
- Instanciation automatique du référentiel PLC à la création d'un projet :
  - 8 jalons DR0–DR7 (objectifs et phases du processus PLC) ;
  - matrice des **43 livrables** extraite du référentiel `ID04.018` avec, pour
    chaque livrable, responsable, approbateurs et statut attendu par DR
    (`C` concept, `F` final validé, `U` mis à jour, `R` révisé).
- Suivi du statut réel des livrables et **tailoring** (livrable non applicable).
- **Workflow de passage de jalon** : le PCTL soumet la revue au comité uniquement
  si le jalon précédent est validé et si tous les livrables attendus sont
  conformes ; les approbateurs approuvent ou rejettent, avec historisation des
  décisions.

## Stack

Next.js (App Router) · TypeScript strict · Prisma · SQLite en développement
(PostgreSQL cible en production) · Tailwind CSS · JWT (`jose`) · bcrypt ·
Vitest. Interface en français, sobre et dense.

## Tester sans rien installer : GitHub Codespaces

Aucune installation locale n'est requise (pas de Node.js, pas de droits admin) :

1. Ouvrir https://github.com/codespaces/new?repo=chloebaudrycotral/pmbokmgmt&ref=vibe/lot2-noyau-pmbok-f9a4dd
   (ou : page de la branche → **Code** → **Codespaces** → **Create codespace**).
2. Laisser l'initialisation se terminer (~2–3 min) : le `postCreateCommand`
   installe les dépendances, crée la base SQLite et seed les données de démo ;
   le `postStartCommand` lance le serveur de développement.
3. Le port **3000** est détecté automatiquement : cliquer sur **« Open in
   browser »** dans la notification, ou onglet **Ports** → icône globe sur la
   ligne 3000.
4. Se connecter avec `pctl@cotral.fr` / `demo1234` (voir comptes plus bas).

En cas de souci : dans le terminal du Codespace, vérifier le journal
`cat /tmp/pmbokmgmt-dev.log`, ou relancer manuellement `npm run dev`.

Si l'erreur « Invalid Server Actions request » apparaît lors de la connexion :
elle vient du contrôle CSRF des Server Actions derrière le relais de port
Codespaces. Mettre à jour la branche (`git pull`), puis dans le terminal :

```bash
pkill -f next-server
export SERVER_ACTIONS_ALLOWED_ORIGINS="*.app.github.dev,*.preview.app.github.dev,*.github.dev"
nohup npm run dev > /tmp/pmbokmgmt-dev.log 2>&1 &
```

Puis fermer l'onglet de l'application et le rouvrir (rechargement complet
`Ctrl+Shift+R`) avant de se connecter. Un Codespace recréé à partir de la
branche à jour applique ce correctif automatiquement (`containerEnv`).

## Démarrage

```bash
cp .env.example .env        # puis renseigner SESSION_SECRET
npm install
npx prisma db push
npm run db:seed             # utilisateurs de démo + projet « Athéra »
npm run dev                 # http://localhost:3000
```

Comptes de démonstration (mot de passe `demo1234`) :
`admin@cotral.fr`, `pctl@cotral.fr`, `marcom@cotral.fr` (approbateur),
`qualite@cotral.fr` (approbateur), `membre@cotral.fr`, `lecteur@cotral.fr`.

Dans le projet de démonstration, « Plan Qualité » et « Statut AMDEC » sont
volontairement laissés « À faire » : passez-les au statut attendu en DR0
(Brouillon) dans l'onglet **Livrables** pour débloquer la soumission de la
revue DR0, puis connectez-vous en `marcom@cotral.fr` pour l'approuver.

## Vérifications

```bash
npm run typecheck
npm test
npm run build
```

## Lot 2 — Noyau PMBOK (livré)

- **Charte projet** (domaine Governance) : justification commerciale, objectifs
  SMART, périmètre, budget autorisé, sponsor, autorité du PCTL, approbation.
- **WBS & planning** (domaines Scope et Schedule) : tâches/paquets de travail
  hiérarchiques, responsables, dépendances fin→début, jalons ; **diagramme de
  Gantt** et **chemin critique (CPM)** calculés automatiquement (dates au plus
  tôt/tard, marges, détection de cycles), ancrés sur la date de début projet.
- **Registre des risques** (domaine Risk) : probabilité × impact sur échelle
  1–5, score et niveau (Faible/Moyen/Élevé/Critique), matrice 5×5, propriétaire,
  plans d'atténuation et de contingence, seuils de déclenchement, statuts.
- **CI GitHub Actions** (`.github/workflows/ci.yml`) : typecheck, tests
  unitaires et build de production sur chaque PR et push sur `main`.

## Feuille de route

- **Lot 3 — Domaines étendus** : finance (EVM, SPI/CPI), parties prenantes,
  ressources, qualité, communications.
- **Lot 4 — Intégrations** : export MS Project/Excel, API REST, calendriers.

## Notes sur les données source

- La matrice des livrables est Extraite de `ID04.018 Liste des livrables PLC`
  (feuille « Matrice des livrables du PLC », colonnes F→M = DR0→DR7).
- La ligne « Synthèse des retours d'expérience » porte un `F` en colonne DR0
  dans le fichier source : corrigée en `F` **DR7** (cohérent avec un rapport de
  fin de projet), à confirmer avec le référent qualité. Le référentiel reste
  modifiable par projet.
