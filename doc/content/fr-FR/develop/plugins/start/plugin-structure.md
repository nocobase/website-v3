---
title: Structure d'un plugin
metaDescription: "Comprenez l'emplacement des plugins NocoBase 3 dans le workspace d'une application, l'arborescence complète associée aux 12 capacités --with, le câblage des 3 environnements d'exécution, les métadonnées package.json et exports appariés, les règles de dépendances et les sorties de build du plugin par rapport à l'application."
---

Après avoir terminé [Écrire votre premier plugin](first-plugin.md), utilisez ce guide comme référence structurelle d'un plugin NocoBase 3 : emplacement dans le workspace, répertoires et correspondance des capacités `--with`, câblage des trois environnements d'exécution, contrats du manifeste, règles de dépendances et frontières de build.

## Où vit un plugin dans une application

Les plugins locaux sont créés sous `packages/app-plugin-<name>/` dans le workspace pnpm de l'application. L'application gère la liaison des dépendances et l'enregistrement explicite au runtime :

```text
my-app/
├── client/plugins.ts                          # Enregistre les entrées ./client des plugins
├── server/plugins.ts                          # Enregistre les entrées ./server des plugins
├── cli/plugins.ts                             # Enregistre les entrées ./cli des plugins (le cas échéant)
├── packages/
│   └── app-plugin-announcements/
│       ├── client/                            # Pages client, routes, composants, locales
│       ├── server/                            # Routes serveur, services, tâches, locales
│       ├── shared/                            # Types partagés et utilitaires purs
│       ├── tests/                             # Tests regroupés par capacité
│       ├── package.json                       # Manifeste autonome, exports et scripts
│       └── AGENTS.md                          # Consignes d'écriture du code source du plugin
├── package.json                               # Dépend du plugin local via workspace:*
└── pnpm-workspace.yaml                        # Inclut packages/* dans le workspace
```

Les fichiers `client/plugins.ts`, `server/plugins.ts` et `cli/plugins.ts` de l'application contrôlent quels plugins sont chargés ; les fichiers `client/plugin.ts`, `server/plugin.ts` et `cli/index.ts` du plugin déclarent ce que le plugin apporte.

## Arborescence et correspondance des capacités

L'arborescence ci-dessous montre l'union de toutes les capacités prises en charge par `@nocobase/create-plugin`. Seuls les répertoires correspondant à vos options `--with` sont générés ; `client/pages/` et `templates/` sont ajoutés à la demande, et `dist/` est produit lors du build :

```text
packages/app-plugin-demo/
├── client/                                     # Client (optionnel)
│   ├── components/                             # Composants propres au plugin (y compris sources shadcn)
│   ├── contexts.ts                             # Définitions de contextes React
│   ├── index.ts                                # Entrée publique ./client (exporte la fabrique)
│   ├── locales/                                # Traductions client différées en 12 locales
│   ├── pages/                                  # Ajouté à la demande : modules de pages à chargement différé
│   ├── plugin.ts                               # Déclaration statique client (defineClientPlugin)
│   ├── providers/                              # ServiceProviders client et cycle de vie
│   ├── react-providers/                        # Déclarations de React Providers
│   ├── routes.ts                               # Déclarations de routes et de menus
│   └── styles.css                              # Point d'entrée de génération shadcn
├── server/                                     # Serveur (optionnel)
│   ├── config.ts                               # Ajouté à la demande : fabrique de configuration pure
│   ├── index.ts                                # Entrée publique ./server et exports délibérés
│   ├── jobs/                                   # Tâches JobExecutor et Provider propriétaire
│   ├── locales/                                # Traductions serveur différées en 12 locales
│   ├── plugin.ts                               # Composition statique serveur et baseDir absolu
│   ├── providers/                              # Enregistrement des ServiceProviders et cycle de vie
│   ├── routes/                                 # Contributions HTTP (defineApiRoutes / defineRootRoutes)
│   ├── services/                               # Implémentations métier
│   └── tokens.ts                               # Contrats de service publics et ServiceTokens d'origine
├── database/                                   # Ressources de base de données (optionnel)
│   ├── migrations/                             # Brouillons (.ts.example devient actif une fois renommé en .ts)
│   └── seeds/                                  # Brouillons (.ts.example devient actif une fois renommé en .ts)
├── cli/                                        # CLI (optionnel)
│   ├── index.ts                                # Déclaration publique du plugin ./cli
│   └── info.ts                                 # Implémentation de commande
├── templates/                                  # Ajouté à la demande : modèles nocobase.appConfig
├── skills/                                     # Guide d'intégration pour les agents applicatifs (optionnel)
│   └── nocobase-app-plugin-demo/SKILL.md
├── tests/                                      # Organisés sous client / server / database / cli
├── dist/                                       # Sortie de build (JS, .d.ts, .manifest.json de base de données)
├── components.json                             # Configuration shadcn (base-nova) pour le code client
├── package.json                                # Manifeste, métadonnées nocobase, exports, scripts
├── package.ts                                  # Fichier marqueur permettant aux paquets vides de compiler
├── tsconfig.json                               # Configuration de compilation et vérification de types TypeScript
├── oxlint.config.ts                            # Configuration de lint basée sur @nocobase/dev-config/oxlint
├── vitest.config.ts                            # Configuration des tests
├── AGENTS.md / CLAUDE.md                       # Consignes de maintenance du code source du plugin
└── README.md / CHANGELOG.md                    # Documentation du paquet et journal des modifications
```

