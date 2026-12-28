---
title: Build
metaDescription: "Comprenez le pipeline pnpm build de NocoBase 3, l'arborescence autonome dist, la vérification des dépendances dist check, le reciblage multiplateforme dist retarget, les archives --tar, les modes Dockerfile source et prebuilt, les hooks de build et les mises à niveau de modèle."
---

Ce guide couvre l'aspect développeur des builds de production NocoBase 3 : le pipeline `pnpm build`, le contrat de l'artefact autonome `dist/`, le reciblage multiplateforme des modules natifs, la construction d'images de conteneurs et les mises à niveau de modèle. Pour le provisionnement des serveurs et les guides d'exploitation, voir [Vue d'ensemble du déploiement](../../manual/operations/deployment/overview.md) et [Guide de mise à niveau](../../manual/operations/upgrade.md).

## Pipeline de build et structure des artefacts

L'exécution de `pnpm build` à la racine de l'application (`scripts/build.mjs` invoquant `build` de `@nocobase/app-cli`) compile les ressources client, le code serveur, les commandes CLI, les métadonnées de base de données et les dépendances de production dans un répertoire autonome `dist/` découplé de l'arborescence source.

### Étapes complètes de pnpm build et contrôles préalables

Un build complet se déroule en huit étapes ordonnées :

1. **Vérification des pilotes de base de données (`assertDatabaseDrivers`)** : vérifie avant la compilation que les pilotes requis par les dialectes configurés sont installés dans les dépendances de production.
2. **Compilation des paquets du workspace** : compile les paquets internes sous `./packages/**`. Définissez `NOCOBASE_SKIP_WORKSPACE_DEPENDENCY_BUILD=1` lorsque la CI les a déjà compilés.
3. **Compilation des types client et outillage** : exécute `tsc` pour les cibles client et d'outillage auxiliaire.
4. **Bundle client Vite** : charge `.env` et `.env.local` avec priorité à `process.env` (**ignore** `.env.production`), définit `base: env.CDN_BASE_URL?.trim() || './'`, et génère des ressources client relocalisables ainsi que `dist/client/runtime-modules/manifest.json` et `shared/*`.
5. **Compilation serveur et CLI** : compile avec `tsconfig.server.json` et réécrit les alias via `tsc-alias` ; émet le point d'entrée CLI de production `dist/cli/index.js` et `dist/cli/plugins.json`.
6. **Métadonnées et manifestes de base de données** : copie `database/<conn>/metadata/*.json` et les manifestes de base de données dans `dist/database/`, et génère `dist/variables.json` et `dist/config-manifest.json`.
7. **Manifeste de production et installation des dépendances** : génère `dist/package.json` uniquement à partir des `dependencies` racine, émet `dist/pnpm-workspace.yaml` (`nodeLinker: hoisted`, `autoInstallPeers: false`, en répliquant `allowBuilds`, `overrides` et `patches/`) ainsi qu'un `dist/.npmrc` assaini (`registry=` uniquement, sans jetons d'authentification), installe les paquets de production, matérialise les liens symboliques et supprime `.bin`.
8. **Reciblage des modules natifs, élagage et vérification** : recible les addons natifs `.node` (en enregistrant `nocobase.buildTarget`), supprime les fichiers `.d.ts`, les fichiers `.map` tiers et les fichiers `.md`, puis exécute `verify-server-deps`.

### Arborescence de dist et ressources client relocalisables

```text
dist/
├── client/
│   ├── index.html                  # URL d'actifs relatives, relocalisables sous tout APP_BASE_PATH
│   ├── assets/                     # Bundles générés par Vite
│   └── runtime-modules/            # manifest.json et modules partagés pour les extensions au runtime
├── server/
│   ├── standalone.js               # Point d'entrée processus autonome
│   └── embedded.js                 # Point d'entrée embarqué App Host
├── cli/
│   ├── index.js                    # CLI d'exécution en production (sujets dev exclus)
│   └── plugins.json                # Manifeste CLI runtime des plugins empaquetés
├── database/                       # Migrations compilées, données initiales et metadata/*.json
├── runners/                        # Optionnel : bundle CLI universel construit par afterServerBuild
├── vendor/                         # Paquets internes du workspace compilés et référencés via file:
├── node_modules/                   # Dépendances de production à plat avec liens symboliques matérialisés
├── package.json                    # Déclare exports (. / ./embedded / ./standalone) et les métadonnées nocobase
├── pnpm-workspace.yaml             # Paramètres d'installation isolés, allowBuilds, overrides et patches
├── .npmrc                          # Configuration assainie limitée au registre
├── variables.json                  # Variables d'environnement lues par l'application
└── config-manifest.json            # Métadonnées du schéma de configuration déclaré par l'application
```

