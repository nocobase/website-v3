---
title: CLI-Erweiterungen
metaDescription: "Ergänzen Sie ein NocoBase-3-Portal-Paket bei Bedarf um CLI-Befehle und Hooks: Topic-Ableitung aus app-portal-*, Erstellen von AppCommand-Klassen, Portal-Installationsprüfungen, gepaarte ./cli-Exporte und Registrierung mit vollständigem Paketnamen."
---

Da `isPluginPackageName` sowohl `app-plugin-*`- als auch `app-portal-*`-Paketnamen akzeptiert, unterstützen Portal-Pakete CLI-Erweiterungen von NocoBase 3 von Haus aus. Die von `@nocobase/create-portal` generierte Vorlage `minimal` lässt `cli/` standardmäßig weg; ergänzen Sie den Ordner bei Bedarf, wenn ein Portal Diagnosebefehle, Synchronisationsaufgaben oder Build- und Dev-Hooks benötigt.

Diese Seite konzentriert sich auf portalspezifische Verträge für Topic-Benennung, Laufzeitsicherheit und Host-Registrierung. Details zu `devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks` und dem vollständigen Ausgabevertrag von `AppCommand` finden Sie unter [CLI-Erweiterungen](../../plugins/extensions/cli.md). App-eigene `app`-Befehle beschreibt [App-Befehle schreiben](../../app/cli/app-commands.md).

## Standard-Topic und Einstiegspunkt `cli/index.ts`

`pluginTopicFor()` leitet das Standard-CLI-Topic eines Portals ab, indem sowohl der npm-Scope als auch das Präfix `app-portal-` entfernt werden:

- `@nocobase/app-portal-inventory` wird unter dem Topic `inventory` eingehängt und stellt Unterbefehle als `pnpm nocobase inventory <command>` bereit.
- Das abgeleitete Topic ist fest an den Paketnamen gebunden: `topic` kann es nicht umbenennen, und integrierte reservierte Topics (`build`, `config`, `db`, `plugin` und ähnliche Namen) können nicht beansprucht werden.
- `commands` ist ein Objekt mit dem Namen des Unterbefehls als Schlüssel (niemals ein Array). Verwenden Sie Doppelpunkte für verschachtelte Unterbefehle (beispielsweise wird `'stock:sync'` zu `pnpm nocobase inventory stock sync`).

Erstellen Sie `cli/index.ts` im Portal-Paket und exportieren Sie die Definition aus `defineCliPlugin()` als Default-Export:

```ts
// packages/app-portal-inventory/cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';
import InventoryStatus from './status.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-portal-inventory',
  description: 'Befehle für das Inventory-Portal.',
  commands: {
    status: InventoryStatus,
  },
});

export default cliPlugin;
```

> [!NOTE]
> `pnpm nocobase --help` importiert jede registrierte `cli/index.ts` und jede Befehlsklasse, um den Befehlsbaum aufzubauen. Beschränken Sie Top-Level-Importe daher auf `@nocobase/app-cli`, `@oclif/core` und Node-Standardmodule und laden Sie schwerere Server- oder Datenbankmodule verzögert in `run()` per `await import()`.

## Portal-Befehle schreiben und Installationsprüfungen einbauen

### Leichtgewichtiger Inspektionsbefehl auf Basis von `AppCommand`

