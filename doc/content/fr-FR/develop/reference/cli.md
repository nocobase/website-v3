---
title: Référence CLI
metaDescription: "Référence de la CLI applicative NocoBase 3 (pnpm nocobase), des scripts qualité de package, de l'édition de la configuration et du magasin, des opérations de base de données et de sauvegarde, des contrôles OpenAPI/autorisation/langues, de l'enregistrement et de l'éjection de plugins, de la synchronisation des Skills et de l'automatisation JSON."
---

Cette page couvre la commande applicative `nocobase` (`@nocobase/app-cli`), les scripts `package.json` du modèle par défaut ainsi que les générateurs `@nocobase/create-plugin` et `@nocobase/create-portal`. Pour la création d'une application et le déploiement en production, consultez [Créer et démarrer une application](../../manual/start/create-and-start.md) et [Déploiement](../../manual/operations/deployment/overview.md) ; pour des guides pratiques de développement, consultez [Écrire votre premier plugin](../plugins/start/first-plugin.md) et [Écrire votre premier portail](../portal/start/first-portal.md).

## Points d'entrée

Les applications NocoBase 3 requièrent Node.js 24+ et pnpm (vérifiez `packageManager` dans le `package.json` de votre projet). Exécutez toujours `pnpm nocobase` plutôt qu'un simple `nocobase`, afin que pnpm résolve le binaire `@nocobase/app-cli` propre à l'application et non une éventuelle installation globale sans rapport.

Depuis la racine des sources de l'application :

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

Seuls `pnpm dev`, `pnpm build`, `pnpm start` et les scripts qualité (`pnpm check`, `pnpm check:packages`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, etc.) sont des scripts de package. Toute autre opération s'exécute via `pnpm nocobase <topic> <command>` (les anciens alias comme `pnpm db:apply` ou `nocobase app db apply` n'existent pas). Les commandes CLI opèrent directement sur les fichiers et bases de données et ne nécessitent pas que `pnpm dev` soit en cours d'exécution.

Les déploiements compilés génèrent `dist/cli/index.js`. Depuis la racine d'une application déployée (ou tout répertoire pointant vers `dist/`) :

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

Les déploiements incluent uniquement les rubriques d'exécution (`backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, les commandes applicatives et les commandes d'exécution de plugins). Les rubriques de développement (`authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start`) n'existent que dans un dépôt source.

## Scripts de package

Les scripts `package.json` du modèle par défaut fournissent les points d'entrée standard de développement et de vérification :