`dist/package.json` déclare `main: './server/embedded.js'`, `exports` (`.`, `./embedded`, `./standalone`) et les métadonnées de build (`nocobase.relocatable: true`, `nocobase.buildTarget`, `builtAt`, `developmentPlugins`, `pluginSources`). Comme les ressources client sont compilées par défaut avec des chemins relatifs `./`, un même artefact `dist/` peut être monté sous `/`, `/main` ou tout sous-chemin sans reconstruction ; l'injection HTML au runtime réécrit les URL à la volée (voir [Déploiement](deployment.md)).

## Vérification des dépendances, modules natifs et empaquetage

### Contrôles des dépendances serveur et pnpm nocobase dist check

Le code client est regroupé dans `dist/client/` par Vite, tandis que `dist/server/`, `dist/database/` et `dist/cli/` conservent des imports ESM nus résolus à partir de `dist/package.json` (généré depuis les `dependencies` racine) :

- Les imports de valeurs utilisés au runtime par `server/`, `database/` ou `cli/` doivent être déclarés dans les `dependencies` racine.
- Les bibliothèques strictement client, les outils de test et les outils de build doivent figurer dans `devDependencies`.
- Les paquets internes sous `./packages/**` doivent définir un script `check` non vide, vérifié par `pnpm check:packages`.

`pnpm build` exécute `verify-server-deps` automatiquement ; pour revérifier un dossier `dist/` existant sans recompiler, lancez :

```bash
pnpm nocobase dist check
```

### Reciblage multiplateforme des modules natifs et dist retarget

Lorsque l'hôte de build et l'hôte de déploiement diffèrent par le système d'exploitation, l'architecture CPU ou la version majeure de Node (par exemple compilation sur macOS ARM64 et déploiement sur Linux x64), les addons natifs `.node` doivent correspondre à l'ABI cible.

Vous pouvez recibler un `dist/` déjà compilé sans recompiler le client ni le TypeScript :

```bash
pnpm nocobase dist retarget --target linux-x64 --node-version 24
```

Les versions majeures prises en charge par `--node-version` sont `20`, `22`, `24` (par défaut) et `26`. **Passer `--node-version current` lève une erreur** — utilisez `--target current` pour cibler l'architecture et l'ABI Node de l'hôte local. Le reciblage met à jour `nocobase.buildTarget` dans `dist/package.json`.

### Élagage du bundle, archives --tar et cli build

- **Élagage des artefacts** : le build supprime automatiquement `.bin`, les déclarations `.d.ts`, les fichiers `.map` tiers et les fichiers de documentation `.md` dans `dist/node_modules/`.
- **Archive de déploiement (`--tar`)** : `pnpm nocobase build --tar` archive `dist/`, `config.example.yml`, ainsi que `Dockerfile` et `Dockerfile.dockerignore` s'ils existent (et non `.dockerignore`) dans `storage/exports/dist.tar.gz`, en excluant `.bin`, `dist/.env*`, `dist/config.yml`, `dist/config.yaml` et `dist/storage`.
- **Bundles CLI autonome et runners (`cli build`)** : `@nocobase/app-plugin-agents/cli` compile la CLI universelle dans `dist/runners/` pendant `afterServerBuild` (ignorez cette étape avec `NOCOBASE_SKIP_CLI_BUILD=1`) ; pour produire des archives autonomes multiplateformes, exécutez `pnpm nocobase cli build --targets ...` (voir [CLI applicative](cli/app-cli.md)).

## Images de conteneurs et hooks de build des plugins

### Modes Dockerfile source et prebuilt

Le `Dockerfile` du modèle prend en charge deux modes via `ARG DIST` :

| Mode | Argument de build | Comportement et cas d'usage |
| --- | --- | --- |
| **Build depuis les sources (par défaut)** | `--build-arg DIST=source` | Compile nativement sur `$BUILDPLATFORM` et recible les modules natifs pour `$TARGETARCH`, en évitant la lenteur de l'émulation QEMU |
| **Copie précompilée** | `--build-arg DIST=prebuilt` | Copie directement un dossier `dist/` compilé sur l'hôte, en vérifiant que `nocobase.buildTarget` correspond à `linux/<arch> glibc Node <major>` et que `nocobase.relocatable === true` |

