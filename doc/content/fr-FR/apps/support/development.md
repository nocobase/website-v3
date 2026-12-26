---
title: "Vue d'ensemble du développement"
description: "Structure du code source de NocoSupport, méthode de développement, commandes courantes, documentation d'API et capacités héritées de la plateforme NocoBase 3."
---

NocoSupport est une application NocoBase 3 complète : générée à partir du modèle d'application NocoBase, elle s'appuie sur la plateforme tout en disposant de son propre modèle de données, de ses services, de son API et de ses pages. L'intégralité de son code source se trouve dans le [dépôt GitHub](https://github.com/nocobase/NocoSupport), et vous pouvez le modifier directement pour ajouter des champs, des pages, des canaux ou des capacités d'Agent adaptés à votre activité. Pour récupérer le code et le lancer en local, consultez [Premiers pas](get-started.md#run-from-the-source-code).

**Capacités de la plateforme utilisées par NocoSupport**

Les capacités générales telles que les permissions, les agents, la base de connaissances, les notifications et les tâches planifiées proviennent toutes de NocoBase 3 ; NocoSupport ne les réimplémente pas. Avant de modifier ces parties, consultez la documentation du plugin correspondant.

| Depuis NocoBase 3 | Utilisation dans NocoSupport |
| --- | --- |
| Le serveur applicatif, la couche base de données et la ligne de commande | Le serveur, les migrations et données initiales, la configuration, le build et le déploiement |
| Le modèle d'application et la bibliothèque de composants UI | La mise en page, le routage, les thèmes, la page de connexion et les composants utilisés sur chaque page |
| Authentification, utilisateurs et clés API | Connexion de votre équipe et des clients, comptes membres et comptes de service derrière l'accès API |
| Autorisation (jeux de permissions, règles d'accès aux enregistrements) | Les rôles Agent et Supervisor, les permissions sur les enregistrements et les champs, les autorisations de pages et la page de configuration des rôles |
| Le plugin Agents | Chaque capacité de l'Agent sur les tickets, l'assistant de ticket, la bibliothèque de skills, les services de modèles et le suivi de consommation |
| Le plugin knowledge | Le Help center, les espaces internes et External documents |
| Le plugin mail | L'envoi et la réception via les boîtes mail de support |
| Les plugins de notification | **Inbox** et **Ticket push** |
| La bibliothèque de cycle de vie | Les statuts et transitions des tickets et des tâches |
| Le plugin approvals | Le flux de validation, ses enregistrements et ses notifications |
| Les tâches planifiées | Relevé des e-mails, rappels de SLA, tickets en attente du client, synchronisation des documents externes, **Insights** hebdomadaires |
| Les plugins file et i18n | Les pièces jointes et les 12 langues d'interface |
| Le plugin demo mode | Génération, réinitialisation et protection en écriture des données du site de démonstration public |

**Plugins locaux dans ce dépôt**

`packages/` regroupe les plugins locaux livrés avec NocoSupport. Ils ne fournissent que des briques génériques ; la logique métier du support est écrite dans l'application :

| Plugin | Rôle |
| --- | --- |
| `app-plugin-connections` | La page **Connections** et le socle commun à toutes les connexions de plateformes |
| `app-plugin-messaging` | Le socle commun à la messagerie bidirectionnelle avec les plateformes de chat |
| `app-plugin-slack`, `-discord`, `-teams`, `-feishu`, `-whatsapp`, `-wechat` | Connexion, messagerie et notifications de chaque plateforme de chat |
| `app-plugin-issue-tracking` | Le socle commun au suivi des tickets externes |
| `app-plugin-github`, `-linear`, `-jira`, `-nocobase-studio` | Connexion, lecture et écriture pour chaque plateforme de suivi d'issues |

**Développer avec un agent de code**

Nous recommandons de confier les modifications de code à un agent de code tel que Claude Code ou Codex. Le fichier `AGENTS.md` à la racine du dépôt constitue le guide de développement conçu à leur intention : emplacement du code, rédaction des migrations, règles d'API et de permissions, et vérifications à exécuter après un changement. `.agents/rules/` consigne les conventions et décisions propres à NocoSupport par thème (traitement des tickets, exécutions de l'Agent, canaux, issues externes, cycles de vie et données de démonstration), et `AGENTS.md` propose un index indiquant quel fichier lire selon la partie modifiée. `pnpm install` synchronise également les skills de développement NocoBase 3 dans `.agents/skills/`.

Lorsque vous confiez une demande à l'agent, formulez simplement l'objectif métier avec précision, par exemple : « Ajouter un champ "Version concernée" aux tickets, l'afficher sur la page du ticket et dans la liste, et faire en sorte que le tri en tienne compte. » L'agent s'appuie sur ces guides pour identifier les éléments à modifier.

**Structure du code**

Le code propre à NocoSupport se situe principalement aux emplacements suivants :

```text
client/
  routes.ts                    Routes et menus de chaque page
  pages/support/               Pages métier : tickets, clients, tâches, validations, canaux, base de connaissances, Insights, Agent, paramètres
  pages/portal/                Portail client
  pages/help/                  Help center public
  components/                  Composants de l'application ; components/ui/ contient les primitives shadcn/ui, ajoutées uniquement via le CLI
  locales/                     Textes d'interface, un fichier pour chacune des 12 langues
server/
  support/                     Cœur métier : tickets, SLA, attribution, canaux, portail, rapports, données de démonstration, etc.
  providers/support*.ts        Services et leur cycle de vie, et intégration avec chaque plugin
  providers/support-agents/    Capacités de l'Agent : tri, détection de problèmes similaires, investigation, résumés, brouillons, réponses automatiques, traduction, Insights, assistant de ticket
  routes/support/              Endpoints métier sous /api ; integration.ts expose l'API destinée aux systèmes clients
  lifecycles/                  Définitions des transitions de statut pour les tickets et les tâches
approvals/support-request/     Flux de validation : champs, étapes, permissions et actions après décision
ai/skills/                     SKILL.md des skills intégrés
ai/evals/                      Jeu d'évaluation de chaque skill
cli/commands/                  Commandes propres à l'application : évaluations et relecture de démo
database/main/migrations/      Migrations de base de données
database/main/seeds/           Données initiales : statuts de tickets, services, rôles et permissions, etc.
packages/                      Plugins locaux
tests/                         Tests logiques, tests de composants et tests navigateur
```

Ces dossiers correspondent à la structure générale d'une application NocoBase 3 ; consultez [Structure du projet](../../core/developing-apps/project-structure.md). Pour la manière générale d'écrire des pages, des API, des permissions et des tests, consultez [Vue d'ensemble du développement d'applications](../../core/developing-apps/overview.md).

**Commandes courantes**

| Commande | Action |
| --- | --- |
| `pnpm dev` | Démarre le serveur et le client avec rechargement à chaud ; applique les migrations en attente au démarrage |
| `pnpm build` | Compile dans `dist/` ; `--tar` génère en plus une archive prête au déploiement |
| `pnpm start` | Exécute l'application compilée |
| `pnpm test` | Exécute les tests dans `tests/` |
| `pnpm typecheck` | Vérifie le typage du client et du serveur |
| `pnpm lint` | Analyse le code avec le linter |
| `pnpm nocobase db apply` | Applique les migrations en attente et les données initiales sans redémarrer |
| `pnpm nocobase db sample` | Ajoute les données de démonstration à une instance existante |
| `pnpm nocobase app eval-triage --runs 3` | Lance l'évaluation d'un skill (appelle le modèle réel) ; consultez [Evaluations](evaluations.md) |
| `pnpm nocobase --help` | Liste toutes les autres commandes |

Au quotidien, ne vérifiez que les fichiers impactés, par exemple `pnpm exec vitest run tests/server/support-github.test.ts`. `pnpm check` exécute l'ensemble des vérifications ainsi que le build, ce qui convient particulièrement avant une mise en production.

**Exécuter les tests sur PostgreSQL ou MySQL**

Les tests s'exécutent par défaut sur SQLite, et les tests serveur passent sur les trois bases de données. Pour exécuter les tests base de données sur un serveur PostgreSQL ou MySQL, définissez `NOCOBASE_TEST_DB_DIALECT` sur `postgres` ou `mysql`. Les paramètres de connexion sont lus depuis `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` et `PGDATABASE`, ou depuis `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_ADMIN_USER` et `MYSQL_ADMIN_PASSWORD`.

**Documentation d'API et clés API**

Chaque endpoint de NocoSupport est déclaré dans la documentation d'API :

- Document OpenAPI : `<adresse de l'application>/api/swagger`
- Page interactive Swagger : `<adresse de l'application>/api/swagger/docs`, généralement `http://127.0.0.1:13000/main/api/swagger/docs` en développement local

Les requêtes peuvent utiliser une session connectée ou transmettre `x-api-key` dans l'en-tête HTTP. Chaque personne gère ses propres clés dans **System settings › API keys**, et une clé appelle l'API avec l'identité et les permissions de son créateur. L'API destinée aux systèmes clients est distincte ; consultez [Accès API](api.md).

Une requête réussie renvoie `{ data }`, et une erreur renvoie une structure d'erreur uniforme.