Chaque capacité `--with` correspond à des fichiers générés et à un point d'entrée d'exécution automatiquement déduit (`--empty` ne crée que le socle du paquet sans entrée d'exécution ; `--with all` sélectionne les 12 capacités) :

| Catégorie | Valeur `--with` | Répertoires / fichiers générés | Entrée d'exécution déduite |
| --- | --- | --- | --- |
| Client | `client.routes` | `client/routes.ts` et tests | `./client` (`client/index.ts`, `client/plugin.ts`) |
| Client | `client.service-providers` | `client/providers/` et tests | `./client` |
| Client | `client.react-providers` | `client/contexts.ts`, `client/react-providers/`, `client/components/provider.tsx` | `./client` |
| Client | `client.locales` | `client/locales/` (squelette en 12 locales) | `./client` |
| Client | `client.components` | `client/components/plugin-component.tsx` et export public | Export de composant uniquement (pas d'entrée plugin `./client`) |
| Serveur | `server.service-providers` | `server/services/`, `server/providers/`, `server/tokens.ts` | `./server` (`server/index.ts`, `server/plugin.ts`) |
| Serveur | `server.routes` | `server/routes/index.ts` et tests | `./server` |
| Serveur | `server.jobs` | `server/jobs/` (`JobExecutor` et Provider propriétaire) | `./server` |
| Serveur | `server.locales` | `server/locales/` (squelette en 12 locales) | `./server` |
| Base de données | `database` | `database/migrations/`, `database/seeds/` (`.ts.example`) et génération de manifeste | `./server` |
| CLI | `cli` | `cli/index.ts`, `cli/info.ts` et tests | `./cli` (`cli/index.ts`) |
| Skills | `skills` | Brouillon `skills/<plugin-skill-name>/SKILL.md` | Aucune entrée d'exécution |

Gardez deux conventions à l'esprit :
- Créer `client/pages/` n'enregistre pas automatiquement les routes (déclarez-les dans `client/routes.ts`), et les fichiers sous `server/jobs/` ne sont pas découverts automatiquement (enregistrez les exécuteurs dans leur `ServiceProvider` propriétaire).
- Les répertoires de locales exigent de sélectionner explicitement `client.locales` ou `server.locales` ; sélectionner uniquement des routes ou des providers ne les crée pas.

## Déclarations statiques et câblage des trois environnements d'exécution

Les câblages Client, Serveur et CLI restent totalement indépendants :

```text
Client: client/pages/*.tsx → client/routes.ts → client/plugin.ts
       → client/index.ts → package.json (./client) → App client/plugins.ts

Server: server/routes/index.ts → server/plugin.ts
       → server/index.ts → package.json (./server) → App server/plugins.ts

CLI:    cli/info.ts → cli/index.ts → package.json (./cli) → App cli/plugins.ts
```

- **Entrée client (`defineClientPlugin()`)** : exporte une fonction fabrique acceptant des options d'enregistrement typées et déclare `serviceProviders`, `reactProviders`, `routes`, `locales` et éventuellement `routeComponentOverrides` (il n'existe pas de contribution client `config`).
- **Entrée serveur (`defineServerPlugin()`)** : exporte directement une définition statique de plugin et doit déclarer un `baseDir` absolu `path.resolve(import.meta.dirname, '..')` (même sans ressources de base de données) afin que les plugins compilés localisent de manière fiable les migrations, les données initiales et les tâches.
- **Déclarations statiques sans effets de bord au chargement du module** : l'import d'un module de déclaration ne doit jamais ouvrir de connexion à un service, attacher d'écouteur, démarrer de minuteur ni manipuler le DOM. Chargez de manière différée les composants de page, les ressources de locale et les SDK lourds aux frontières feuilles. Ajouter une route ou une page dans un plugin déjà enregistré ne nécessite aucun réenregistrement dans l'application.

## Manifeste, dépendances et propriété des ressources

### Métadonnées `package.json` et exports appariés

Chaque plugin maintient son propre `package.json` (à partir de `3.0.0-beta.0` sur la lignée NocoBase 3 `>= 3.0.0`, avec `private: true` pour les plugins locaux à l'application) :

- **Apparier `exports` et `publishConfig.exports`** : en développement, `exports` pointe vers les sources TypeScript (`./client/index.ts`, `./server/index.ts`) ; `publishConfig.exports` pointe vers les fichiers compilés `./dist/.../*.js` et `.d.ts`. Les builds d'application lisent `publishConfig.exports` même pour les plugins locaux du workspace : gardez donc toujours les deux tables alignées.
- **Métadonnées `nocobase`** :
  - `title`, `description` (chaîne simple ou table en 12 locales) et `docs` optionnel : affichés dans **System settings › System › Plugins** (le champ `package.json#description` destiné aux développeurs n'y est jamais affiché).
  - `appConfig` : déclare les métadonnées d'une section de configuration câblée automatiquement et son fichier modèle (voir [Extensions de configuration](../extensions/configuration.md)).
  - `ejectable` : déclare les pages et routes API qu'une application peut reprendre en main avec `nocobase plugin eject` (voir [Personnalisation du code source](../delivery/source-customization.md)).
  - `deprecatedEntries` : retire un point d'entrée d'exécution (tel que `["cli"]`) sans casser les enregistrements existants.
- **`scripts.check`** : chaque paquet sous `packages/**` doit définir un script `check` non vide invoqué par `pnpm check:packages` à la racine de l'application.

### Classification des dépendances

| Usage | Section du manifeste |
| --- | --- |
| Runtimes hôtes, `ServiceToken` partagés, contextes React, singletons et tous les imports de valeurs côté client (y compris les imports dynamiques) | `peerDependencies` |
| Dépendances d'exécution ordinaires côté serveur, base de données et CLI (hors dépendances pair partagées de l'hôte) | `dependencies` |
| Outils de test, de build et de lint, ainsi que les imports uniquement de types effacés à la compilation | `devDependencies` |

Dans les plugins locaux d'une application, référencez les paquets locaux du workspace avec `workspace:*` et conservez des versions concrètes résolues depuis l'application pour les dépendances externes ; ne copiez jamais de plages `catalog:` depuis le dépôt source de NocoBase. La page Plugins inspecte également les entrées `app-plugin-*` dans `peerDependencies` pour signaler aux utilisateurs les plugins prérequis.

### `baseDir` de base de données, composants UI et propriété des Skills

- **Ressources de base de données et `baseDir`** : les fichiers `.ts.example` générés dans `database/migrations/` et `database/seeds/` restent inactifs tant qu'ils ne sont pas renommés en `.ts` avec des noms de tâches exportés concordants. Depuis les sources, `baseDir` pointe vers la racine du plugin ; depuis `dist/server/plugin.js`, `baseDir` pointe vers `dist/`, aux côtés des fichiers de sommes de contrôle `.manifest.json` générés au build. N'embarquez jamais les répertoires sources bruts `database/` dans les archives publiées où ils pourraient masquer `dist/`.
- **Composants UI et `#imports`** : les plugins dotés d'une partie client incluent `components.json` (style `base-nova` et registre `@nocobase` de l'UI Library) et `client/styles.css`. Les composants shadcn / UI Library installés appartiennent au plugin et se résolvent via `package.json#imports` et `publishConfig.imports` (`#components/*`, `#hooks/*`, `#lib/*`, `#extensions/*`). Les primitives générées importent `cn` depuis le paquet `cn` plutôt que d'ajouter `clsx` ou `tailwind-merge`.
- **`AGENTS.md` vs `skills/`** : le fichier `AGENTS.md` à la racine (référencé par `CLAUDE.md`) guide les développeurs qui maintiennent le code source du plugin ; `skills/*/SKILL.md` guide les agents applicatifs consommant le plugin et se synchronise dans `.agents/skills/` de l'application via `pnpm nocobase skills sync` (ne modifiez jamais les copies synchronisées).
- **Configurations de développement partagées** : conservez les fichiers générés `oxlint.config.ts`, `tsconfig.json` et `vitest.config.ts` basés sur `@nocobase/dev-config` au lieu de dupliquer des configurations complètes.

## Build du plugin vs build de l'application

Le `dist/` du plugin et le `dist/` de l'application servent des couches de build différentes :

| Répertoire | Contenu |
| --- | --- |
| `packages/app-plugin-<name>/dist/` | Fichiers JS compilés, `.d.ts` et manifestes de base de données pour un seul plugin |
| `dist/` à la racine de l'application | Application déployable complète, avec les plugins locaux du workspace compilés et regroupés dans `dist/vendor/` |

Compilez un plugin individuel avec `pnpm --filter <package> build`, ou compilez l'application déployable complète avec `pnpm build`. **Les plugins locaux se compilent et se déploient avec l'application sans avoir besoin d'être publiés sur npm au préalable.** Ne modifiez jamais les fichiers dans `dist/` à la main.

## Étapes suivantes

- Implémenter les extensions serveur, client et base de données d’un plugin : [Extensions serveur](../extensions/server.md), [Extensions client](../extensions/client.md), [Extensions de base de données](../extensions/database.md)
- Ajouter configuration sans modèle, internationalisation et commandes CLI : [Extensions de configuration](../extensions/configuration.md), [Extensions d'internationalisation](../extensions/i18n.md), [Extensions CLI](../extensions/cli.md)
- Déclarer les unités éjectables, rédiger les Skills, tester et publier : [Personnalisation du code source](../delivery/source-customization.md), [Skills de plugin](../delivery/plugin-skills.md), [Tests](../delivery/testing.md), [Build et publication](../delivery/build-and-publish.md)
- Toutes les options CLI pour la création et gestion des plugins : [Référence CLI](../../reference/cli.md)
