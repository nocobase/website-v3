---
title: Écrire des commandes d'application
metaDescription: "Écrivez des commandes AppCommand découvertes automatiquement sous cli/commands/, enregistrez les contributions CLI des plugins dans cli/plugins.ts, respectez l'enveloppe JSON et les gardes d'exécution, et vérifiez les commandes compilées dans dist/cli/index.js."
---

Les applications NocoBase 3 exécutent les opérations locales de maintenance, de diagnostic, de migration de base de données et d'export via `pnpm nocobase <topic> <command>`. Vous pouvez ajouter des commandes propres à l'application sous `cli/commands/`, activer les contributions CLI de plugins dans `cli/plugins.ts` et exécuter les commandes runtime de production depuis `node dist/cli/index.js` après le build.

Invoquez toujours `pnpm nocobase ...` plutôt qu'un binaire global `nocobase` afin que pnpm résolve la version de `@nocobase/app-cli` propre à l'application. Seuls `pnpm dev`, `pnpm build`, `pnpm start` et les scripts qualité (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`) résident dans les scripts du `package.json` racine ; toute autre commande d'exploitation ou de développement passe par `pnpm nocobase`.

Cette page s'adresse aux développeurs et opérateurs disposant d'un accès au répertoire et à la configuration de l'application. Pour distribuer une CLI autonome à votre marque dialoguant avec une application en cours d'exécution via HTTP, voir [CLI applicative](app-cli.md). Pour créer et publier le point d'entrée `./cli` d'un plugin, voir [Extensions CLI](../../plugins/extensions/cli.md).

## Taxonomie des commandes et règles de découverte

À l'exécution de `pnpm nocobase`, la CLI assemble les commandes depuis quatre sources : les sujets intégrés, les paquets CLI autonomes, les CLI de plugins enregistrées dans `cli/plugins.ts` et les commandes d'application découvertes sous `cli/commands/`.

### Découverte automatique et règles de nommage sous cli/commands

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # Préfixe tiret bas : ignoré lors de la découverte
└── plugins.ts              # Point d'enregistrement des CLI de plugins
```

Chaque fichier sous `cli/commands/` qui exporte par défaut une sous-classe d'`AppCommand` est automatiquement enregistré sous le sujet `app` d'après son chemin relatif, sans fichier d'index manuel (par exemple, `cli/commands/sync-orders.ts` devient `pnpm nocobase app sync-orders`, et `cli/commands/statuses/export.ts` devient `pnpm nocobase app statuses export`).

Respectez ces règles d'organisation et d'empaquetage :

- **Pas de réduction d'`index.ts`** : `cli/commands/orders/index.ts` est enregistré en tant que `pnpm nocobase app orders index`, et non `pnpm nocobase app orders`. Pour exposer `app orders`, nommez le fichier `cli/commands/orders.ts`.
- **Chemins utilitaires ignorés** : les fichiers ou répertoires préfixés par `_` ou `.`, ainsi que tout répertoire nommé `lib`, sont ignorés par le scanner afin que les modules utilitaires puissent cohabiter avec les commandes.
- **Évitez les noms de répertoires de build réservés** : ne nommez pas de sous-répertoires sous `cli/commands/` `dist`, `build`, `coverage` ou `generated`, car les règles Git, de formatage et de build les ignorent.
- **Gardez les imports de premier niveau légers** : les modules de commandes sont importés lors de la découverte `--help` et `pnpm nocobase commands --json`. Limitez les imports de premier niveau à `@nocobase/app-cli`, `@oclif/core` et aux modules natifs de Node ; chargez les dépendances runtime lourdes dynamiquement dans `run()` via `await import(...)`, et n'ouvrez jamais de connexion à la base de données au chargement du module.
- **Déclarez les dépendances runtime dans `dependencies`** : chaque fichier sous `cli/commands/` est compilé dans `dist/cli/` et livré avec le bundle de production ; ses imports runtime doivent donc être déclarés dans les `dependencies` du `package.json` racine. Les scripts réservés aux sources ont leur place dans `scripts/` ou dans les `devCommands` d'un plugin.

### Commandes intégrées et commandes réservées au développement dans dist/cli/index.js

En développement (`pnpm nocobase`), tous les sujets intégrés sont disponibles. Dans le point d'entrée de production compilé (`node dist/cli/index.js`), seuls les sujets d'exécution sont conservés tandis que les sujets réservés au développement sont retirés :

| Niveau | Sujets intégrés | Contributions de plugins |
| --- | --- | --- |
| **Inclus dans `dist/cli/index.js`** | `backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, plus toutes les commandes `app` | `commands` et `rootCommand` des plugins |
| **Développement uniquement (exclus du build)** | `authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start` | `devCommands` et `devRootCommand` des plugins |

Exécutez `pnpm nocobase commands --json` en développement — ou `node dist/cli/index.js commands --json` sur un build de production — pour inspecter le catalogue exact des commandes, options et sources. Voir [Référence CLI](../../reference/cli.md) pour les sujets intégrés.

## Écrire des commandes d'application AppCommand

Les commandes d'application étendent `AppCommand` de `@nocobase/app-cli`, bâti sur `@oclif/core` avec résolution de la racine applicative, cycle de vie géré par `withApp()`, enveloppe `--json` standardisée et erreurs structurées.

### Arguments, options, withApp et contrat JSON

La commande suivante dans `cli/commands/orders/summary.ts` expose `pnpm nocobase app orders summary` :

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Exporte le nombre de commandes commerciales regroupées par statut.';

  static override flags = {
    status: Flags.string({
      description: 'Filtrer les commandes par statut.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: "Écrire le résumé JSON dans un fichier relatif à la racine de l'application.",
    }),
  };

  override async run() {
    const { flags } = await this.parse(OrdersSummaryCommand);

    const summary = await this.withApp(async ({ app }) => {
      const db = app.container.resolve(databaseManagerToken);
      const repo = db.repository('orders');
      const total = await repo.count(flags.status ? { filter: { status: flags.status } } : {});
      return {
        status: flags.status ?? 'all',
        total,
      };
    });

    if (summary.total === 0) {
      this.setStatus('success-noop');
      this.warn("Aucune commande correspondante n'a été trouvée.");
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Commandes (${summary.status}) : ${summary.total}`);
      this.log(`Exécutez ${this.cliCommand(['orders', 'summary', '--json'])} pour obtenir une sortie structurée.`);
    }

    return summary;
  }
}
```

Fonctionnalités clés d'`AppCommand` illustrées ci-dessus :

- **`enableJsonFlag = true` par défaut** : chaque commande accepte `--json`, ou peut basculer globalement via `NOCOBASE_CONTENT_TYPE=json`. En mode JSON, `AppCommand` encapsule la valeur retournée par `run()` dans l'enveloppe de version de schéma 1 (`COMMAND_JSON_SCHEMA_VERSION = 1`) sur `stdout` et envoie les messages `warn()` sur `stderr` :

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`** : instancie l'application serveur avec la configuration résolue et l'arrête de façon fiable dès que le callback se termine ou lève une exception, libérant les connexions base de données et les descripteurs. Évitez d'ouvrir le runtime en dehors de `withApp()` : si une commande laisse un runtime ouvert, l'exécuteur CLI émet un avertissement sur `stderr` et le ferme automatiquement avant de quitter. Dans le callback, choisissez parmi trois profondeurs de démarrage pour lire la configuration (voir [Serveur > Configuration](../server/configuration.md)) :
  - **Configuration statique uniquement (le plus rapide, sans connexion BDD)** : appelez directement `app.config.get(...)` pour `defaults` + `config.yml` + `env` (exclut les surcharges `store` en base) ;
  - **Services enregistrés sans démarrage de cycle de vie** : appelez d'abord `app.registerProviders()` (le `store` base de données n'est toujours pas raccordé) ;
  - **Configuration et services d'exécution complets** : appelez d'abord `await app.start()` pour charger les migrations, les surcharges `store` au runtime et l'ensemble des services démarrés.