Exécuter `pnpm build` puis `pnpm nocobase dist retarget` en CI avant de construire l'image avec `DIST=prebuilt` évite de réinstaller les `devDependencies` à l'intérieur de Docker.

### CDN_BASE_URL, runtime-modules et hooks de build

- **`CDN_BASE_URL`** : définissez `CDN_BASE_URL=https://cdn.example.com/my-app/` au moment du build pour servir les bundles statiques depuis un CDN ; laissez la variable vide pour conserver des chemins relocalisables `./`.
- **`runtime-modules`** : le build client émet `dist/client/runtime-modules/manifest.json` et des modules partagés afin que les extensions chargées au runtime partagent une unique instance de React et du runtime du framework.
- **Hooks de build des plugins** : les plugins enregistrés dans `cli/plugins.ts` peuvent se brancher sur `beforeBuild`, `afterClientBuild`, `afterServerBuild` et `afterBuild`. Voir [Extensions CLI](../plugins/extensions/cli.md) et [Build, enregistrement et publication](../plugins/delivery/build-and-publish.md).

## Mises à niveau de modèle et contrôles de compatibilité

Mettre à niveau le modèle d'application tout en préservant votre code métier, vos migrations, vos thèmes et vos permissions s'appuie sur les métadonnées de version du modèle pour réaliser une fusion à trois voies propre, suivie des vérifications d'éjection et des simulations de migration. Pour les procédures d'exploitation, voir [Guide de mise à niveau](../../manual/operations/upgrade.md).

### Métadonnées de version et flux de fusion à trois voies

Le fichier racine `package.json` enregistre `nocobase.edition`, `templatePackage`, `upstreamTemplateVersion` et `upstreamTemplateCommit` (ainsi que `presets` en édition Enterprise). Lorsque vous récupérez manuellement des paquets de modèle commerciaux (Pro ou Enterprise), passez toujours l'option du registre commercial aussi bien à `npm view` qu'à `npm pack --json` :

```bash
# Lister les versions disponibles (omettez --@nocobase:registry pour Community)
npm view @nocobase/app-template-pro versions --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/

# Télécharger les archives de base et cible pour une fusion à trois voies (--json renvoie le nom exact de l'archive)
npm pack @nocobase/app-template-pro@<target-version> --json \
  --@nocobase:registry=https://pkg-v3.nocobase.com/
```

Après avoir fusionné les évolutions structurelles du modèle (`Dockerfile`, `vitest.config.ts`, `pnpm-workspace.yaml`, `scripts/`, `client/config/`, etc.), mettez à jour `nocobase.edition`, `templatePackage` (en cas de changement d'édition), `upstreamTemplateVersion` et `upstreamTemplateCommit` — et copiez également le champ `nocobase.presets` mis à jour en édition Enterprise — puis exécutez `pnpm install`.

### Contrôles des unités éjectées et simulations de base de données

Une fois les dépendances mises à niveau installées, vérifiez la compatibilité et lancez la porte qualité complète avant la livraison :

```bash
pnpm nocobase plugin eject --status          # Inspecter les pages et routes API éjectées
pnpm nocobase plugin eject --check           # Détecter les dérives face aux plugins mis à niveau
pnpm nocobase db apply --dry-run             # Prévisualiser les migrations de base de données en attente
pnpm nocobase db repair --dry-run            # Prévisualiser les actions de réparation de schéma
pnpm check                                   # Exécuter la porte complète statique, tests et build
```

Voir [Personnalisation du code source](../plugins/delivery/source-customization.md) pour la maintenance des unités éjectées.

## Documentation associée

- Contrat de déploiement, variables d’environnement et montée en charge multi-instances : [Déploiement](deployment.md)
- Exécuter les tests unitaires, d’intégration, de contrat et E2E avant la mise en build : [Tests](testing.md)
- Vérifier et réconcilier les unités de plugins éjectées lors des mises à niveau : [Personnalisation du code source](../plugins/delivery/source-customization.md)
- Guide d’exploitation pour les mises à niveau et changements d’édition : [Manuel › Mise à niveau de version](../../manual/operations/upgrade.md)
