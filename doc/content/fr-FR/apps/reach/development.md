---
title: Développement
description: L’organisation du code source de NocoReach, son modèle de données, les commandes courantes, les points d’entrée habituels pour le personnaliser et sa documentation d’API.
---

NocoReach est une application NocoBase 3 complète, avec ses propres tables, services, API et pages construits sur le modèle d’application. Tout son code source est dans le [dépôt GitHub](https://github.com/nocobase/NocoReach), et vous pouvez ajouter des sources de données, des pages, des règles et des rapports.

Nous vous recommandons de confier les modifications du code à un agent de code comme Claude Code ou Codex. Le fichier `AGENTS.md` à la racine du dépôt fixe les conventions de développement, et `pnpm install` synchronise aussi les skills de développement de NocoBase 3 dans `.agents/skills/`. Pour récupérer le code et le démarrer localement, consultez [Prise en main](get-started.md#run-from-the-source-code).

## Organisation du code

Le code propre à NocoReach se trouve surtout à ces endroits :

```text
client/
  nocoreach-routes.ts          Routes et menus des pages métier
  pages/                       Pages métier : enseignements, opportunités, tâches, pages de données et paramètres
server/
  nocoreach/                   Cœur métier : sources de données, analyse quotidienne, mots-clés, exécution et publication
  nocoreach/demo-data/         Données de démonstration
  providers/                   Relie les services métier à NocoBase
  routes/                      API HTTP
  access/                      Rôles, droits, invitations et clés API
shared/                        Code commun au client et au serveur
  playbook-catalog.ts          Procédures intégrées
  analysis-rule-categories.ts  Catégories des règles d’analyse
  event-taxonomy.ts            Classement des événements GA4 par niveau
  i18n/                        Traductions de l’interface et des textes de l’IA
database/main/migrations/      Migrations de base de données
collectors/                    Collecteurs pour Bilibili et Xiaohongshu
tests/                         Tests
```

Les autres répertoires suivent l’organisation commune des applications NocoBase 3 ; consultez [Structure du projet](../../develop/app/start/project-structure.md).

## Modèle de données

Les tables métier commencent par `nr` dans le code et par `nr_` dans la base de données. Les principales :

| Table | Ce qu’elle contient |
| --- | --- |
| `nrTasks` | Tâches |
| `nrSnapshots` | Données synchronisées depuis chaque source et résultats d’analyse |
| `nrSyncJobs`, `nrSyncPartitions` | Synchronisations et leur avancement |
| `nrKeywordRuns`, `nrKeywordCandidates` | Recherches de mots-clés et leurs résultats |
| `nrPageDays` | Données de trafic et de recherche de chaque page, par jour |
| `nrProjectMembers`, `nrMemberInvitations` | Membres des projets et invitations |
| `nrVariables` | Paramètres et identifiants chiffrés |

Pour modifier une table, ajoutez une migration et laissez telles quelles celles déjà publiées ; consultez [Migrations de base de données](../../develop/app/database/migrations.md). Les données de ces tables ont leur propre structure et leur propre validation : écrivez-les par un service ou une API plutôt que directement dans la base.

## Commandes courantes

| Commande | Ce qu’elle fait |
| --- | --- |
| `pnpm dev` | Démarre le serveur et le client avec rechargement à chaud ; les migrations en attente s’exécutent au démarrage |
| `pnpm build` | Compile dans `dist/` |
| `pnpm start` | Exécute la version compilée |
| `pnpm test` | Exécute les tests de `tests/` |
| `pnpm typecheck` | Vérifie les types du client et du serveur |
| `pnpm lint` | Analyse le code avec le linter |
| `pnpm check` | Exécute toutes les vérifications, les tests et la compilation ; à utiliser avant une publication |
| `pnpm nocobase db apply` | Exécute les migrations et les seeds en attente sans démarrer l’application |

Pour les modifications courantes, n’exécutez que les tests concernés, par exemple `pnpm exec vitest related --run server/nocoreach/signals.ts`.

## Personnalisations courantes

De nombreux réglages ne demandent aucun code : les [règles d’analyse](daily-analysis.md), les [procédures](playbooks.md), les [compétences](skills.md), les [connaissances du projet](project-knowledge.md), les [rôles](members-and-keys.md#custom-roles) et les [destinations de publication](publishing-targets.md) se modifient tous dans l’interface.

Lorsqu’il faut modifier le code, commencez ici :

| Pour | Partir de |
| --- | --- |
| Ajouter une page | Créez-la dans `client/pages/` et déclarez sa route et son menu dans `client/nocoreach-routes.ts` ; consultez [Pages et menus](../../develop/app/client/pages-and-menus.md) |
| Ajouter une source de données | Inspirez-vous d’un fichier `*-source.ts` existant dans `server/nocoreach/`, comme `hackernews-source.ts` |
| Ajouter une règle d’analyse intégrée | Le code des signaux dans `server/nocoreach/` et `shared/analysis-rule-categories.ts` |
| Modifier une procédure intégrée | `shared/playbook-catalog.ts` |
| Modifier le classement des événements par niveau | `shared/event-taxonomy.ts` |
| Ajouter une API | `server/routes/`, en vérifiant vous-même la connexion et les droits ; consultez [Routes](../../develop/app/server/routes.md) et [Autorisation](../../develop/app/server/authorization.md) |
| Modifier les textes de l’interface | `shared/i18n/` ; consultez [Internationalisation](../../develop/app/client/i18n.md) |

Pour les autres conventions, consultez [`docs/DEVELOPMENT.md`](https://github.com/nocobase/NocoReach/blob/main/docs/DEVELOPMENT.md) dans le dépôt.

## Documentation de l’API

Une fois connecté, vous pouvez lire la documentation de l’API dans l’application :

- Document OpenAPI : `<URL de l’application>/api/swagger`
- Page Swagger interactive : `<URL de l’application>/api/swagger/docs`, en général `http://127.0.0.1:13000/main/api/swagger/docs` en développement local

Les API métier se trouvent sous `/api/nocoreach/<resource>/<action>`. Les requêtes utilisent une session connectée ou un en-tête `x-api-key` ; consultez [Clés personnelles et clés de l’organisation](members-and-keys.md#personal-and-organization-keys).