- **Utilitaire de drapeau `appPath()`** : résout les chemins de fichiers relativement à `this.rootDir` de façon cohérente, que la commande soit appelée depuis un sous-répertoire ou depuis `dist/cli/index.js`.
- **`cliCommand(args)`** : formate des commandes de suivi prêtes à copier selon le point d'entrée actif (`pnpm nocobase ...` en développement, `node dist/cli/index.js ...` dans les builds de production).

### Statut de sortie, CommandError et gardes d'exécution

Utilisez `setStatus()` et `CommandError` afin que les scripts et tâches CI distinguent proprement les no-ops, les réussites partielles et les erreurs exploitables :

- **`setStatus(status)`** : accepte `'success'` (par défaut), `'success-noop'` ou `'partial-success'`, enregistré dans le champ `status` de l'enveloppe JSON.
- **`CommandError`** : transporte un `code` stable lisible par machine, un `message` destiné à l'humain, un `exitCode` optionnel (`1` par défaut), `details` et `suggestions`. En mode `--json`, elle est sérialisée sous la forme `{ ok: false, command, error: { code, message, details, suggestions }, warnings }`. Définissez `NOCOBASE_CLI_DEBUG=1` pour afficher la chaîne des causes sous-jacentes et la pile d'appels :

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'Aucune commande ne correspond au filtre de statut fourni.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Exécuter sans filtre de statut' }],
});
```

- **Gardes stricts au runtime et au lint** :
  - Appeler `this.exit()` ou `this.logJson()` dans un `AppCommand` lève une erreur d'exécution afin d'empêcher tout contournement de l'enveloppe JSON ou toute fuite de connexions ouvertes. Levez `CommandError` pour interrompre l'exécution et retournez un objet simple pour la sortie structurée.
  - Protégez les sorties lisibles par l'humain derrière `if (!this.jsonEnabled())` et envoyez les diagnostics via `this.logToStderr()` ou `this.warn()`. Les règles ESLint de `@nocobase/dev-config` interdisent également les écritures brutes sur `process.stdout` et les appels à `process.exit()` dans `cli/`.

## Enregistrer des CLI de plugins dans une application

Les plugins peuvent contribuer des commandes de maintenance, des commandes de développement et des hooks de cycle de vie via leur export de sous-chemin `./cli`.

### Configurer cli/plugins.ts et étendre des sujets existants

`cli/plugins.ts` est le fichier d'enregistrement explicite des CLI de plugins. Le modèle par défaut n'enregistre que `@nocobase/app-plugin-agents/cli` (n'importez pas `@nocobase/app-plugin-foundation/cli`, qui n'existe pas) :

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

Les plugins intégrés exportant `./cli` dans les éditions open source et commerciales comprennent :

- **Community** : `@nocobase/app-plugin-agents/cli`, `@nocobase/app-plugin-approvals/cli`, `@nocobase/app-plugin-demo-mode/cli`, `@nocobase/app-plugin-scheduler/cli`.
- **Commercial** : `@nocobase/app-plugin-approvals-pro/cli` (utilise `extendsTopic` pour étendre le sujet `approvals`), `@nocobase/app-plugin-snowflake-worker/cli` (sujet Enterprise d'administration `snowflake-worker`).

Lorsqu'il est défini avec `defineCliPlugin()`, un plugin dérive son sujet par défaut via `pluginTopicFor(packageName)` (par exemple, `@nocobase/app-plugin-scheduler` devient `scheduler`), peut étendre un sujet existant via `extendsTopic`, peut déclarer un `rootCommand` ou un `devRootCommand` par défaut et sépare les `commands` de production des `devCommands` réservées au développement.

Pour activer la CLI d'un plugin personnalisé tel que `@nocobase/app-plugin-orders-cli`, importez son export par défaut dans `cli/plugins.ts` et ajoutez-le dans `defineCliPlugins([...])`. Ses `commands` sont automatiquement compilées et répertoriées dans `dist/cli/plugins.json` lors de `pnpm build`.

### Paquets CLI autonomes et hooks de build ou de développement

Au-delà de `cli/plugins.ts`, `@nocobase/app-cli` prend en charge deux points d'extension supplémentaires :

- **Paquets CLI autonomes découverts automatiquement** : les paquets dédiés `@nocobase/*-cli` listés dans les dépendances de l'application peuvent être découverts automatiquement à partir des métadonnées de paquet sans enregistrement manuel.
- **Hooks de cycle de vie de build et de développement** : une définition CLI de plugin peut déclarer `buildHooks` (`beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild`) et `devHooks` (`beforeDev`). Par exemple, `@nocobase/app-plugin-agents/cli` se branche sur `afterServerBuild` pour compiler les artefacts distribuables de la CLI universelle pendant `pnpm build`. Voir [Build](../build.md) et [Extensions CLI](../../plugins/extensions/cli.md).

## Tests unitaires et vérification des commandes

Placez les tests unitaires des commandes sous `tests/cli/` à l'aide de `createTestAppConfig()`, `bindTestAppCommand()` et `runAppCommand()` depuis `@nocobase/app-testing/cli`. Ces utilitaires configurent automatiquement un fichier de configuration isolé, un répertoire de stockage et un flux de journaux `stderr` :

```ts
// tests/cli/orders-summary.test.ts
import {
  bindTestAppCommand,
  createTestAppConfig,
  runAppCommand,
} from '@nocobase/app-testing/cli';
import { afterEach, describe, expect, it } from 'vitest';
import OrdersSummaryCommand from '../../cli/commands/orders/summary.js';

describe('app orders summary', () => {
  const cleanups: Array<() => Promise<void>> = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      await cleanups.pop()?.();
    }
  });

  it('renvoie un résumé JSON structuré sur une base de données isolée', async () => {
    const config = await createTestAppConfig({ rootDir: process.cwd() });
    cleanups.push(config.cleanup);

    const Command = bindTestAppCommand(OrdersSummaryCommand, { config });
    const result = await runAppCommand(Command, ['--json']);

    expect(result.exitCode).toBe(0);
    const envelope = JSON.parse(result.stdout);
    expect(envelope.ok).toBe(true);
    expect(envelope.status).toBe('success-noop');
    expect(envelope.result).toEqual({ status: 'all', total: 0 });
  });
});
```

Vérifiez aussi bien l'exécution en développement que le bundle de production compilé avant de committer :

```bash
pnpm nocobase commands --json                  # Confirmer la découverte sous le sujet app
pnpm nocobase app orders summary --json        # Vérifier l'exécution dev et l'enveloppe JSON
pnpm test tests/cli/orders-summary.test.ts     # Exécuter les tests unitaires
pnpm build && node dist/cli/index.js app orders summary --json  # Vérifier l'artefact CLI compilé
```

Voir [Tests](../testing.md) pour davantage d'utilitaires de test.

## Documentation associée

- Générer une CLI dédiée aux utilisateurs finaux depuis vos endpoints OpenAPI : [CLI applicative](app-cli.md)
- Liste complète des commandes `pnpm nocobase` et contrat d’enveloppe `--json` : [Référence CLI](../../reference/cli.md)
- Étendre les thèmes CLI, commandes dev et hooks de build depuis un plugin : [Développer des plugins › Extensions CLI](../../plugins/extensions/cli.md)
- Environnements de test isolés pour CLI, serveur et base de données : [Tests](../testing.md)
