---
title: Extensions CLI
metaDescription: "Ajoutez des commandes et des hooks CLI à la demande dans un paquet de portail NocoBase 3 : dérivation du topic app-portal-*, écriture de AppCommand, vérifications d'installation du portail, exports ./cli appariés et enregistrement par nom complet de paquet."
---

Puisque `isPluginPackageName` accepte à la fois les noms de paquets `app-plugin-*` et `app-portal-*`, les paquets de portails prennent nativement en charge les extensions CLI NocoBase 3. Le modèle `minimal` généré par `@nocobase/create-portal` omet `cli/` par défaut : ajoutez-le à la demande lorsqu'un portail nécessite des commandes d'inspection, des tâches de synchronisation ou des hooks de build et de développement.

Cette page se concentre sur les contrats propres aux portails : nommage du topic, sûreté à l'exécution et enregistrement dans l'hôte. Pour `devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks` et le contrat de sortie complet de `AppCommand`, consultez [Extensions CLI](../../plugins/extensions/cli.md). Pour les commandes `app` propres à l'application, consultez [Écrire des commandes applicatives](../../app/cli/app-commands.md).

## Topic par défaut et point d'entrée `cli/index.ts`

`pluginTopicFor()` dérive le topic CLI par défaut d'un portail en retirant à la fois le scope npm et le préfixe `app-portal-` :

- `@nocobase/app-portal-inventory` se monte sous le topic `inventory`, exposant ses sous-commandes sous la forme `pnpm nocobase inventory <command>`.
- Le topic dérivé est lié au nom du paquet : `topic` ne peut pas le renommer, et les topics réservés intégrés (`build`, `config`, `db`, `plugin` et noms similaires) ne peuvent pas être revendiqués.
- `commands` est un objet indexé par nom de sous-commande (jamais un tableau). Utilisez les deux-points pour les sous-commandes imbriquées (par exemple, `'stock:sync'` devient `pnpm nocobase inventory stock sync`).

Créez `cli/index.ts` dans le paquet de portail et exportez la définition `defineCliPlugin()` par défaut :

```ts
// packages/app-portal-inventory/cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import InventoryStatus from './status.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-portal-inventory',
  description: 'Commandes du portail Inventory.',
  commands: {
    status: InventoryStatus,
  },
});

export default cliPlugin;
```

> [!NOTE]
> `pnpm nocobase --help` importe chaque `cli/index.ts` et chaque classe de commande enregistrée lors de la construction de l'arbre des commandes. Limitez les imports de niveau supérieur à `@nocobase/app-cli`, `@oclif/core` et aux modules natifs de Node, et chargez dynamiquement les modules serveur ou base de données plus lourds dans `run()` avec `await import()`.

## Rédiger des commandes de portail et vérifier l'installation

### Commande d'inspection légère étendant `AppCommand`

Les commandes de portail étendent `AppCommand` depuis `@nocobase/app-cli`, héritant ainsi du drapeau intégré `--json` et de l'enveloppe JSON unifiée. Annotez explicitement `examples`, `flags` et l'interface de retour dans `cli/status.ts` afin que `isolatedDeclarations` émette des fichiers `.d.ts` propres :

```ts
// packages/app-portal-inventory/cli/status.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface InventoryStatusResult {
  readonly portalId: string;
  readonly installed: boolean;
  readonly enabled: boolean;
  readonly status: string;
  readonly unavailableReason: string | null;
}

export default class InventoryStatus extends AppCommand {
  static override summary =
    "Inspecter l'installation et la disponibilité du portail Inventory.";
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> --require-enabled',
  ];
  static override flags: { 'require-enabled': Interfaces.BooleanFlag<boolean> } = {
    'require-enabled': Flags.boolean({
      description:
        "Échouer lorsque le portail n'est pas installé ou est actuellement désactivé.",
      default: false,
    }),
  };

  public async run(): Promise<InventoryStatusResult> {
    const { flags } = await this.parse(InventoryStatus);

    return this.withApp(async ({ app }) => {
      await app.start();

      // Charger dynamiquement les modules serveur dans run() pour garder --help rapide
      const [{ portalCenterServiceToken }, { PORTAL_ID }] = await Promise.all([
        import('@nocobase/app-plugin-multi-portal/server'),
        import('../server/access.js'),
      ]);

      const portals = app.container.resolve(portalCenterServiceToken);
      const installation = await portals.installation(PORTAL_ID);
      const unavailableReason = (await portals.unavailable(PORTAL_ID)) ?? null;
      const enabled = installation.enabled !== false;

      if (flags['require-enabled'] && (!installation.installed || !enabled || unavailableReason)) {
        throw new CommandError(
          `Portal ${PORTAL_ID} is not ready (${unavailableReason ?? 'unavailable'}).`,
          {
            code: 'PORTAL_UNAVAILABLE',
            suggestions: [
              'Installez et activez le portail dans System settings > Portals avant de lancer cette commande.',
            ],
          },
        );
      }

      const result: InventoryStatusResult = {
        portalId: PORTAL_ID,
        installed: installation.installed,
        enabled,
        status: installation.status ?? (installation.installed ? 'installed' : 'uninstalled'),
        unavailableReason,
      };

      this.log(
        `${result.portalId}: status=${result.status}, enabled=${String(result.enabled)}`,
      );
      return result;
    });
  }
}
```

