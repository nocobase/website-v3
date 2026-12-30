---
title: Conventions de projet
metaDescription: "Consultez l'arborescence des applications, plugins et portails NocoBase 3, les surcharges client/serveur, les configurations de menus, les dossiers ai/ et shared/, les règles et Skills .agents, les imports de sous-chemins #components/*, les extensions ESM .js et les règles dependencies vs devDependencies."
---

Lisez [Structure du projet](../app/start/project-structure.md) pour une introduction guidée. Cette référence associe chaque chemin d'une application NocoBase 3 par défaut, d'un plugin local et d'un portail métier Enterprise à sa responsabilité, ses conventions d'importation, ses règles de dépendances et sa propriété de maintenance.

## Arborescence d'une application

```tree
my-app/
├── .agents/
│   ├── rules/                    # Règles d'Agent appartenant au projet (shell, components, workspace, build)
│   └── skills/                   # Skills synchronisés des dépendances (générés ; mis en miroir vers .claude/skills/)
├── ai/
│   └── skills/                   # Skills propres à l'application embarqués dans sa CLI (nocobase.cli)
├── cli/
│   ├── commands/                 # Commandes applicatives sous la rubrique `app` (optionnel)
│   └── plugins.ts                # Enregistrement des plugins CLI
├── client/
│   ├── config/                   # Configuration client et dispositions de menus (app-menu.ts, settings-menu.ts, shell.ts, ...)
│   ├── pages/                    # Pages métier (utilisez un dossier avec index.tsx pour les routes enfants/fichiers locaux)
│   ├── layouts/                  # Shell applicatif et mises en page
│   ├── routing/                  # Échafaudage de routage du modèle
│   ├── components/               # Composants partagés de l'application (`ui/` contient les primitives shadcn/ui)
│   ├── hooks/                    # Hooks partagés entre fonctionnalités
│   ├── lib/                      # Utilitaires client (marque, édition, helpers)
│   ├── extensions/               # Utilitaires d'extension client
│   ├── locales/                  # Textes visibles par l'utilisateur (`system/` contient les textes du modèle)
│   ├── theme/                    # Préréglages de thèmes et styles
│   ├── overrides/                # Pages de plugins reprises via `plugin eject` (`index.ts` est généré)
│   ├── routes.ts                 # Déclarations de routes de pages, d'autorisation et de navigation
│   ├── react-providers.ts        # Providers React en couches (`root`, `application`, `extension`)
│   ├── service-provider.ts       # ServiceProvider de démarrage client
│   ├── plugins.ts                # Enregistrement des plugins client
│   ├── runtime.ts                # Assemblage du runtime client
│   └── app.ts                    # Point d'entrée client de l'application
├── database/
│   └── main/
│       ├── migrations/           # Migrations exécutables de schéma et de métadonnées
│       ├── seeds/                # Données initiales et jeux de données d'exemple
│       ├── metadata/             # Métadonnées rédigées manuellement pour connexions externes (optionnel)
│       └── collections/          # Cache résolu des Collections (généré, ignoré par Git)
├── server/
│   ├── routes/                   # Routes d'API HTTP et agrégateur `index.ts`
│   ├── services/                 # Services métier de domaine (optionnel)
│   ├── providers/                # ServiceProviders serveur, hooks de cycle de vie et tâches/consommateurs
│   ├── config/                   # Valeurs par défaut des sections, correspondances env, validation et `index.ts`
│   ├── overrides/                # Routes API de plugins ou du framework reprises via `plugin eject` (`index.ts` est généré)
│   ├── plugins.ts                # Enregistrement des plugins serveur
│   ├── config.ts                 # Chargeur du fichier de configuration
│   ├── runtime.ts                # Assemblage du runtime serveur et `AppPaths`
│   ├── app.ts                    # Assemblage `createAppFromRuntime()`
│   ├── standalone.ts             # Point d'entrée HTTP Node autonome
│   └── embedded.ts               # Point d'entrée de montage hôte embarqué
├── shared/                       # Code isomorphe partagé entre client et serveur (ex. `access.ts`, optionnel)
├── packages/                     # Plugins locaux, portails métier et packages internes de workspace (optionnel)
├── scripts/                      # Utilitaires de build, vérification de packages (`check-packages.mjs`) et lint UI
├── public/                       # Actifs statiques servis directement
├── tests/                        # Tests unitaires, d'intégration et Playwright (jamais à côté des sources)
├── storage/                      # Bases de données d'exécution, téléversements et exports (généré, persistant)
├── dist/                         # Sortie de build de production (générée)
├── node_modules/                 # Dépendances installées (générées)
├── AGENTS.md                     # Index de directives projet toujours actif (concis, <= 32 Ko)
├── CLAUDE.md                     # Point d'entrée de directives Claude Code
├── config.example.yml            # Exemple de configuration versionnable
├── config.yml                    # Configuration locale/de déploiement (ignorée par Git)
├── components.json               # Configuration shadcn/ui
├── package.json                  # Scripts, dépendances, table `imports` et `nocobase.cli`
├── pnpm-lock.yaml                # Fichier de verrouillage partagé du workspace
└── pnpm-workspace.yaml           # Motifs de packages du workspace (`packages/*`)
```

Ne créez les répertoires optionnels (`shared/`, `server/services/`, `cli/commands/`, `packages/`, `database/<connection>/metadata/` externe) qu'en cas de besoin. Ne placez jamais de fichiers de test à côté des fichiers source ; conservez tous les tests dans `tests/`.

## Carte d'implémentation et d'enregistrement

| Sujet | Emplacement d'implémentation | Point d'intégration |
| --- | --- | --- |
| Pages métier | `client/pages/` | `client/routes.ts` |
| Barre latérale et menus de paramètres | `client/config/app-menu.ts`, `client/config/settings-menu.ts`, `client/config/header-menu.ts` | Importé par le shell client (`client/config/shell.ts` pour les options du shell) |
| Composants et hooks partagés | `client/components/`, `client/hooks/` | Importés via `#components/*` et `#hooks/*` |
| Primitives shadcn/ui | `client/components/ui/` | Ajoutées via la CLI shadcn ; ne jamais écrire ni modifier manuellement les primitives |
| Pages de plugins éjectées | `client/overrides/` | `client/overrides/index.ts` (généré par `pnpm nocobase plugin eject`) |
| API de plugins/du framework éjectées | `server/overrides/` | `server/overrides/index.ts` (généré par `pnpm nocobase plugin eject`) |
| Routes d'API HTTP | `server/routes/` | `server/routes/index.ts` |
| Constantes / identifiants d'accès partagés | `shared/` (par exemple `shared/access.ts`) | Importés à la fois par `client/` et `server/` |
| Services métier et tâches | `server/providers/`, `server/services/` (optionnel), `client/service-provider.ts` | Enregistrés dans le `runtime.ts` / `app.ts` de chaque runtime |
| Sections de configuration serveur | `server/config/<section>.ts` | `server/config/index.ts` (`defaultAppConfigs`) |
| Commandes CLI applicatives | `cli/commands/` | Découvertes automatiquement sous `pnpm nocobase app ...` |
| Agent Skills CLI embarqués | `ai/skills/<bin>-cli/SKILL.md` | Référencés par `package.json -> nocobase.cli.skills` |
| Plugins | Packages installés ou `packages/app-plugin-<name>/` | Enregistrés dans `client/plugins.ts`, `server/plugins.ts` et `cli/plugins.ts` |
| Portails métier (Enterprise) | `packages/app-portal-<name>/` (créé via `@nocobase/create-portal`) | Référencés via `workspace:*` et enregistrés dans `client/plugins.ts` et `server/plugins.ts` après `@nocobase/app-plugin-multi-portal` (plus `cli/plugins.ts` si nécessaire) |

## Composition du runtime, menus et surcharges de plugins

- **Composition côté client :** `client/runtime.ts` assemble le runtime navigateur. `client/react-providers.ts` déclare les providers React sur trois couches de l'extérieur vers l'intérieur : `root`, `application` et `extension` (les applications utilisent les deux premières ; les plugins utilisent `extension` ; `before`/`after` n'ordonnent qu'au sein de la même couche).
- **Configuration des menus (`client/config/`) :**
  - `client/config/app-menu.ts` exporte `appMenu` (disposition personnalisée de la barre latérale principale à l'aide de `item`, `group`, `divider`, `hide`, `remaining` — peut combiner des pages métier, des pages de plugins optionnels et des pages de Paramètres système promues) et `sidebarMenus` (barres latérales indépendantes par route ou `false` pour garder un module dans la barre latérale principale). Laissez `undefined` pour utiliser la navigation par défaut pilotée par les routes.
  - `client/config/settings-menu.ts` exporte `systemSettingsMenu` et `personalSettingsMenu` pour personnaliser la navigation des Paramètres système et des Paramètres personnels.
- **Composition côté serveur :** `server/runtime.ts` relie configuration, plugins, providers et routes ; `server/app.ts` appelle `createAppFromRuntime(runtime)` et `startApplicationInScope` gère le démarrage et l'arrêt. `server/standalone.ts` lance l'écouteur Node tandis que `server/embedded.ts` permet à un hôte de monter le même runtime. `runtime.paths`, `paths` du contexte de configuration et `app.paths` partagent une unique instance `AppPaths` résolue (`paths.storage(...)`, `paths.database(...)`). Les consommateurs de files d'attente et les tâches en arrière-plan s'enregistrent explicitement dans un `ServiceProvider`, et ne sont pas découverts depuis un dossier.
- **Surcharges de plugins (`client/overrides/` et `server/overrides/`) :** créées et vérifiées avec `pnpm nocobase plugin eject`. Chaque copie éjectée comporte un en-tête suivant la version et le hash du plugin amont ; `index.ts` dans les deux dossiers est généré. Consultez [Personnalisation du code source](../plugins/delivery/source-customization.md).
- **Code métier vs échafaudage du modèle :** `client/routing/`, `client/layouts/`, `client/theme/`, les fichiers d'entrée serveur, scripts de build et tsconfigs appartiennent à l'application et peuvent être modifiés lorsque les options intégrées ne couvrent pas un besoin. Commentez la raison d'une modification de l'échafaudage et consignez-la dans `.agents/rules/` afin que les futures mises à niveau du modèle puissent la réconcilier proprement.

## Importations, extensions ESM `.js` et `dependencies` vs `devDependencies`

### Importations de sous-chemins (`#components/*`)

Le fichier `package.json` du modèle par défaut définit des importations de sous-chemins Node afin que le code client évite les chemins relatifs fragiles :

```json
{
  "imports": {
    "#components/*": "./client/components/*.js",
    "#components/data-table": "./client/components/data-table/index.js",
    "#hooks/*": "./client/hooks/*.js",
    "#lib/*": "./client/lib/*.js",
    "#extensions/*": "./client/extensions/*.js",
    "#pages/*": "./client/pages/*.js"
  }
}
```

Utilisez `#components/...`, `#hooks/...`, `#lib/...`, `#extensions/...` et `#pages/...` dans tout le code client. Conservez les utilitaires locaux à une page dans le dossier propre de celle-ci (`client/pages/<feature>/`) et réservez `client/components/` aux composants partagés à l'échelle de l'application.

### Extensions ESM `.js`

Les applications déclarent `"type": "module"`. Utilisez des extensions `.js` explicites dans les imports TypeScript relatifs des modules ESM serveur, base de données, CLI et partagés (par exemple `import { orders } from './orders.js'`) afin que la résolution Node ESM corresponde à la sortie compilée sous `dist/` (`tsconfig.server.json` active également `tsc-alias` avec `resolveFullPaths: true`). Importez toujours les packages externes depuis leurs `exports` publics déclarés dans `package.json`, jamais depuis des chemins internes `src/` ou `dist/`.

### `dependencies` vs `devDependencies`

L'emplacement dans `package.json` dépend de la moitié de l'application qui importe le package, car Vite empaquette `client/` dans `dist/client` tandis que `dist/server` résout les imports nus à l'exécution depuis `dist/package.json` (généré uniquement à partir de `dependencies`) :

| Où le package est importé | Placer dans |
| --- | --- |
| Imports de valeurs à l'exécution (y compris `import()` dynamique) dans `server/`, `database/` ou `cli/` | `dependencies` |
| Plugins d'exécution enregistrés actifs (`preinstall-and-enable` ou activés via `plugin register`) | `dependencies` |
| `@nocobase/db` ainsi que les pilotes de base de données | `dependencies` |
| Imports d'exécution `client/`, outils de build, linters, frameworks de test | `devDependencies` |
| `import type` uniquement (partout dans le dépôt) | `devDependencies` |
| Plugins optionnels préinstallés non enregistrés (`preinstall-only`) | `devDependencies` |

- `pnpm build` vérifie statiquement que chaque import de valeur dans `server/`, `database/` et `cli/` est couvert par `dist/package.json` (les spécificateurs calculés dynamiquement comme ``import(`${name}/index.js`)`` ne peuvent pas être contrôlés statiquement et doivent être ajoutés manuellement à `dependencies`).
- Lorsque la CLI shadcn ajoute des packages exclusifs au client (comme `react-day-picker`), déplacez-les de `dependencies` vers `devDependencies` afin qu'ils ne soient pas installés dans les `node_modules` serveur de production. Laissez `@nocobase/i18n` dans `dependencies` avec sa plage `^` car le serveur l'utilise également.

## Ressources de base de données

Les ressources de base de données sont regroupées par connexion sous `database/<connection>/` :

- `migrations/` : modifications exécutables de schéma et de métadonnées en ajout seul. Ne modifiez jamais des migrations déjà appliquées ; ajoutez plutôt de nouvelles migrations.
- `seeds/` : données initiales obligatoires et données d'exemple sur demande (`sample: true`).
- `metadata/` : JSON de métadonnées versionnés optionnels (`<name>.json`) ajoutant titres, descriptions et relations pour les bases de données externes.
- `collections/` : cache d'inspection généré (`collection.json`, `metadata.json`, `schema.json`, `_manifest.json`). Ignoré par Git, jamais modifié à la main, actualisé automatiquement par `db apply` / `pnpm dev` ou régénéré via `pnpm nocobase collections generate`.

Les plugins utilisant la connexion par défaut placent leurs ressources dans `database/migrations/` et `database/seeds/`. Lorsqu'ils déclarent des connexions nommées via `database.connections` (comme `main: {}` dans les portails métier Enterprise ou les plugins multi-connexions), les ressources se trouvent dans `database/<connection>/migrations/` et `database/<connection>/seeds/`. Consultez [Extensions de base de données](../plugins/extensions/database.md).

## Plugins locaux, portails et packages internes de workspace

Une application reste à la racine du workspace et déclare `packages: ['packages/*']` dans `pnpm-workspace.yaml` avec un unique `pnpm-lock.yaml` partagé :

```tree
packages/
├── app-plugin-orders/            # Plugin d'exécution local
│   ├── client/
│   ├── server/
│   ├── cli/
│   ├── database/
│   ├── skills/
│   ├── tests/
│   ├── AGENTS.md
│   └── package.json
├── app-portal-inventory/         # Portail métier Enterprise (créé via `@nocobase/create-portal`, optionnel)
│   ├── client/
│   ├── server/
│   ├── database/
│   │   └── main/
│   ├── AGENTS.md
│   └── package.json
├── orders-ui/                    # Package UI Registry indépendant (optionnel)
│   ├── registry/
│   ├── registry.json
│   └── package.json
└── shared-domain/                # Package partagé interne ordinaire (optionnel)
    ├── src/
    └── package.json
```

- Les packages internes ordinaires peuvent rester `"private": true` et être référencés via `"workspace:*"` (dans `dependencies` s'ils sont importés par le serveur/la CLI, ou `devDependencies` s'ils sont exclusivement client). N'importez jamais un package frère par un chemin relatif du système de fichiers.
- Définissez `exports` pointant vers `./src/...` pour le développement (avec `./dist/*.d.ts` pour les types) et `publishConfig.exports` pointant vers `./dist/*.js` afin que `pnpm build` intègre les packages d'exécution compilés dans `dist/vendor`.
- Chaque package interne sous `packages/**` doit définir son propre script `check` non vide (`pnpm check:packages` les vérifie et les exécute avant les contrôles de l'application ; Oxlint et Prettier à la racine excluent `packages/`). Consultez [Structure d'un plugin](../plugins/start/plugin-structure.md) et [Structure d'un portail](../portal/start/portal-structure.md).

## Propriété des directives pour Agents

| Chemin | Public cible et propriété |
| --- | --- |
| `AGENTS.md` | Index concis toujours actif (<= 32 Ko) pointant vers `.agents/rules/` ; maintenu par l'application |
| `.agents/rules/` | Règles propres au projet (`workspace.md`, `components.md`, `shell.md`, `build-and-deploy.md`, `notification-templates.md`) ; maintenues par l'application |
| `.agents/skills/` (et `.claude/skills/`) | Copies synchronisées en lecture seule provenant des packages et plugins NocoBase installés ; actualisées via `pnpm nocobase skills sync`, jamais modifiées à la main |
| `ai/skills/` | Skills appartenant à l'application livrés avec sa propre CLI dédiée (`nocobase.cli`) |
| `AGENTS.md` et `skills/<name>/SKILL.md` d'un plugin/portail | Directives de maintenance du plugin ou portail et Skills destinés aux consommateurs ; maintenus dans le package |

## Fichiers générés et contrôle de version

- **Ne pas versionner :** `dist/`, `node_modules/`, `storage/` (données persistantes d'exécution — généré ne signifie pas jetable), `database/<connection>/collections/`, `.agents/skills/`, `.claude/skills/`, `config.yml`.
- **Versionner :** `config.example.yml` (sans vrais secrets), `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.agents/rules/`, `AGENTS.md`, `ai/skills/`, `client/overrides/`, `server/overrides/` et `database/<connection>/metadata/` (pour les bases externes).

## Documentation associée

- Rôles des répertoires, alias de chemins et commandes quotidiennes : [Structure du projet](../app/start/project-structure.md)
- Sections de configuration intégrées, variables d’environnement et codes d’erreur : [Référence de configuration](configuration.md)
- Référence complète des commandes `pnpm nocobase` et de la sortie JSON : [Référence CLI](cli.md)
- Paquets cœur du framework et plugins applicatifs préinstallés : [Packages cœur et plugins](packages-and-plugins.md)
