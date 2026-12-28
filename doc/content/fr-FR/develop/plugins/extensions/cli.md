---
title: Extensions CLI
metaDescription: "Construisez des plugins CLI NocoBase 3 autour de defineCliPlugin, en couvrant commands, devCommands, rootCommand, extendsTopic, les hooks de cycle de vie de build et de développement, les tests et l'empaquetage dans dist."
---

Un plugin expose ses capacités CLI via `./cli` à l'aide de **`defineCliPlugin()`**, enregistré explicitement par l'application hôte dans `cli/plugins.ts`. La CLI constitue une surface de composition indépendante aux côtés de `./client` et `./server` : aucun code client ni serveur n'est requis. Pour les commandes `app` propres à une application, consultez [Écrire des commandes d'application](../../app/cli/app-commands.md) ; cette page couvre **chaque champ de `defineCliPlugin()` et les contrats inter-paquets propres aux plugins**.

## Vue d'ensemble de `defineCliPlugin` et points de contribution

Importez statiquement les classes de commande dans `cli/index.ts` et transmettez-les à `defineCliPlugin()` (aucun fichier `cli/plugin.ts` séparé n'est nécessaire) :

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Commands for the Notice plugin.',
  topics: {
    artifact: 'Manage generated notice artifacts.',
  },
  commands: {
    preview: PreviewNotice,
  },
  devCommands: {
    'artifact:build': ArtifactBuild,
  },
  buildHooks: {
    afterServerBuild: [
      {
        label: 'Verify notice artifacts',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| Champ | Responsabilité |
| --- | --- |
| `packageName` | Nom de paquet avec scope obligatoire ; déduit le topic par défaut et identifie le paquet dans les erreurs de collision |
| `topic` / `extendsTopic` | Optionnels et mutuellement exclusifs : `topic` doit correspondre au nom déduit (ne peut pas le renommer) ; `extendsTopic` contribue des sous-commandes sous le topic d'un autre plugin |
| `description` / `topics` | Descriptions `--help` pour le topic principal et les sous-topics imbriqués (par exemple `artifact` pour `artifact:build`) ; les clés sans commande associée sont rejetées |
| `commands` / `devCommands` | `commands` s'exécute à la fois dans les sources et dans le `dist/` compilé ; `devCommands` s'exécute uniquement dans les dépôts sources et est omis de `dist/` ; les clés ne peuvent pas entrer en collision |
| `rootCommand` / `devRootCommand` | Gestionnaires mutuellement exclusifs invoqués directement par `pnpm nocobase <topic>` (les sous-commandes ont priorité ; privilégiez donc les options plutôt que les arguments positionnels) |
| `buildHooks` / `devHooks` | Tableaux de hooks rattachés à `pnpm build` (4 étapes) et `pnpm dev` (`beforeDev`) |

> [!NOTE]
> `pnpm nocobase --help` importe chaque `cli/index.ts` enregistré ainsi que ses classes de commande pour assembler l'arborescence. Limitez les imports de niveau supérieur à `@nocobase/app-cli`, `@oclif/core` et aux modules natifs de Node, et chargez dynamiquement les dépendances lourdes avec `await import()` à l'intérieur de `run()`.

## Écriture de commandes et contrat de sortie

### Étendre `AppCommand` et choisir la profondeur de démarrage

Les commandes de plugin étendent `AppCommand` depuis `@nocobase/app-cli` (qui fournit `--json` et l'enveloppe JSON unifiée ; ne redéclarez jamais `--json` et n'appelez jamais `this.exit()`, `this.logJson()`, `this.error()` ni `console.log()`) :

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Preview normalized notice text.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Notice text to preview.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text must be 1 to 200 characters.', {
        code: 'INVALID_TEXT',
        exit: 2,
      });
    }
    const result: NoticePreviewResult = { text, length: Array.from(text).length };
    this.log(`${result.text} (${result.length})`);
    return result;
  }
}
```

Choisissez la profondeur de démarrage d'application la plus légère nécessaire (ne démarrez jamais tous les providers simplement pour inspecter un fichier ou une configuration statique) :

| Besoin | API |
| --- | --- |
| Fichiers du répertoire de l'application uniquement | `this.rootDir` (aucun coût de chargement) |
| Configuration statique, environnement ou services du conteneur | `await this.withApp(async ({ app, env }) => ...)` ; appelez `app.registerProviders()` lorsque des services sont requis |
| Migrations, store de configuration ou cycle de vie complet | Appelez `await app.start()` à l'intérieur du callback de `withApp()` |

### Drapeaux de chemin, journalisation et erreurs

- **Utilisez `appPath()` pour les drapeaux de chemin** : `appPath({ description, default })` résout l'entrée utilisateur à partir du répertoire courant et les valeurs par défaut à partir de la racine de l'application, fournissant directement un chemin absolu à la commande au lieu d'utiliser `process.cwd()`.
- **Séparez les canaux de sortie** : utilisez `this.log()` pour la sortie humaine (supprimée sous `--json`), `return result` pour la sortie programmatique, `this.logToStderr()` pour la progression, `this.warn()` pour les avertissements et `throw new CommandError(message, { code, suggestions, details, exit })` pour les échecs (`exit: 2` en cas d'utilisation invalide ; utilisez `this.cliCommand(['db', 'apply'])` dans `suggestions` afin que les commandes s'adaptent entre les sources et `dist/`). Appelez `this.setStatus('success-noop')` lors des simulations (`--dry-run`) ou opérations sans effet.
- **Maintenez la conformité `isolatedDeclarations`** : annotez explicitement les types de `args`, `flags`, `examples` et du résultat afin que les déclarations `.d.ts` publiées soient générées sans erreur.

## Nommage de topic, `extendsTopic` et commandes de développement

### Topics déduits et `extendsTopic` inter-paquets

Les plugins partagent un espace de noms plat de topics de premier niveau :
- **Déduit automatiquement** : nom du paquet sans le scope ni le préfixe `app-plugin-` (ou sans le suffixe `-cli` pour les paquets hors plugin), par exemple `@nocobase/app-plugin-notice` → `notice`, `@nocobase/audit-cli` → `audit`. Deux paquets portant le même nom court sous des scopes différents entrent en collision et font échouer l'assemblage, et les topics réservés intégrés (`build`, `config`, `db`, `plugin`, etc.) ne peuvent pas être revendiqués.
- **Étendre le topic d'un autre plugin (`extendsTopic`)** : les plugins compagnons ou extensions commerciales (comme `@nocobase/app-plugin-approvals-pro` étendant `approvals`) déclarent `extendsTopic: 'approvals'` et omettent `topic`. Si le paquet est également découvert via `package.json#nocobase.cli.entry`, déclarez la valeur concordante `nocobase.cli.extendsTopic: "approvals"` dans `package.json`. Si le plugin cible est absent, la CLI émet un avertissement et ignore l'extension ; des sous-commandes en double font échouer l'assemblage.