Portal-Befehle erben von `AppCommand` aus `@nocobase/app-cli` und übernehmen damit automatisch das integrierte Flag `--json` sowie den einheitlichen JSON-Envelope. Annotieren Sie `examples`, `flags` und das Rückgabe-Interface in `cli/status.ts` explizit, damit `isolatedDeclarations` saubere `.d.ts`-Dateien erzeugt:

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
    'Installations- und Verfügbarkeitsstatus des Inventory-Portals prüfen.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --json',
    '<%= config.bin %> <%= command.id %> --require-enabled',
  ];
  static override flags: { 'require-enabled': Interfaces.BooleanFlag<boolean> } = {
    'require-enabled': Flags.boolean({
      description:
        'Fehlschlagen, wenn das Portal nicht installiert oder derzeit deaktiviert ist.',
      default: false,
    }),
  };

  public async run(): Promise<InventoryStatusResult> {
    const { flags } = await this.parse(InventoryStatus);

    return this.withApp(async ({ app }) => {
      await app.start();

      // Server-Module verzögert in run() laden, damit --help schnell bleibt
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
          `Portal ${PORTAL_ID} ist nicht bereit (${unavailableReason ?? 'unavailable'}).`,
          {
            code: 'PORTAL_UNAVAILABLE',
            suggestions: [
              'Installieren und aktivieren Sie das Portal unter System settings > Portals, bevor Sie diesen Befehl ausführen.',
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

### Sicherheitsregeln für die Portal-Laufzeit

Anders als Standard-Plugins, die immer aktiv sind, sobald sie registriert wurden, besitzen Portale einen eigenständigen Installations- und Aktivierungslebenszyklus (siehe [Lebenszyklus und Host](../lifecycle-and-host.md)). Befolgen Sie drei Regeln, wenn CLI-Befehle auf Portaltabellen oder Geschäftsdaten zugreifen:

- **Gehen Sie niemals davon aus, dass das Portal in jeder Datenbank installiert ist**: Prüfen Sie den Portalstatus über `portalCenterServiceToken`, bevor Sie Portaltabellen abfragen. Schreibgeschützte Diagnosebefehle können `portals.installation(PORTAL_ID)` prüfen (beachten Sie, dass `MODULE_NOT_INITIALIZED` geworfen wird, falls der Installations-Seed noch nicht gelaufen ist). Wartungs- oder Datenbefehle müssen `await portals.requireInstalled(PORTAL_ID)` aufrufen sowie `installation.enabled !== false` (oder `await portals.unavailable(PORTAL_ID)`) prüfen und einen klaren `CommandError` werfen, anstatt Tabellen abzufragen, die möglicherweise noch gar nicht migriert wurden.
- **Wählen Sie die leichtgewichtigste Starttiefe**: Verwenden Sie `this.rootDir` für reine Dateiaufgaben (null Startkosten), `withApp()` ohne `app.start()` für statische Konfigurationsprüfungen und `await app.start()` nur dann, wenn Sie Portal-Installationsstatus, Datenbankzugriff oder den Laufzeit-Konfigurationsspeicher benötigen.
- **Halten Sie den `AppCommand`-Ausgabevertrag ein**: Deklarieren Sie `--json` niemals erneut und rufen Sie weder `this.exit()`, `this.logJson()`, `this.error()` noch `console.log()` auf. Geben Sie menschenlesbaren Text mit `this.log()` aus und liefern Sie strukturierte Daten aus `run()` zurück.

## Exporte, Host-Registrierung und Überprüfung

### Gepaarte `./cli`-Exporte und `peerDependencies` deklarieren

Fügen Sie `"./cli"` sowohl zu `exports` als auch zu `publishConfig.exports` in der `package.json` des Portals hinzu und deklarieren Sie `@nocobase/app-cli` und `@oclif/core` unter `peerDependencies`:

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

Halten Sie bei einem App-lokalen Workspace-Portal die Workspace-Abhängigkeitsbereiche an der Host-Anwendung ausgerichtet (wie `workspace:*` für lokale Workspace-Pakete) und kopieren Sie keine `catalog:`-Einträge aus dem NocoBase-Quell-Monorepo.

### In `cli/plugins.ts` des Hosts mit vollständigem Paketnamen registrieren

> [!IMPORTANT]
> Übergeben Sie bei `plugin register` oder `plugin unregister` für ein Portal-Paket immer den **vollständigen Paketnamen mit Scope** (zum Beispiel `@nocobase/app-portal-inventory`). Kurznamen wie `inventory` werden zu `@nocobase/app-plugin-inventory` erweitert und passen nicht auf `app-portal-*`.

Registrieren Sie das Portal im Stammverzeichnis der Host-App, um `@nocobase/app-portal-inventory/cli` in `cli/plugins.ts` einzutragen, und prüfen Sie anschließend sowohl die Quellcode- als auch die gebaute `dist/`-Ausführung:

```bash
pnpm --filter @nocobase/app-portal-inventory check
pnpm nocobase plugin register @nocobase/app-portal-inventory --no-install
pnpm nocobase inventory status --json
pnpm build && node dist/cli/index.js inventory status --json
```

Um die CLI-Registrierung wieder aus der Host-App zu entfernen, übergeben Sie ebenfalls den vollständigen Paketnamen mit Scope: `pnpm nocobase plugin unregister @nocobase/app-portal-inventory`.

## Weiterführende Dokumentation

- Vollständige Plugin-CLI-Funktionen (`devCommands`, `rootCommand`, `extendsTopic`, `buildHooks`, `devHooks`): [Plugins entwickeln › CLI-Erweiterungen](../../plugins/extensions/cli.md)
- Testen von Portal-CLI-Befehlen (`bindAppCommand` und `runAppCommand`) und Verifizierung: [Testen](../delivery/testing.md)
- Integrierte CLI-Befehle und JSON-Envelope-Referenz: [CLI-Referenz](../../reference/cli.md)
- Paketaufbau, gepaarte Exporte und Abhängigkeitsgrenzen eines Portals: [Portal-Struktur](../start/portal-structure.md)
