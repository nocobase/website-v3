---
title: Structure du projet
metaDescription: "Comprenez l'arborescence d'une application NocoBase 3, l'emplacement du code métier, les points d'entrée d'assemblage principaux, les limites Git et de dépendances, ainsi que les commandes de développement quotidiennes."
---

Après avoir créé et démarré `my-app/` avec [Créer et démarrer une application](../../../manual/start/create-and-start.md), cette page ouvre le dépôt généré pour présenter son arborescence, l'emplacement du code métier, les points de composition principaux, les limites Git et de dépendances, ainsi que les commandes quotidiennes.

L'application NocoBase 3 générée est un projet TypeScript ESM standard (`"type": "module"`, nécessitant Node.js `>= 24.0.0`) qui regroupe le frontend, le serveur, la base de données et la CLI dans un seul dépôt. Vous possédez l'intégralité du code source et y écrivez directement vos tables métier, vos API, vos pages et vos commandes.

## Vue d'ensemble de l'arborescence

```text
my-app/
├── client/                     # Application frontend React
│   ├── pages/                  # Composants de pages métier
│   ├── routes.ts               # Enregistrements des routes de pages frontend
│   ├── components/             # Composants métier (dont data-table) et primitives shadcn sous ui/
│   ├── config/                 # Configuration runtime frontend et définitions de menus
│   ├── layouts/ / routing/     # Mises en page du shell applicatif, rendu des routes et contrôle d'accès
│   ├── extensions/ / theme/    # Blocs d'extension métier et styles de thème
│   ├── overrides/              # Surcharges de pages de plugins éjectées (index.ts est généré par la CLI)
│   ├── locales/                # Messages de traduction frontend
│   ├── plugins.ts              # Manifeste des plugins client
│   └── runtime.ts              # Point de composition client
├── server/                     # Application serveur Node.js
│   ├── routes/                 # Routes API HTTP / Repository personnalisées
│   ├── providers/              # ServiceProvider métier et hooks de cycle de vie
│   ├── config/                 # Déclarations des sections de configuration applicative
│   ├── overrides/              # Surcharges de routes API de plugins éjectées (index.ts est généré par la CLI)
│   ├── locales/                # Messages de traduction serveur
│   ├── plugins.ts              # Manifeste des plugins serveur
│   ├── runtime.ts              # Point de composition serveur
│   └── standalone.ts / embedded.ts  # Points d'entrée processus autonome et hébergé dans un hôte
├── database/
│   └── main/
│       ├── migrations/         # Migrations de base de données (évolutions de schéma et reprises de données)
│       ├── seeds/              # Données initiales (seeds) et données d'exemple
│       ├── metadata/           # Métadonnées manuelles optionnelles pour les tables externes en lecture seule
│       └── collections/        # Cache logique des collections actualisé automatiquement en développement (ignoré par Git)
├── cli/
│   ├── plugins.ts              # Manifeste des plugins CLI
│   └── commands/               # Commandes applicatives personnalisées (créées à la demande, découvertes automatiquement)
├── tests/                      # Tests unitaires/intégration Vitest et tests E2E Playwright
├── public/                     # Ressources statiques (favicon, logo personnalisé, etc.)
├── config.example.yml          # Modèle de configuration commenté (versionné dans Git)
├── config.yml                  # Configuration locale d'exécution (générée par config init, ignorée par Git)
└── storage/                    # Base SQLite locale, journaux, téléversements et exports (ignoré par Git)
```

- **Lire l'application depuis ses points de composition** : pour voir rapidement quels modules l'application charge et dans quel ordre, commencez par `server/runtime.ts`, `client/runtime.ts`, ainsi que les fichiers `plugins.ts` et `routes.ts` de chaque côté.
- **Différences entre modèles commerciaux** : Professional et Enterprise utilisent exactement le même squelette de répertoires et se distinguent par la préinstallation des plugins commerciaux et des pilotes de base de données propres à chaque édition. Enterprise inclut également un répertoire `presets/` et la commande `pnpm app:enable` pour activer à la demande le multi-application, les sous-applications, le multi-portail et le multi-tenant.
- **Répertoire optionnel `packages/`** : les applications nouvellement créées ne contiennent pas de dossier `packages/` par défaut. Créez-le à la demande lorsque vous extrayez des plugins locaux à l'application et déclarez-le dans `pnpm-workspace.yaml` afin que les contrôles du workspace les couvrent.

## Où écrire le code métier

