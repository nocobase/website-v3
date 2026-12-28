---
title: Vue d'ensemble développeur
metaDescription: "Point d'entrée du guide développeur NocoBase 3 : explorez le développement full-stack du code source à travers Développer des applications, Développer des plugins, Développer des approbations, Développer des portails et Framework et référence, et maîtrisez la propriété du code, les limites de personnalisation et la pile technique."
---

Une application NocoBase 3 est un projet TypeScript, React et Node.js standard et autonome. Votre application possède son code métier (migrations de base de données, endpoints API, services, pages et tests), tandis que les capacités transverses telles que l'authentification, l'autorisation, le stockage de fichiers, les notifications et les tâches planifiées sont fournies par les paquets du framework et des plugins composables qui évoluent au fil des versions.

Ce guide s'adresse aux ingénieurs qui souhaitent lire et écrire du code source, relire ou reprendre la production d'un agent de code, personnaliser de manière sélective des plugins officiels ou créer des plugins autonomes et des portails métier. Si vous souhaitez uniquement installer et lancer une application, construire avec un agent de code en langage naturel, configurer les fonctionnalités intégrées ou gérer l'exploitation en production, commencez par le [Manuel](../manual/index.md).

## Sections du guide

Ce guide reflète la barre latérale de gauche et s'organise en cinq sections :

<div class="learn">

- [**Développer des applications**](app/start/project-structure.md)
  Développement full-stack de bout en bout pour une application métier unique : structure du projet, migrations de base de données et accès aux données, serveur, client, CLI, configuration, tests, build et déploiement.
- [**Développer des plugins**](plugins/start/when-to-write.md)
  Empaquetez les capacités partagées entre plusieurs applications dans des paquets de plugins autonomes : extensions par runtime, personnalisation du code source, Plugin Skills, tests, build et publication.
- [**Développer des approbations**](approvals/index.md)
  Concevez, étendez, testez et livrez des flux d'approbation dans le dépôt de l'application avec des fichiers déclaratifs, des hooks métier, des actions personnalisées, des pages de formulaire sur mesure et la CLI.
- [**Développer des portails (Enterprise)**](portal/start/when-to-write.md)
  Construisez des portails métier au sein d'une même application Enterprise avec des mises en page indépendantes, des espaces de noms de routes, une isolation des permissions et des cycles de vie d'installation dédiés.
- [**Framework et référence**](framework/startup-lifecycle.md)
  Comprenez le cycle de vie de démarrage, l'injection de dépendances, l'assemblage des plugins, le chargement de la configuration et le fonctionnement interne d'App Host, et consultez la référence des paquets principaux, des tokens, des API HTTP, des options de configuration et des commandes CLI.

</div>

## Propriété du code et limites de personnalisation

Avant d'écrire du code, gardez bien à l'esprit les frontières de propriété de ces trois couches. Privilégiez l'écriture dans les répertoires de l'application, ne reprenez des pages ou des endpoints de plugins que lorsque c'est nécessaire, et ne modifiez jamais directement `node_modules/` (voir [Structure du projet](app/start/project-structure.md) pour l'arborescence complète) :

| Couche | Emplacement typique | Propriété et mode de personnalisation |
| --- | --- | --- |
| **Code appartenant à l'application** | `database/`, `server/`, `client/`, `cli/`, `tests/` | Appartient à l'équipe applicative ; modifiez-le et versionnez-le directement. `client/components/ui/` appartient également à l'application ; créez `packages/` à la demande lorsque vous extrayez des plugins locaux |
| **Code source de plugin éjecté sélectivement** | `client/overrides/`, `server/overrides/` | Utilisez `pnpm nocobase plugin eject` pour copier uniquement la page ou l'endpoint précis à personnaliser et surcharger l'implémentation par défaut, tandis que le reste du plugin continue de se mettre à niveau normalement |
| **Framework et plugins officiels** | `node_modules/@nocobase/*` | Maintenus via les versions des paquets ; ne les modifiez jamais directement et intégrez-vous via les exports publics, les `ServiceToken`, la configuration et les points d'extension |

## Pile technique et prérequis

Le développement local sur le code source requiert **Node.js 24+** et **pnpm 11** (sous Windows, exécutez-le dans WSL). La pile technique principale est résumée ci-dessous (voir [Paquets et plugins principaux](reference/packages-and-plugins.md) pour l'inventaire complet des paquets) :

| Couche | Technologies et paquets principaux |
| --- | --- |
| **Base de données** | `@nocobase/db`, prenant en charge SQLite, PostgreSQL, MySQL / MariaDB, SQL Server, Oracle ainsi que des bases de données d'entreprise telles que Dameng, Kingbase et OceanBase, avec migrations, données initiales (seeds), Repository et Query intégrés |
| **Serveur** | Node.js 24+, Hono, `@nocobase/app-server`, conteneur d'injection de dépendances et `ServiceToken`, validation Zod et OpenAPI |
| **Client** | React 19, React Router 7, TanStack Query, Base UI / shadcn, Tailwind CSS et `@nocobase/app-client` |
| **CLI** | `@nocobase/app-cli` (exploitation et commandes applicatives personnalisées), CLI dédiée à l'application et MCP |
| **Outillage** | pnpm 11, TypeScript, Vite, Vitest, Playwright, Oxlint et Prettier |

## Liens rapides

- **Vous venez de créer un projet et souhaitez une vue full-stack** : lisez [Structure du projet](app/start/project-structure.md) puis [Anatomie de votre première fonctionnalité](app/start/first-feature.md).
- **Personnaliser uniquement quelques pages ou endpoints d'un plugin officiel** : utilisez `pnpm nocobase plugin eject` pour surcharger des pages client ou des endpoints serveur ; voir [Pages et menus](app/client/pages-and-menus.md) et [Routes](app/server/routes.md).
- **Empaqueter un plugin inter-applications ou un portail Enterprise** : commencez par [Écrire votre premier plugin](plugins/start/first-plugin.md) ou [Écrire votre premier portail](portal/start/first-portal.md).
- **Consulter les contrats et commandes** : accédez directement à [Service tokens](reference/service-tokens.md), [Spécification de l'API HTTP](reference/http-api.md), [Référence de configuration](reference/configuration.md) et [Référence CLI](reference/cli.md).
