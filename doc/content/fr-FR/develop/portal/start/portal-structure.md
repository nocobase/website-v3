---
title: Structure d'un portail
metaDescription: "Référence sur l'emplacement d'un portail NocoBase 3 Enterprise dans un espace de travail applicatif, l'arborescence complète générée par @nocobase/create-portal, les différences avec les plugins standards, les règles de métadonnées package.json, l'ordre d'enregistrement double runtime, la classification des dépendances et les #imports locaux au portail."
---

Après avoir suivi [Créer votre premier portail](first-portal.md), utilisez cette référence pour comprendre l'organisation d'un paquet de portail dans un espace de travail applicatif, ses différences avec un plugin standard, son contrat de métadonnées `package.json`, l'ordre explicite d'enregistrement double runtime, la classification des dépendances et les `#imports` locaux au portail. Pour les règles communes de packaging et de compilation, consultez [Structure d'un plugin](../../plugins/start/plugin-structure.md).

## Emplacement d'un portail dans une application

Un portail est un paquet de workspace appartenant à l'application sous `packages/app-portal-<name>/`. L'application hôte gère la liaison workspace (`workspace:*`) ainsi que l'enregistrement explicite Client/Serveur :

```text
my-app/
├── client/plugins.ts                          # Enregistre multi-portal/client en premier, puis les entrées ./client des portails
├── server/plugins.ts                          # Enregistre multi-portal/server en premier, puis les entrées ./server des portails
├── packages/
│   └── app-portal-inventory/                  # Paquet de portail détenu par l'application (@nocobase/app-portal-inventory)
│       ├── client/                            # Mise en page du portail, routes, pages, logo et locales
│       ├── server/                            # Enregistrement Portal Center, ressources d'autorisation et routes métier
│       ├── database/main/                     # Migrations propres au portail et seed d'installation unique
│       └── package.json                       # Manifeste, métadonnées nocobase.portal, exports et #imports
├── package.json                               # Dépend des paquets de portails via workspace:*
└── pnpm-workspace.yaml                        # Inclut packages/* dans le workspace pnpm
```

Comme pour les plugins standards, l'application hôte pilote le chargement via `client/plugins.ts` et `server/plugins.ts` ; contrairement aux plugins ordinaires, chaque portail doit impérativement être enregistré **après** `@nocobase/app-plugin-multi-portal`.

## Arborescence générée et différences avec les plugins standards

La génération d'un portail `inventory` avec `@nocobase/create-portal` produit l'arborescence suivante (les traits d'union dans le nom du portail deviennent des underscores dans le nom du fichier de seed, ainsi `quality-checks` génère `portal_quality_checks_installation.ts`) :

```text
packages/app-portal-inventory/
├── package.json                                 # Identité du paquet, métadonnées de portail, exports appariés et #imports
├── package.ts                                   # Marqueur de compilation de base
├── client/
│   ├── index.ts                                 # Point d'entrée public ./client (exporte la fabrique du plugin Client)
│   ├── plugin.ts                                # defineClientPlugin({ packageName, locales, routes })
│   ├── routes.ts                                # Catalogue de pages definePortalRoutes + pageAccess(...)
│   ├── layout.tsx                               # Cadre PortalLayout (logo, sélecteur et navigation)
│   ├── assets/
│   │   └── logo.tsx                             # Composant logo d'exemple à remplacer
│   ├── pages/
│   │   └── overview.tsx                         # Page d'accueil initiale basée sur PortalPage
│   ├── locales/
│   │   └── index.ts                             # Traductions Client chargées paresseusement en 12 locales
│   └── styles.css                               # Point d'entrée de styles shadcn / Tailwind
├── server/
│   ├── index.ts                                 # Point d'entrée public ./server (exporte le plugin Serveur)
│   ├── plugin.ts                                # defineServerPlugin, baseDir et database.connections.main
│   ├── access.ts                                # PORTAL_ID et constantes de ressources/actions métier
│   ├── routes.ts                                # definePortalApiRoutes montées sous /api/portals/<key>
│   └── providers/
│       ├── index.ts                             # Liste des ServiceProvider serveur
│       └── portal-provider.ts                   # Enregistre le portail et définit les ressources sur portalSurface
├── database/
│   └── main/
│       ├── migrations/
│       │   └── .gitkeep                         # Migrations de schéma propres au portail (initialement vide)
│       └── seeds/
│           ├── .gitkeep
│           └── portal_inventory_installation.ts # Seed unique : seedPortalInstallation(..., false)
├── components.json                              # Configuration shadcn (base-nova) locale au portail
├── tsconfig.json                                # Configuration de build et vérification de types TypeScript
├── oxlint.config.ts                             # Configuration lint basée sur @nocobase/dev-config/oxlint
├── vitest.config.ts                             # Configuration de tests Vitest
├── AGENTS.md                                    # Guide source du portail (incluant le contrat de permissions)
├── CLAUDE.md                                    # Référence AGENTS.md
├── README.md                                    # Présentation du paquet et commandes de vérification
├── CHANGELOG.md                                 # Journal des modifications du paquet
├── .gitignore
└── .prettierignore
```

Le modèle `minimal` généré omet volontairement les tables métier, les services et `tests/` ; ajoutez `server/services/`, `database/main/migrations/` et `tests/` au fur et à mesure de l'implémentation de vos fonctionnalités métier.

Le tableau ci-dessous résume les différences entre un paquet de portail et un [plugin standard](../../plugins/start/plugin-structure.md) :

| Domaine | Plugin standard (`create-plugin`) | Paquet de portail (`create-portal`) |
| --- | --- | --- |
| Paquet et répertoire | `packages/app-plugin-<name>/` | `packages/app-portal-<name>/` (`@nocobase/app-portal-<name>`) |
| Modèle de capacités | Choix parmi 12 capacités via `--with` ou `--empty` | Squelette `minimal` double runtime fixe (`client` + `server` + `database`) sans `cli/` ni `tests/` initiaux (ajoutez toute extension de plugin à la demande) |
| Métadonnées `package.json` | `nocobase.title`, `description`, `appConfig`, `ejectable` | Ajoute l'objet strict obligatoire `nocobase.portal` (`icon`, `tone`, `key` optionnel) validé par `portalFromPackage` |
| Mise en page et routes Client | `defineAppRoutes` rendues dans la mise en page de l'application hôte | `definePortalRoutes` monte `/portals/<key>` avec `layout: 'none'` ; `client/layout.tsx` affiche `PortalLayout` |
| Routes API Serveur | `defineApiRoutes` sous `/api/...` | `definePortalApiRoutes` sous `/api/portals/<key>/...` derrière le dispatcher Multi-portal |
| Modèle de permissions | Droits de pages de l'application, opérations métier ou ressources de paramètres | Interrupteur principal `portalAccess(id)`, pages de portail `portal:<id>/<key>` et surface dédiée `portalSurface(id)` |
| Structure base de données et seeds | `database/{migrations,seeds}` avec exemples `.ts.example` | `database/main/{migrations,seeds}` avec seed unique actif `portal_<id>_installation.ts` |

### Correspondance des six capacités d'extension avec les portails

Un paquet de portail hérite des six capacités d'extension des plugins standards, Multi-portal ajoutant ses contrats dédiés à chaque couche :

| Extension | Hérité des plugins standards | Ajouts Multi-portal | Guide portail |
| --- | --- | --- | --- |
| **Serveur** | `defineServerPlugin`, `ServiceProvider`, `ServiceToken`, routes Hono et Zod, tâches de fond et files d'attente | `portalCenterServiceToken.register(...)`, `definePortalApiRoutes` (dispatcher `/api/portals/<key>/*` et préfixe `operationId`), `portalSurface(id)`, `start(onStop)` et dépendances inter-portails | [Extensions serveur](../extensions/server.md) |
| **Client** | `defineClientPlugin`, routes React Router paresseuses, composants de la UI Library, TanStack Query, `useCan` | `definePortalRoutes` (`/portals/<key>`, `layout: 'none'`), `PortalLayout` / `PortalPage` / `PortalSwitcher`, `usePortal()` / `usePortalApi()` / `portalQueryKey` et `PortalGate` | [Extensions client](../extensions/client.md) |
| **Base de données** | `defineServerPlugin({ baseDir, database })`, migrations et seeds sur connexions nommées, Repositories avec `withPolicy`, `nocobase-db-manifests` | Exécute migrations et seeds uniquement pour les portails installés, seed unique `seedPortalInstallation`, préserve les données métier et l'historique des tâches lors de la désinstallation | [Extensions base de données](../extensions/database.md) |
| **CLI** | Entrée `./cli` et `defineCliPlugin`, `AppCommand`, `devCommands`, `buildHooks`, `devHooks`, enregistrement dans `cli/plugins.ts` | Le modèle `minimal` omet `cli/` par défaut (à ajouter à la demande) ; `pluginTopicFor()` retire le scope et le préfixe `app-portal-` pour le topic par défaut | [Extensions CLI](../extensions/cli.md) |
| **Configuration** | Fabrique pure `defineAppConfig()`, `templates/server/config/*.ts` et câblage automatique `nocobase.appConfig`, mises à jour `writable` à chaud | Partage le magasin de configuration de l'application hôte ; `plugin register @nocobase/app-portal-<name>` câble le fichier de configuration à l'aide du nom complet avec scope | [Extensions configuration](../extensions/configuration.md) |
| **Internationalisation** | `client/locales/` et `server/locales/` en 12 locales chargées paresseusement, `AppI18nError`, `nocobase.title` et `description` dans `package.json` | `PortalLayout` enveloppe ses enfants dans `<NamespaceScope ns={context.portal.namespace}>` pour que `useTranslation()` cible par défaut l'espace de noms du portail ; `usePortalText(portal)` lit les métadonnées du paquet | [Extensions d'internationalisation](../extensions/i18n.md) |

## Contrat de métadonnées de portail dans `package.json`

Les textes d'affichage, la clé d'URL, l'icône et la teinte graphique d'un portail sont déclarés dans `package.json` sous `nocobase` et validés selon `@nocobase/portal-metadata` :

```json
{
  "name": "@nocobase/app-portal-inventory",
  "nocobase": {
    "title": {
      "en-US": "Inventory",
      "zh-CN": "库存管理",
      "ja-JP": "在庫管理"
    },
    "description": {
      "en-US": "Manage materials and stock.",
      "zh-CN": "管理物料与库存。"
    },
    "portal": {
      "key": "inventory",
      "icon": "Warehouse",
      "tone": 1
    }
  }
}
```

### Règles de champs et comportement de repli

| Champ | Requis | Règles de validation et comportement de repli |
| --- | --- | --- |
| `name` | Oui | Identifiant de paquet npm valide (214 caractères max.) ; sert à la fois d'`id` stable du portail et de `namespace` i18n côté client |
| `nocobase.title` | Oui | Chaîne non vide sur une seule ligne (1 à 256 caractères, sans saut de ligne, contenant au moins un caractère non blanc), ou table de locales non vide avec clés BCP 47 (64 caractères max.). Ordre de repli : locale demandée → `en-US` → `name` du paquet |
| `nocobase.description` | Non | Chaîne (8 192 caractères max.) ou table de locales BCP 47. Les valeurs composées uniquement d'espaces sont considérées comme absentes. Ordre de repli : locale demandée → `en-US` → omis |
| `nocobase.portal` | Oui | **Objet strict** : toute propriété autre que `key`, `icon` et `tone` est rejetée |
| `nocobase.portal.key` | Non | Slug en minuscules conforme à `^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$` (40 caractères max.). Par défaut, nom du paquet sans scope ni préfixe `app-portal-`. Détermine `/portals/<key>`, `/api/portals/<key>` et le préfixe `operationId` en camelCase ; **conservez-le stable après publication** |
| `nocobase.portal.icon` | Oui | Doit faire partie des 12 noms d'icônes Lucide intégrés pris en charge |
| `nocobase.portal.tone` | Oui | Entier de `1` à `5`, associé à la variable CSS de thème `--chart-<tone>` |

### Icônes prises en charge et teintes de graphique

`nocobase.portal.icon` accepte exactement ces 12 noms d'icônes Lucide (sensibles à la casse) :

- `FlaskConical`
- `ShieldAlert`
- `Monitor`
- `ClipboardCheck`
- `Leaf`
- `Package`
- `Warehouse`
- `Bot`
- `LayoutGrid` (valeur par défaut dans `@nocobase/create-portal`)
- `ShoppingCart`
- `Users`
- `Boxes`

`nocobase.portal.tone` accepte un entier compris entre `1` et `5` (`1` par défaut), mappé vers `var(--chart-<tone>)` pour la couleur de l'icône et l'arrière-plan teinté du badge dans **My portals** et **System settings › Portals**.

### Validation au démarrage avec `portalFromPackage`

Le Client (`definePortalRoutes`) comme le Serveur (`PortalProvider.register()`, `definePortalApiRoutes`) lisent le manifeste via `portalFromPackage(manifest)`, exporté par `@nocobase/app-plugin-multi-portal/shared`. Cette fonction valide `package.json` et retourne `{ id, namespace, entry, icon, tone, packageText }`. Tout champ requis manquant, icône ou teinte invalide, propriété inconnue dans `nocobase.portal` ou `key` dérivée invalide lève `PortalManifestError` (avec `field` et `derivedKey`) et interrompt immédiatement le démarrage.

## Enregistrement explicite double runtime, dépendances et imports internes

### Points d'entrée Client/Serveur et ordre d'enregistrement

Les portails suivent le même contrat de déclaration statique et d'exports appariés que les plugins standards (`exports` pointe vers les sources `.ts` ; `publishConfig.exports` pointe vers les fichiers compilés `./dist/.../*.js` et `.d.ts`) :

- **Entrée Client (`client/plugin.ts`)** : appelle `defineClientPlugin({ packageName, locales, routes })`, réexportée par défaut depuis `client/index.ts`.
- **Entrée Serveur (`server/plugin.ts`)** : appelle `defineServerPlugin({ packageName, baseDir: path.resolve(import.meta.dirname, '..'), serviceProviders, routes: [routes], database: { connections: { main: {} } } })`, réexportée par défaut depuis `server/index.ts`.
  - `baseDir` garantit une résolution fiable des migrations et seeds aussi bien depuis les sources (racine du paquet) que depuis le fichier compilé `dist/server/plugin.js` (`dist/`).
  - `database: { connections: { main: {} } }` sélectionne les chemins par défaut `database/main/migrations/` et `database/main/seeds/` sur la connexion `main` de l'application hôte ; il ne s'agit pas d'une chaîne de connexion et cela ne provisionne jamais de base de données (voir [Extensions base de données](../extensions/database.md)).

Dans `client/plugins.ts` et `server/plugins.ts` de l'application hôte, enregistrez toujours `@nocobase/app-plugin-multi-portal` **avant** tous les paquets de portails :

```ts
// server/plugins.ts (à titre d'illustration)
import { defineServerPlugins } from '@nocobase/app-server/plugins';
import multiPortal from '@nocobase/app-plugin-multi-portal/server';
import inventory from '@nocobase/app-portal-inventory/server';

export default defineServerPlugins([
  // ...autres plugins principaux
  multiPortal,
  inventory,
]);
```

Si un portail est listé avant `multi-portal`, `PortalProvider.register()` (résolution de `portalCenterServiceToken`) et `definePortalApiRoutes` échouent tous deux au démarrage.

### `peerDependencies` vs `dependencies`

Puisque les portails s'exécutent dans le runtime de l'application hôte, classez strictement les dépendances afin d'éviter la duplication de singletons au runtime :

| Section du manifeste | Ce qui doit y figurer | Exemples typiques pour un portail |
| --- | --- | --- |
| `peerDependencies` | Runtimes hôtes, paquets partageant un `ServiceToken`, contextes React et tous les imports de valeurs côté Client (y compris les imports dynamiques) | `@nocobase/app-plugin-multi-portal`, `@nocobase/app-plugin-authorization`, `@nocobase/authorization`, `@nocobase/app-client`, `@nocobase/app-server`, `@nocobase/db`, `@nocobase/i18n`, `@nocobase/service-provider`, ainsi que les bibliothèques Client importées par les pages (`react`, `react-router`, `@tanstack/react-query`, `lucide-react`, `cn`) |
| `dependencies` | Dépendances runtime ordinaires côté Serveur et base de données (hors singletons partagés de l'hôte) | `hono`, `zod` et bibliothèques serveur propres au portail |
| `devDependencies` | Outils de build, lint et test, ainsi que les paquets uniquement utilisés pour les types à la compilation | `@nocobase/dev-config`, `@nocobase/app-skills`, `@nocobase/app-testing`, `typescript`, `oxlint`, `vitest`, `shadcn`, `@types/react` |

Utilisez `workspace:*` pour les paquets locaux du workspace et des versions concrètes résolues depuis l'application pour les paquets externes ; ne copiez jamais de plages `catalog:` depuis le dépôt source NocoBase.

### `package.json#imports` propres au portail

Le générateur configure des champs `imports` et `publishConfig.imports` appariés dans le `package.json` du portail :

```json
{
  "imports": {
    "#components/*": {
      "development": "./client/components/*.js",
      "default": "./dist/client/components/*.js"
    },
    "#hooks/*": {
      "development": "./client/hooks/*.js",
      "default": "./dist/client/hooks/*.js"
    },
    "#lib/*": {
      "development": "./client/lib/*.js",
      "default": "./dist/client/lib/*.js"
    },
    "#extensions/*": {
      "development": "./client/extensions/*.js",
      "default": "./dist/client/extensions/*.js"
    }
  },
  "publishConfig": {
    "imports": {
      "#components/*": "./dist/client/components/*.js",
      "#hooks/*": "./dist/client/hooks/*.js",
      "#lib/*": "./dist/client/lib/*.js",
      "#extensions/*": "./dist/client/extensions/*.js"
    }
  }
}
```

- `#components/*`, `#hooks/*`, `#lib/*` et `#extensions/*` pointent toujours vers l'arborescence `client/` **du paquet de portail lui-même** (et `dist/client/` une fois compilé), jamais vers les fichiers `client/` privés de l'application hôte.
- Les éléments de la UI Library installés avec `shadcn add` dans le répertoire du portail sont maintenus par le paquet de portail. Tout import au niveau d'un répertoire, tel que `#components/data-table`, nécessite une entrée exacte explicite dans `imports` et `publishConfig.imports`.

## Étapes suivantes

- Consulter les conventions d'API de portail, les services serveur et les dépendances inter-portails : [Extensions serveur](../extensions/server.md)
- Personnaliser les pages, les menus de navigation, `PortalLayout` et `usePortalApi()` : [Extensions client](../extensions/client.md)
- Ajouter des collections de portail, des migrations sur connexions nommées et des seeds d'installation : [Extensions base de données](../extensions/database.md)
- Réutiliser les commandes CLI, les sections de configuration applicative et la portée i18n des portails : [Extensions CLI](../extensions/cli.md), [Extensions configuration](../extensions/configuration.md), [Extensions d'internationalisation](../extensions/i18n.md)
- Approfondir les surfaces d'autorisation, les politiques d'enregistrements et le contrôle du cycle de vie hôte : [Permissions](../permissions-and-isolation.md), [Cycle de vie et hôte](../lifecycle-and-host.md)
- Écrire des tests de portail et vérifier les builds applicatifs : [Tests](../delivery/testing.md), [Compilation et publication](../delivery/build-and-publish.md)