### Règles de sûreté à l'exécution des portails

Contrairement aux plugins standards qui s'exécutent dès qu'ils sont enregistrés, les portails disposent d'un cycle de vie indépendant d'installation et d'activation (voir [Cycle de vie et intégration hôte](../lifecycle-and-host.md)). Lorsque vous écrivez des commandes CLI manipulant les tables ou les données métier d'un portail, appliquez trois règles :

- **Ne supposez jamais que le portail est installé sur chaque base de données** : vérifiez l'état du portail via `portalCenterServiceToken` avant d'interroger ses tables. Les commandes de diagnostic en lecture seule peuvent inspecter `portals.installation(PORTAL_ID)` (en gardant à l'esprit que `MODULE_NOT_INITIALIZED` est levée si le seed d'installation n'a pas encore été exécuté). Les commandes de maintenance ou de données doivent appeler `await portals.requireInstalled(PORTAL_ID)` et vérifier `installation.enabled !== false` (ou `await portals.unavailable(PORTAL_ID)`), en levant une `CommandError` explicite plutôt que d'interroger des tables qui n'ont peut-être pas été migrées.
- **Choisissez le niveau de démarrage le plus léger** : utilisez `this.rootDir` pour les tâches sur fichiers uniquement (coût de démarrage nul), `withApp()` sans `app.start()` pour l'inspection statique de la configuration, et `await app.start()` uniquement lorsque vous avez besoin de l'état d'installation du portail, d'un accès base de données ou du magasin de configuration runtime.
- **Respectez le contrat de sortie `AppCommand`** : ne redéclarez jamais `--json`, et n'appelez jamais `this.exit()`, `this.logJson()`, `this.error()` ni `console.log()`. Affichez le texte destiné aux humains avec `this.log()` et retournez les données structurées depuis `run()`.

## Exports, enregistrement dans l'hôte et vérification

### Déclarer les exports `./cli` appariés et `peerDependencies`

Ajoutez `"./cli"` à la fois dans `exports` et `publishConfig.exports` du `package.json` du portail, et déclarez `@nocobase/app-cli` et `@oclif/core` dans `peerDependencies` :

```json
{
  "exports": {
    "./cli": {
      "types": "./cli/index.ts",
      "import": "./cli/index.ts"
    }
  },
  "publishConfig": {
    "exports": {
      "./cli": {
        "types": "./dist/cli/index.d.ts",
        "import": "./dist/cli/index.js"
      }
    }
  },
  "peerDependencies": {
    "@nocobase/app-cli": "workspace:^",
    "@oclif/core": "^4.0.0"
  }
}
```

Pour un portail de workspace local à une application, gardez les plages de dépendances alignées sur l'application hôte (comme `workspace:*` pour les paquets locaux du workspace) et ne copiez pas d'entrées `catalog:` issues du monorepo source NocoBase.

### Enregistrer dans `cli/plugins.ts` de l'hôte avec le nom complet du paquet

> [!IMPORTANT]
> Passez toujours le **nom complet avec scope du paquet** (par exemple `@nocobase/app-portal-inventory`) lors de l'exécution de `plugin register` ou `plugin unregister` sur un paquet de portail. Les noms courts comme `inventory` se développent en `@nocobase/app-plugin-inventory` et ne correspondent pas à `app-portal-*`.

Enregistrez le portail depuis la racine de l'application hôte pour ajouter `@nocobase/app-portal-inventory/cli` à `cli/plugins.ts`, puis vérifiez l'exécution en mode source comme depuis `dist/` compilé :

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase inventory status --json
pnpm build && node dist/cli/index.js inventory status --json
```

Pour retirer l'enregistrement CLI de l'application hôte, passez également le nom complet avec scope : `pnpm nocobase plugin unregister @nocobase/app-portal-inventory`.

## Documentation associée

- Capacités CLI complètes des plugins (`devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks`) : [Développer des plugins › Extensions CLI](../../plugins/extensions/cli.md)
- Tests des commandes CLI de portail (`bindAppCommand` et `runAppCommand`) et vérifications : [Tests](../delivery/testing.md)
- Commandes CLI intégrées et référence de l'enveloppe JSON : [Référence CLI](../../reference/cli.md)
- Organisation des paquets de portails, exports appariés et limites de dépendances : [Structure d'un portail](../start/portal-structure.md)
