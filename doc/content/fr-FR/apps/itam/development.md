---
title: "Vue d’ensemble du développement"
description: "L’organisation du code source de NocoITAM, comment le développer, les commandes courantes et la documentation API, ainsi que les capacités héritées du socle NocoBase 3."
---

NocoITAM est une application NocoBase 3 complète : générée à partir du modèle d’application NocoBase, elle repose sur le socle applicatif et y ajoute son propre modèle de données, ses services, ses API et ses pages. L’intégralité de son code source est disponible dans le [dépôt GitHub](https://github.com/nocobase/NocoITAM), et vous pouvez le modifier directement pour ajouter des champs, des pages, des rapports ou des capacités d’agents adaptés à votre activité. Pour récupérer le code et le démarrer en local, consultez [Démarrer](get-started.md#run-from-the-source-code).

**Capacités du socle utilisées par NocoITAM**

Les capacités transversales telles que les permissions, les agents, les notifications et les tâches planifiées proviennent de NocoBase 3 ; NocoITAM ne les réimplémente pas. Avant de modifier l’une de ces parties, consultez la documentation du plugin correspondant.

| Fourni par NocoBase 3 | Utilisation dans NocoITAM |
| --- | --- |
| Serveur applicatif, couche base de données et ligne de commande | Le serveur, les migrations et données d’initialisation (seeds), la configuration, le build et le déploiement |
| Modèle d’application et bibliothèque de composants UI | La mise en page, les routes, le thème, la page de connexion et les composants utilisés par toutes les pages |
| Authentification, utilisateurs et clés API | Connexion, comptes de l’équipe IT et clés API personnelles |
| Autorisation (jeux de permissions, règles d’accès aux fiches) | Les deux rôles métier, les permissions sur les fiches et les champs, les accès aux pages et la page de gestion des rôles |
| Plugin Agents | Asset Steward, les conversations, les skills, les services de modèles, la consommation et les commandes exposées aux agents par NocoITAM |
| Plugin Approvals | Les validations des bons de commande et des mises au rebut, ainsi que la page de gestion des validations |
| Plugins de notification | La boîte de réception (**Inbox**), les autres canaux de notification et les paramètres de notification |
| Plugin Table settings | Les colonnes, le tri et les filtres par défaut propres à chaque utilisateur sur les listes principales |
| Bibliothèque Lifecycle | Les statuts et transitions des équipements, bons de commande, réparations, audits et mises au rebut |
| Tâches planifiées | La synchronisation MDM nocturne, la mise à jour du statut d’emploi, la maintenance quotidienne et l’amortissement mensuel |
| Plugins File et i18n | Les pièces jointes, les photos de modèles, les documents lus par l’IA et les 12 langues d’interface |
| Database Explorer | L’exploration en lecture seule des tables de l’application |

**Développer avec un agent de code**

Nous vous recommandons de confier les modifications de code à un agent de code tel que Claude Code ou Codex. Le fichier `AGENTS.md` à la racine du dépôt constitue le guide de développement rédigé à leur intention : emplacement du code, rédaction des migrations, règles applicables aux API et aux permissions, et vérifications à effectuer après chaque modification. Les fichiers `.agents/rules/itam-*.md` consignent les conventions propres à NocoITAM ainsi que les décisions déjà arrêtées, par thème (équipements, achats, synchronisation MDM, Asset Steward, permissions, etc.) ; un index dans `AGENTS.md` indique quel fichier consulter selon la partie modifiée. La commande `pnpm install` synchronise également les skills de développement NocoBase 3 dans `.agents/skills/`.

Lorsque vous confiez une tâche à un agent, formulez simplement votre objectif métier, par exemple : « Ajoute un champ couleur d’étiquette d’actif aux équipements, et affiche-le dans la liste ainsi que sur la page de détail. » L’agent s’appuie sur ces guides pour identifier les éléments à modifier.

**Structure du code**

Le code propre à NocoITAM se situe principalement aux emplacements suivants :

```text
client/
  routes.ts                    Routes et menus de l’ensemble des pages
  pages/itam/                  Pages : Workbench, To decide, listes et pages de détail de chaque type de fiche, rapports, Agents, consignes métier, paramètres
  components/itam/             Composants NocoITAM : en-tête de page, tableau de données, page de détail, formulaires, cartes IA, etc.
  components/ui/               Primitives shadcn/ui, ajoutées uniquement via la CLI
  lib/itam/                    Appels API, métadonnées de champs, formatage, etc.
  layouts/agent-chat.tsx       Panneau de conversation d’Asset Steward et bouton dans l’en-tête
  locales/                     Textes d’interface, un fichier pour chacune des 12 langues
server/
  providers/itam/              Cœur métier : services pour les paramètres, la numérotation, l’historique, les données de référence, les équipements, les achats, la synchronisation MDM, l’IA en arrière-plan, etc.
  providers/itam/collections.ts  Les tables telles que les voit l’autorisation : actions, champs et champs de coût
  providers/itam-agents/       Intégration de NocoITAM avec le plugin Agents : outils, règles et skills d’Asset Steward, agents en arrière-plan
  routes/itam/                 API /api/itam/* ; http.ts contient l’authentification partagée et la gestion des erreurs
  routes/itam/agent-commands.ts  Les commandes itam appelées par les agents (/api/assistant/*)
  lifecycles/                  Définitions des transitions de statut des équipements, bons de commande, réparations, audits et mises au rebut
approvals/                     Flux de validation des bons de commande et des mises au rebut
ai/skills/                     Fichiers SKILL.md des sept skills de méthode intégrés
database/main/migrations/      Migrations de base de données
database/main/seeds/           Données initiales : paramètres, catégories, modèles, produits logiciels, emplacements, départements, dotations standard et les deux rôles
tests/                         Tests de logique, tests de composants et tests navigateur
```

Ces répertoires suivent la structure standard d’une application NocoBase 3 ; consultez [Structure du projet](../../core/developing-apps/project-structure.md). Pour la démarche générale de création de pages, d’API, de permissions et de tests, consultez [Vue d’ensemble du développement d’applications](../../core/developing-apps/overview.md).

**Commandes courantes**

| Commande | Action |
| --- | --- |
| `pnpm dev` | Démarre le serveur et le client avec rechargement à chaud ; les migrations en attente s’exécutent au démarrage |
| `pnpm build` | Compile le projet dans `dist/` |
| `pnpm start` | Exécute la version compilée |
| `pnpm test` | Exécute les tests situés dans `tests/` |
| `pnpm typecheck` | Vérifie les types côté client et serveur |
| `pnpm lint` | Analyse le code avec le linter |
| `pnpm nocobase db apply` | Exécute les migrations et seeds en attente sans redémarrer |
| `pnpm --silent data:reset --demo` | Pour le développement local : vide les données NocoITAM, relance les seeds et génère les données de démonstration (sans créer les comptes de démonstration) |
| `pnpm nocobase --help` | Liste toutes les autres commandes |

Au quotidien, vérifiez uniquement les fichiers concernés, par exemple `pnpm exec vitest run tests/logic/devices.test.ts`. La commande `pnpm check` exécute l’ensemble des vérifications ainsi que le build, ce qui convient particulièrement avant une mise en production.

**Exécuter les tests sur PostgreSQL ou MySQL**

Les tests s’exécutent par défaut sur SQLite. Pour lancer les tests de base de données sur un serveur PostgreSQL ou MySQL, définissez `NOCOBASE_TEST_DB_DIALECT` :

| Valeur | Paramètres de connexion lus depuis | Chaque test s’exécute dans |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Son propre schéma |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Sa propre base de données |

Par exemple : `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/approver-range.test.ts`.

**Documentation API et clés API**

Chaque API de NocoITAM est déclarée dans la documentation API :

- Document OpenAPI : `<app URL>/api/swagger`
- Page Swagger interactive : `<app URL>/api/swagger/docs`, généralement `http://127.0.0.1:13000/main/api/swagger/docs` en développement local

Les requêtes peuvent utiliser une session authentifiée ou un en-tête `x-api-key`. Chacun gère ses propres clés dans **System settings › API keys**, et une clé appelle l’API avec l’identité et les permissions de la personne qui l’a créée.

Les API de NocoITAM se trouvent sous `/api/itam/`, par exemple `/api/itam/devices`. En cas de succès, elles renvoient `{ data }` ; en cas d’échec, elles retournent la structure d’erreur standard.