| Script | Rôle |
| --- | --- |
| `pnpm dev` | Démarrer le serveur de développement et le client Vite |
| `pnpm build` | Compiler les dépendances de workspace, le serveur, le client, `dist/cli/index.js` et `dist/variables.json` |
| `pnpm start` | Démarrer l'application compilée |
| `pnpm check` | Exécuter le pipeline complet de vérification : `pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | Vérifier que chaque package interne du workspace sous `packages/**` déclare un script `check` non vide et tous les exécuter |
| `pnpm lint` / `pnpm lint:fix` | Exécuter Oxlint (sensible aux types, avertissements refusés) et les contrôles lint UI |
| `pnpm format` / `pnpm format:check` | Formater ou vérifier le formatage avec Prettier |
| `pnpm fix` | Exécuter `pnpm lint:fix && pnpm format` |
| `pnpm typecheck` | Vérifier les types des tsconfigs client, outillage Node et serveur (`tsc -b ... --noEmit`) |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Exécuter les suites Vitest |
| `pnpm test:e2e` | Exécuter les tests de bout en bout Playwright |

Générez une archive de déploiement ciblant une plateforme précise avec :

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` choisit le système d'exploitation, l'architecture et la libc du serveur (comme `linux-x64` ou `linux-arm64-musl`) ; `--node-version` choisit la version majeure Node cible ; `--tar` écrit `storage/exports/dist.tar.gz`.

## Index des commandes intégrées

« Source » désigne uniquement les dépôts source de développement ; « Les deux » désigne à la fois les dépôts source et les déploiements `dist/` compilés. Les plugins peuvent ajouter d'autres rubriques ; exécutez `pnpm nocobase commands --json` pour inspecter l'arborescence complète en direct des commandes, arguments, options et capacités.

| Commande | Environnement | Rôle et options clés |
| --- | --- | --- |
| `commands` / `info` | Les deux | Inspecter l'arborescence des commandes (`commands --json` liste source, arguments, options et capacités) / inspecter les infos de l'application |
| `dev` / `build` / `start` | Source | Développer, compiler et démarrer la sortie compilée |
| `dist check` / `dist retarget` | Source | Valider un dossier `dist/` existant ou recibler ses dépendances natives pour une autre plateforme |
| `screenshot` | Source | Capturer des captures d'écran navigateur de l'application pour vérification |
| `config init` | Les deux | Créer `config.yml` depuis `config.example.yml` (`--dialect`, `--config`, `--force`) ; n'installe pas les pilotes |
| `config get [path...]` | Les deux | Lire les valeurs effectives et leur provenance (`--explain`, `--json`) |
| `config list` | Les deux | Lister les chemins de configuration (`--section`, `--path`, `--editable`, `--status customized`) |
| `config set <key=value...>` | Les deux | Modifier la configuration (`--from-env`, `--literal`, `--json-value`, `--from-file`, `--stdin`, `--target auto\|file\|store`, `--dry-run`, `--if-revision`, `--fail-on-shadowed`) |
| `config unset <path...>` | Les deux | Supprimer des clés du YAML ou réinitialiser les surcharges du magasin d'exécution (`--target auto\|file\|store`, `--entry`, `--dry-run`, `--if-revision`) |
| `config status` | Les deux | Afficher pour chaque instance la révision de configuration, l'état en ligne, les redémarrages en attente et les erreurs |
| `config store export` / `import` / `clear` | Les deux | Exporter (avec secrets scellés), importer ou effacer les entrées du magasin d'exécution |
| `config check` | Les deux | Valider la configuration et vérifier les sections de plugins manquantes (`--no-connect`, `--connect`, `--strict`) |
| `config env` | Les deux | Lister les variables d'environnement déclarées (`--section`, `--missing-required`) |
| `config variables` / `config manifest` | Les deux | Générer les métadonnées des variables de déploiement (`dist/variables.json`) / règles de sections et types de chemins (`dist/config-manifest.json`) ; prend en charge `--out` |
| `db apply` | Les deux | Appliquer les migrations et données initiales en attente (`--connection`, `--all`, `--dry-run`) |
| `db rollback` / `db redo` | Les deux | Annuler ou annuler puis réappliquer le dernier lot de migrations (requiert `--force` en mode non interactif) |
| `db reset` | Les deux | Supprimer et recréer les tables gérées (destructif ; requiert `--force` en mode non interactif) |
| `db repair` | Les deux | Réparer les sommes de contrôle de migration après des modifications délibérées sans impact sur le schéma (`--dry-run`, `--force`) |
| `db unlock` | Les deux | Libérer un verrou de migration périmé (`--force` uniquement après confirmation qu'aucune exécution active ne le détient) |
| `db sample` | Développement uniquement | Charger les jeux de données d'exemple en attente et les enregistrements de service (refusé en déploiement) |
| `collections generate` / `collections doctor` | Les deux | Régénérer `database/<connection>/collections/` (`--check`) / diagnostiquer les dérives de schéma (`--fix`) |
| `openapi check` | Les deux | Valider les déclarations `describeRoute()` des routes, les schémas et les règles de lecture Agent (`--all`, `--json`, `--verbose`) |
| `openapi export` | Les deux | Exporter le JSON OpenAPI 3.1 localement sans serveur en cours d'exécution (`--output`, `--verbose`) |
| `authorization check` | Source | Analyser statiquement les déclarations de permissions de pages, d'actions et d'enregistrements sans démarrer l'application (`--dir`, `--json`) |
| `locales check` | Les deux | Vérifier que le client et le serveur déclarent des ressources linguistiques cohérentes |
| `secrets status` / `secrets rotate` | Les deux | Inspecter l'état du trousseau de clés / effectuer la rotation des valeurs chiffrées (`--dry-run`, `--batch-size`) |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | Les deux | Inspecter la prise en charge des sauvegardes, créer des sauvegardes `tar.gz` vérifiées, vérifier leur intégrité, inspecter le manifeste ou restaurer à l'arrêt |
| `plugin inspect <name>` | Source | Inspecter les entrées et l'état d'intégration d'un plugin sans modifier de fichiers (`--json`) |
| `plugin register <name>` | Source | Installer et enregistrer les entrées Client, Server et CLI d'un plugin (`--dry-run`) |
| `plugin unregister <name>` | Source | Désenregistrer un plugin tout en le conservant dans `devDependencies` (`--dry-run`) ; ne supprime pas les données métier |
| `plugin remove <name>` | Source | Désenregistrer et désinstaller un plugin ainsi que ses Skills synchronisés (`--dry-run`) |
| `plugin update [name]` | Source | Mettre à jour un plugin nommé (ou tous les plugins enregistrés) et synchroniser les Skills (`--dry-run`) |
| `plugin eject` | Source | Prendre en charge des pages ou routes API éjectables de plugins (`--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, `--sync`, `--dry-run`) |
| `package remove <package>` | Source | Supprimer un package NocoBase direct hors plugin et ses Skills (`--dry-run`) |
| `skills sync` | Source | Régénérer `.agents/skills/` et `.claude/skills/` depuis les packages installés (`--dry-run`) |
| `cli link` / `cli build` | Source | Lier localement la CLI dédiée de l'application (`nocobase.cli`) / empaqueter des archives CLI ou runner distribuables (`--runner`, `--universal`) |

## Commandes de configuration et du magasin d'exécution

Inspectez la configuration effective et identifiez la couche qui contrôle un chemin avant d'écrire :

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain` :** indique la valeur effective, la source active (`defaults`, `deployment`, `store`, `env` ou `runtime`), la politique d'écriture, `recommendedTarget`, le nom du magasin actif ainsi que `revisions.file` / `revisions.store` pour la concurrence optimiste (`--if-revision`).
- **`config set --from-env` :** lit un secret depuis une variable d'environnement existante vers `config.yml` ou le magasin sans exposer le secret en ligne de commande (ou utilisez `--from-file` / `--stdin` pour des lots JSON et `--json-value` pour les tableaux/objets tels que `config.locked`). Passer un nom de variable d'environnement existant à un paramètre sensible sans `--from-env` est refusé sauf si `--literal` est précisé.
- **Sélection de cible (`--target auto | file | store`) :** `auto` dirige les chemins modifiables non verrouillés vers le magasin d'exécution actif (`@nocobase/app-plugin-config`) et les chemins bootstrap/hors ligne vers `config.yml`, en échouant avec `CONFIG_MIXED_TARGET` si un lot mélange les deux. Fixez explicitement `--target file` ou `--target store` dans vos scripts et pipelines CI.
- **Migration du magasin :** `config store export --file settings.json` exporte les valeurs en clair sous `entries` et scelle les secrets avec `secrets.keys` sous `sealed` ; `config store import settings.json` les restaure en une seule révision ; `config store clear` supprime les surcharges stockées (y compris les entrées indéchiffrables ou obsolètes). Consultez [Référence de configuration](configuration.md).

## Commandes de base de données et de collections

Les commandes de base de données acceptent `--connection <name>` ou `--all` (mutuellement exclusifs) ; les omettre tous deux sélectionne la connexion par défaut.

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **Prévisualisation avec `--dry-run` :** `db apply`, `db rollback`, `db redo`, `db reset` et `db repair` prennent en charge `--dry-run`, qui ne modifie rien (pas même la création d'un fichier SQLite manquant) et retourne `result.plan`.
- **Sécurité non interactive (`--force`) :** `db reset`, `db rollback`, `db redo` et `db repair` refusent de s'exécuter sans `--force` hors terminal interactif (`error.code: FORCE_REQUIRED`, code de sortie `2`), en retournant le plan exact dans `error.details.plan`. N'ajoutez jamais `--force` aveuglément sur des données importantes : `db reset` supprime toutes les tables gérées.
- **Gestion des verrous :** si un verrou de migration est détenu, les commandes échouent avec `DATABASE_LOCKED` et signalent `lockedBy`, `heartbeatAt` et `expired`. N'exécutez `db unlock --force` qu'après avoir confirmé qu'aucun processus de migration actif n'est en cours.
- **Données d'exemple :** `db sample` charge les données d'exemple en attente (`sample: true`) et les enregistrements `sampleDataToken` en développement ; elle est refusée dans les déploiements de production. Consultez [Migrations et données initiales](../app/database/migrations.md).

## Contrôles OpenAPI, d'autorisation et de langues

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export` :** démarre l'application hors ligne sur des bases SQLite temporaires (avec des backends de file, de tâches et temps réel intra-processus), valide `describeRoute()`, les schémas, la résolution `$ref` et la politique de lecture Agent intégrée (`runToken` ou `'x-agent-read-opt-out'`) de chaque route applicative, ou écrit le document OpenAPI 3.1 sur stdout/`--output`. Passez `--all` pour contrôler également les routes de plugins et du framework, et `--verbose` pour afficher les journaux de l'application sur stderr. Faites correspondre `APP_SERVER_PORT` et `APP_BASE_PATH` lorsque vous comparez les exports hors ligne au `/api/swagger` d'un serveur en cours d'exécution.
- **`authorization check` :** analyse statiquement les sources de l'application et des plugins sans démarrer l'application pour détecter les surfaces d'autorisation mixtes, liaisons page/ressource manquantes, problèmes de libellés et incohérences d'octrois. Les vérifications dynamiques à l'exécution nécessitent toujours des tests automatisés.
- **`locales check` :** vérifie que les définitions de langues client et serveur correspondent. Consultez [Tests et vérifications](../app/testing.md).

## Plugins, `plugin eject`, packages et Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- Les plugins optionnels préinstallés résident dans `devDependencies` et fournissent des Agent Skills ; `plugin register` les fait passer en enregistrement actif, `plugin unregister` les désactive tout en conservant les fichiers de développement et les Skills, et `plugin remove` désinstalle le package et nettoie les Skills synchronisés.
- **`plugin eject` :** accepte les noms courts de plugins (comme `users`) et n'exécute jamais le code du plugin. Les modes incluent `--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check` et `--sync`, tous prévisualisables avec `--dry-run`. Les fichiers éjectés sont placés dans `client/overrides/` et `server/overrides/` avec des registres `index.ts` générés. Consultez [Gestion des plugins](../plugins/delivery/build-and-publish.md) et [Personnalisation du code source](../plugins/delivery/source-customization.md).
- **`skills sync` :** régénère `.agents/skills/` (et `.claude/skills/`) à partir des packages et plugins NocoBase installés. Ne modifiez jamais directement les copies synchronisées ; modifiez les Skills sources dans le package puis resynchronisez. Consultez [Skills de plugin](../plugins/delivery/plugin-skills.md).

## Générateur de plugin (`@nocobase/create-plugin`)

À exécuter depuis la racine d'une application existante pour générer un plugin local dans `packages/app-plugin-<name>/` et l'intégrer au workspace pnpm (passez au moins un `--with` ou `--empty` ; ils ne peuvent pas être combinés) :

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| Option | Rôle |
| --- | --- |
| `--with <capability>` | Sélecteur de capacité répétable (`all` sélectionne les 12) : `database`, `server.service-providers`, `server.routes`, `server.jobs`, `server.locales`, `client.routes`, `client.components`, `client.service-providers`, `client.react-providers`, `client.locales`, `cli`, `skills` |
| `--empty` | Générer uniquement le socle du package sans points d'entrée d'exécution |
| `--dir <directory>` | Cibler explicitement un répertoire d'application (répertoire courant par défaut) |
| `--display-name <name>` / `--description <text>` | Définir le nom d'affichage lisible et la description du package |
| `--no-install` | Écrire les fichiers du plugin et les modifications du workspace racine sans exécuter `pnpm install` |
| `--dry-run` / `--json` | Valider et prévisualiser sans écrire, ou émettre l'enveloppe JSON standard (branchez sur `error.code`) |

Les noms courts (comme `audit-log`) prennent `@nocobase/app-plugin-audit-log` par défaut ; passez un nom complet avec scope (comme `@my-company/app-plugin-audit-log`) pour conserver le scope de votre organisation. Consultez [Structure d'un plugin](../plugins/start/plugin-structure.md) pour la correspondance de répertoires et de points d'entrée de chaque capacité.

## Générateur de portail (`@nocobase/create-portal`)

À exécuter depuis la racine d'une application Enterprise dans laquelle `@nocobase/app-plugin-multi-portal` est installé et enregistré côté Client et côté Serveur afin de générer un portail local dans `packages/app-portal-<name>/`, installer ses dépendances et enregistrer ses entrées Client et Server :

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| Option | Rôle |
| --- | --- |
| `--dir <directory>` | Cibler explicitement un répertoire d'application (répertoire courant par défaut) |
| `--template minimal` | Modèle de portail (seul `minimal` est actuellement pris en charge) |
| `--title <locale=text>` | Titre localisé du portail, répétable (un texte brut utilise `en-US` par défaut ; utilisez `en-US=A=B` lorsque le texte anglais contient `=`) |
| `--description <locale=text>` | Description localisée du portail, répétable (peut être vide) |
| `--key <key>` | Segment d'URL personnalisé pour `/portals/<key>` et `/api/portals/<key>` (par défaut le nom court du package sans `app-portal-` ; conservez-le stable après publication) |
| `--icon <name>` | Nom d'icône intégrée pris en charge (12 icônes prises en charge ; `LayoutGrid` par défaut) |
| `--tone <n>` | Entier de teinte de graphique de `1` à `5` (`1` par défaut) |
| `--no-install` | Écrire uniquement les fichiers et afficher les commandes de suivi `pnpm install` et `plugin register` |
| `--dry-run` / `--json` | Valider et prévisualiser le plan et `result.nocobase` sans écrire, ou émettre du JSON lisible par machine |

Les portails générés démarrent à l'état non installé ; installez-les et activez-les dans **Paramètres système › Portails** après initialisation de la base de données. Consultez [Écrire votre premier portail](../portal/start/first-portal.md) et [Structure d'un portail](../portal/start/portal-structure.md).

## Commandes applicatives et CLI métier dédiée

- **Commandes applicatives (rubrique `app`) :** les fichiers placés sous `cli/commands/` correspondent directement à `pnpm nocobase app ...` (par exemple `cli/commands/orders/sync.ts` → `pnpm nocobase app orders sync`). Les plugins enregistrent leurs commandes sous leur propre rubrique (nom du package sans scope ni préfixe `app-plugin-`). Consultez [Commandes](../app/cli/app-commands.md) et [Extensions CLI](../plugins/extensions/cli.md).
- **CLI applicative dédiée (`nocobase.cli`) :** configurée dans `package.json` sous `nocobase.cli` et propulsée par `@nocobase/app-cli-client`, cette CLI autonome permet aux utilisateurs et aux agents de code externes de s'authentifier via l'autorisation d'appareil dans le navigateur et d'appeler les endpoints publiés par `GET /api/cli/manifest`. Utilisez `pnpm nocobase cli link` pour les tests locaux `pnpm exec <bin>` et `pnpm nocobase cli build --universal` (ou `--runner`) pour créer des archives distribuables. Consultez [Client CLI applicative](../app/cli/app-cli.md).

## Sortie JSON, codes de sortie et automatisation

Passez `--json` à toute commande prise en charge (ou définissez `NOCOBASE_CONTENT_TYPE=json` pour une session) afin de recevoir un unique document JSON sur stdout tandis que les journaux et la progression vont sur stderr :

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **Valeurs de `status` :** `success`, `success-noop` (prévisualisation ou rien à modifier), `partial-success` (inspectez `warnings` et les éléments restants) ou `failure` (inspectez `error.code`, `error.suggestions` et `error.details`).
- **Codes de sortie :** `0` en cas de succès, `1` en cas d'erreur d'exécution, `2` en cas d'utilisation invalide (comme `INVALID_USAGE`, `FORCE_REQUIRED` ou `CONFIG_SHADOWED`).
- **Diagnostics :** définissez `NOCOBASE_CLI_DEBUG=1` pour afficher les détails masqués d'erreurs sous-jacentes sur stderr lors d'un diagnostic d'échec. Inspectez `pnpm nocobase commands --json` pour vérifier quelles commandes prennent en charge `--json`, `--dry-run` et `--force` (les commandes relais `dev`, `build` et `start` n'émettent pas l'enveloppe JSON).

## Documentation associée

- Écrire des commandes applicatives personnalisées sous `cli/commands/` : [Écrire des commandes d'application](../app/cli/app-commands.md)
- Exposer vos API métier sous forme de CLI applicative dédiée : [CLI applicative](../app/cli/app-cli.md)
- Fournir des commandes CLI, hooks de build et hooks dev depuis un plugin : [Développer des plugins › Extensions CLI](../plugins/extensions/cli.md)
- Sections de configuration intégrées, variables d’environnement et codes `CONFIG_*` : [Référence de configuration](configuration.md)
