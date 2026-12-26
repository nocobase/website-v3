---
title: "Vue d'ensemble du développement"
description: "L'organisation du code source de NocoCRM, comment le développer, les commandes courantes et la documentation API, ainsi que les capacités héritées du socle NocoBase 3."
---

NocoCRM est une application NocoBase 3 complète : générée à partir du modèle d'application NocoBase, elle repose sur le socle applicatif et y ajoute son propre modèle de données, ses services, ses API et ses pages. L'intégralité de son code source est disponible dans le [dépôt GitHub](https://github.com/nocobase/NocoCRM), et vous pouvez le modifier directement pour ajouter des champs, des pages, des rapports ou des capacités d'agents adaptés à votre activité.

Cette section s'adresse aux développeurs. Pour récupérer le code et le démarrer en local, consultez [Démarrage rapide](get-started.md#run-from-the-source-code).

## Capacités du socle utilisées par NocoCRM

Les capacités transversales telles que les permissions, les agents, la messagerie, les notifications et les tâches planifiées proviennent de NocoBase 3 : NocoCRM ne les réimplémente pas. Avant de modifier l'une de ces parties, consultez la documentation du plugin correspondant.

| Fourni par NocoBase 3 | Utilisation dans NocoCRM |
| --- | --- |
| Serveur applicatif, couche base de données et ligne de commande | Le serveur, les migrations et données d'initialisation (seeds), la configuration, le build et le déploiement |
| Modèle d'application et bibliothèque de composants UI | La mise en page, les routes, le thème, la page de connexion et les composants utilisés par toutes les pages |
| Authentification, utilisateurs et clés API | Connexion, comptes utilisateurs et clés API personnelles |
| Autorisation (jeux de permissions, règles d'accès aux fiches) | Les trois rôles, ce que chaque utilisateur peut consulter et modifier sur chaque fiche, les accès aux pages et la page de gestion des rôles |
| Plugin Agents | Les agents, les conversations, les skills, les services de modèles, la consommation et les commandes exposées aux agents par le CRM |
| Plugins de notification | La boîte de réception (**Inbox**), les autres canaux de notification et le journal d'envoi |
| Plugin Approvals | La soumission et le retrait des validations d'opportunités, les tâches de validation et leurs notifications, ainsi que la page **Approvals** dans **System settings** |
| Tâches planifiées | La vérification quotidienne, la préparation des tâches et le suivi des signaux d'entreprise |
| Plugin Mail | La boîte mail de chaque membre : synchronisation, lecture, rédaction et envoi |
| Plugins File et i18n | Les pièces jointes et leurs aperçus, ainsi que les 12 langues d'interface |
| Database Explorer | L'exploration en lecture seule des tables de l'application |

## Développer avec un agent de code

Nous vous recommandons de confier les modifications de code à un agent de code comme Claude Code ou Codex. Le fichier `AGENTS.md` à la racine du dépôt constitue le guide de développement rédigé à leur intention : emplacement du code, rédaction des migrations, règles applicables aux API et aux permissions, et vérifications à effectuer après chaque modification. Les fichiers `.agents/rules/crm-*.md` consignent les conventions propres au CRM par thème (pages de fiches, validations, agents, permissions, etc.), et `pnpm install` synchronise également les skills de développement NocoBase 3 dans `.agents/skills/`.

Lorsque vous confiez une tâche à un agent, exprimez simplement votre objectif métier, par exemple : « Ajoute un champ numéro de contrat aux opportunités, et affiche-le dans la liste ainsi que sur la page de détail. » L'agent s'appuie sur ces guides pour identifier les éléments à modifier.

## Structure du code

Le code propre au CRM se trouve principalement aux emplacements suivants :

```text
client/
  routes.ts                 Routes et menus de l'ensemble des pages métier
  pages/                    Pages : espace de travail, listes et pages de détail de chaque type de fiche, To decide, rapports, Agents, WhatsApp, paramètres
  components/crm/           Composants CRM : formulaires de fiches, chronologie, cartes IA, import et export, graphiques de rapports, etc.
  components/ui/            Primitives shadcn/ui, ajoutées uniquement via la CLI
  locales/crm/              Textes d'interface du CRM : index.ts contient l'anglais et le chinois, et chacune des 10 autres langues dispose de son propre fichier
server/
  providers/crm/            Cœur métier du CRM : CrmService, définitions de champs, permissions, conversion, fusion, IA en arrière-plan, rapports, notifications
  providers/crm-agents/     Intégration du CRM avec le plugin Agents : Sales Expert, agents en arrière-plan, skills, règles de conversation
  routes/                   API HTTP
  config/                   Configuration des plugins
  locales/crm-ai/texts/     Textes rédigés par l'IA, un fichier pour chacune des 12 langues
approvals/deal/             Flux de validation des opportunités
ai/skills/                  Fichiers SKILL.md des six skills de méthode intégrés
database/main/migrations/   Migrations de base de données
database/main/seeds/        Données initiales : les deux jeux de permissions commerciaux
tests/                      Tests de logique, tests de composants et tests navigateur
```

Les deux fichiers les plus importants sont :

- `server/providers/crm/schema.ts` : les définitions de champs des six objets métier. La validation côté serveur, la documentation API, les formulaires, les colonnes de listes, l'import-export et les descriptions de commandes destinées aux agents sont tous générés à partir de ce fichier ; consultez [Modèle de données](data-model.md).
- `server/providers/crm/service.ts` : `CrmService`. Toute lecture et écriture de fiche passe par ce service, qui applique les permissions sur les fiches, les règles de champs et les champs gérés par le système.

Ces répertoires suivent la structure standard d'une application NocoBase 3 ; consultez [Structure du projet](../../core/developing-apps/project-structure.md). Pour la démarche générale de création de pages, d'API, de permissions et de tests, consultez [Vue d'ensemble du développement d'applications](../../core/developing-apps/overview.md).

## Commandes courantes

| Commande | Action |
| --- | --- |
| `pnpm dev` | Démarre le serveur et le client avec rechargement à chaud ; les migrations en attente s'exécutent au démarrage |
| `pnpm build` | Compile le projet dans `dist/` |
| `pnpm start` | Exécute la version compilée |
| `pnpm test` | Exécute les tests situés dans `tests/` |
| `pnpm typecheck` | Vérifie les types côté client et serveur |
| `pnpm lint` | Analyse le code avec le linter |
| `pnpm nocobase db apply` | Exécute les migrations et seeds en attente sans redémarrer |
| `pnpm nocobase --help` | Liste toutes les autres commandes |

Au quotidien, limitez les vérifications aux fichiers concernés, par exemple `pnpm exec vitest run tests/logic/crm/records.test.ts`. La commande `pnpm check` exécute l'ensemble des vérifications ainsi que le build, ce qui convient particulièrement avant une mise en production.

## Exécuter les tests sur PostgreSQL ou MySQL

Les tests s'exécutent par défaut sur SQLite, et la CI du dépôt les exécute également sur PostgreSQL 16. Pour lancer les tests de base de données sur un serveur PostgreSQL ou MySQL, définissez `NOCOBASE_TEST_DB_DIALECT` :

| Valeur | Paramètres de connexion lus depuis | Chaque test s'exécute dans |
| --- | --- | --- |
| `postgres` | `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` | Son propre schéma |
| `mysql` | `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER`, `MYSQL_ADMIN_PASSWORD` | Sa propre base de données |

Par exemple : `NOCOBASE_TEST_DB_DIALECT=postgres pnpm exec vitest run tests/logic/crm/records.test.ts`.

## Documentation API et clés API

Chaque API du CRM est déclarée dans la documentation API, ce que vérifient les tests :

- Document OpenAPI : `<app URL>/api/swagger`
- Page Swagger interactive : `<app URL>/api/swagger/docs`, généralement `http://127.0.0.1:13000/main/api/swagger/docs` en développement local

Les requêtes peuvent utiliser une session authentifiée ou un en-tête `x-api-key`. Les administrateurs gèrent les clés dans **System settings › API keys**, et chaque membre peut également créer ses propres clés dans ses paramètres personnels. Une clé appelle l'API avec l'identité et les permissions de la personne qui l'a créée.

Les API du CRM se trouvent directement sous `/api`, par exemple `/api/leads` et `/api/opportunities`. En cas de succès, elles renvoient `{ data }` (et les listes renvoient également `meta`) ; en cas d'échec, elles retournent la structure d'erreur standard.