| Tâche de développement | Emplacement | Documentation associée |
| --- | --- | --- |
| Créer ou modifier des tables, ajouter des index et reprendre des données historiques | `database/main/migrations/` | [Collections et champs](../database/collections.md), [Tables et migrations](../database/migrations.md) |
| Initialiser des référentiels par défaut, des rôles intégrés ou des données de démonstration | `database/main/seeds/` et `sampleDataToken` | [Données initiales et données d'exemple](../database/seeds.md) |
| Écrire des services métier backend et des hooks de cycle de vie de démarrage | `server/providers/` | [Services et conteneur](../server/services-and-container.md) |
| Écrire des endpoints personnalisés ou exposer des API de données | `server/routes/` | [Routes](../server/routes.md) |
| Construire des pages frontend, des menus et des composants réutilisables | `client/pages/`, `client/routes.ts`, `client/components/` | [Pages et menus](../client/pages-and-menus.md), [Composants frontend](../client/components.md) |
| Ajouter des sections de configuration et des correspondances de variables d'environnement | `server/config/` et `config.example.yml` | [Configuration serveur](../server/configuration.md), [Configuration client](../client/configuration.md) |
| Ajouter des traductions frontend et backend | `client/locales/` et `server/locales/` | [Internationalisation client](../client/i18n.md), [Internationalisation serveur](../server/i18n.md) |
| Écrire des commandes CLI personnalisées et des tests | `cli/commands/`, `tests/` | [Écrire des commandes d'application](../cli/app-commands.md), [Tests](../testing.md) |

Lorsque vous êtes prêt à passer à la pratique, suivez [Anatomie de votre première fonctionnalité](first-feature.md) pour parcourir un flux complet du frontend au backend.

## Limites clés à respecter

- **Gardez les secrets locaux et les artefacts d'exécution hors de Git** : `config.yml` (qui contient la clé principale de chiffrement), `.env`, `storage/`, `dist/`, `database/*/collections/` et les répertoires `.agents/skills/` synchronisés figurent déjà dans `.gitignore`. Ne forcez jamais leur ajout dans Git.
- **Ne modifiez pas manuellement les fichiers générés** : `client/overrides/index.ts` et `server/overrides/index.ts` sont maintenus par `pnpm nocobase plugin eject` ; `.agents/skills/` et `.claude/skills/` sont synchronisés automatiquement après `pnpm install` (conservez les règles IA propres à l'application dans `.agents/rules/` et `AGENTS.md` et versionnez-les normalement).
- **Préservez les entrées pré-remplies du modèle** : lorsque vous ajoutez du code métier dans `server/providers/index.ts`, `server/routes/index.ts` et `database/main/migrations/`, ne supprimez pas les entrées de base fournies par le modèle.
- **Gérez les plugins via la CLI** : utilisez `pnpm nocobase plugin register`, `unregister` ou `remove` pour activer, désactiver ou désinstaller des plugins afin que l'outil mette à jour conjointement `package.json` et les fichiers `plugins.ts` côté frontend et backend.
- **Placez les dépendances selon leur cible d'exécution** : le code serveur, base de données et CLI est chargé directement par Node.js depuis le `dist/` de production ; les imports utilisés au runtime et les pilotes de base de données activés doivent donc figurer dans `dependencies`, tandis que les composants strictement client et les outils de développement ou de test vont dans `devDependencies` (voir [Build](../build.md)). Le code client peut utiliser directement les alias de chemins `#components/*`, `#components/data-table`, `#hooks/*`, `#lib/*`, `#extensions/*` et `#pages/*`.

## Commandes quotidiennes

| Commande | Rôle |
| --- | --- |
| `pnpm dev` | Démarre le serveur de développement local frontend et backend avec rechargement à chaud (lorsque `PROXY_TARGET_URL` est défini, démarre uniquement le frontend et relaie les requêtes vers le backend distant) |
| `pnpm check` | Porte qualité complète avant commit exécutant successivement la vérification des paquets, les contrôles OpenAPI, le lint, le formatage, la vérification des types, les tests et le build |
| `pnpm fix` | Corrige automatiquement les erreurs de lint et formate le code |
| `pnpm test` / `pnpm test:e2e` | Exécute les tests unitaires et d'intégration Vitest, ou les tests de bout en bout Playwright |
| `pnpm build` / `pnpm start` | Construit le dossier `dist/` de production relocalisable et démarre le service (voir [Build](../build.md) et [Déploiement](../deployment.md)) |
| `pnpm nocobase <command>` | Exécute les commandes CLI de l'application telles que les migrations de base de données, la gestion de la configuration, la gestion des plugins et la vérification des locales (exécutez `pnpm nocobase --help` pour lister toutes les commandes ; voir [Référence CLI](../../reference/cli.md)) |

## Étapes suivantes

- Parcourir une fonctionnalité complète à travers migrations, routes, permissions et pages React : [Anatomie de votre première fonctionnalité](first-feature.md)
- Commencer la modélisation des données et les services serveur : [Collections et champs](../database/collections.md), [Services et conteneur](../server/services-and-container.md)
- Consulter les conventions de répertoires, fichiers générés et règles Git : [Conventions de projet](../../reference/project-conventions.md)