### `commands`, `devCommands` et `rootCommand`

- **`commands`** : disponibles à la fois dans les dépôts sources (`pnpm nocobase <topic> <cmd>`) et dans le `dist/` compilé (`node dist/cli/index.js <topic> <cmd>`) ; utilisez deux-points pour les commandes imbriquées (`'artifact:build'` → `nocobase notice artifact build`).
- **`devCommands` / `devRootCommand`** : disponibles uniquement dans les dépôts sources (génération de code, contrôles sur les sources) et retirées de `dist/` afin que les builds de production restent exempts d'outils de développement.
- Les plugins ne fournissant que des hooks sans commandes sont pris en charge ; ne déclarer ni commandes ni hooks journalise un avertissement.

## Hooks de cycle de vie de build et de développement

Attachez des commandes à `pnpm build` via `buildHooks` et à `pnpm dev` via `devHooks` :

| Table de hooks | Étape | Moment d'exécution |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | Immédiatement **après** la suppression de `dist/` (les fichiers écrits ici survivent au build) |
| `buildHooks` | `afterClientBuild` | Après la fin du build de `dist/client` |
| `buildHooks` | `afterServerBuild` | Après la fin du build de `dist/server` |
| `buildHooks` | `afterBuild` | Juste avant la fin de `pnpm build` |
| `devHooks` | `beforeDev` | Avant que `pnpm dev` ne lance les watchers concurrents client et serveur (aucune étape `after*`, car `dev` tourne indéfiniment) |

Chaque hook a la forme `{ command: readonly string[], label?: string }`. Les commandes sont lancées directement sous forme de tableaux d'arguments **sans shell** : n'utilisez jamais `&&`, de pipes, de redirections ni de préfixes `FOO=1` ; déclarez plusieurs hooks pour des étapes séquentielles. Tout code de sortie non nul interrompt l'exécution du build ou de `dev`.

## Exports, tests et enregistrement

Appariez les exports `./cli` source et compilé dans `package.json`, en déclarant `@nocobase/app-cli` et `@oclif/core` dans `peerDependencies` (et `@nocobase/app-testing` dans `devDependencies`).

Dans `tests/cli/`, utilisez `bindAppCommand()` et `runAppCommand()` depuis `@nocobase/app-testing/cli` (ou `createTestAppConfig()` + `bindTestAppCommand()` pour tester contre une véritable application fixture ; exécutez les tests de commande séquentiellement car stdio est capturé) :

```ts
import { bindAppCommand, runAppCommand } from '@nocobase/app-testing/cli';
import { describe, expect, it } from 'vitest';

import cliPlugin from '../../cli/index.js';
import PreviewNotice from '../../cli/preview.js';

const Bound = bindAppCommand(PreviewNotice, {
  id: `${cliPlugin.topic}:preview`,
  rootDir: import.meta.dirname,
});

describe('notice preview', () => {
  it('returns structured JSON on success and exit 2 on invalid input', async () => {
    const ok = await runAppCommand(Bound, ['--text', ' Hello ', '--json']);
    expect(ok.exitCode ?? 0).toBe(0);
    expect(ok.json()).toMatchObject({
      ok: true,
      command: 'notice preview',
      result: { text: 'Hello', length: 5 },
    });

    const bad = await runAppCommand(Bound, ['--text', ' ', '--json']);
    expect(bad.exitCode).toBe(2);
    expect(bad.json()).toMatchObject({ ok: false, error: { code: 'INVALID_TEXT' } });
  });
});
```

Enregistrez le plugin à la racine de l'application et vérifiez l'exécution à la fois depuis les sources et depuis le `dist/` compilé :

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## Documentation associée

- Commandes `app` propres à une application : [Écrire des commandes d'application](../../app/cli/app-commands.md)
- Référence de la CLI intégrée et de l'enveloppe JSON : [Référence CLI](../../reference/cli.md)
- Structure et tests : [Structure d'un plugin](../start/plugin-structure.md), [Tests de plugin](../delivery/testing.md)
