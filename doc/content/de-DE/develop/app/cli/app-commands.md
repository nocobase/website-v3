---
title: Anwendungsbefehle schreiben
metaDescription: "Schreiben Sie automatisch erkannte AppCommand-Befehle unter cli/commands/, registrieren Sie Plugin-CLI-Beiträge in cli/plugins.ts, halten Sie das JSON-Envelope und Laufzeit-Guards ein und verifizieren Sie kompilierte Befehle unter dist/cli/index.js."
---

NocoBase-3-Anwendungen führen lokale Wartungs-, Diagnose-, Datenbankmigrations- und Exportaufgaben über `pnpm nocobase <topic> <command>` aus. Sie können eigene Anwendungsbefehle unter `cli/commands/` ergänzen, Plugin-CLI-Beiträge in `cli/plugins.ts` aktivieren und nach dem Build produktive Laufzeitbefehle über `node dist/cli/index.js` ausführen.

Rufen Sie stets `pnpm nocobase ...` statt eines global installierten `nocobase`-Binaries auf, damit pnpm die anwendungseigene Version von `@nocobase/app-cli` auflöst. Nur `pnpm dev`, `pnpm build`, `pnpm start` sowie Qualitätsskripte (`pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm check`) liegen in den `scripts` der Root-`package.json`; jeder andere Betriebs- oder Entwicklungsbefehl läuft über `pnpm nocobase`.

Diese Seite richtet sich an Entwicklerinnen, Entwickler und Betreiber mit Zugriff auf das Anwendungsverzeichnis und die Konfiguration. Wenn Sie eine eigenständige CLI mit eigenem Branding verteilen möchten, die über HTTP mit einer laufenden Anwendung kommuniziert, lesen Sie [App-CLI](app-cli.md). Wie Sie den `./cli`-Einstiegspunkt eines Plugins entwickeln und veröffentlichen, beschreibt [CLI-Erweiterungen](../../plugins/extensions/cli.md).

## Befehlstaxonomie und Erkennungsregeln

Beim Aufruf von `pnpm nocobase` setzt die CLI Befehle aus vier Quellen zusammen: integrierte Topics, eigenständige CLI-Pakete, in `cli/plugins.ts` registrierte Plugin-CLIs sowie unter `cli/commands/` erkannte Anwendungsbefehle.

### Automatische Erkennung und Benennungsregeln unter cli/commands

```text
cli/
├── commands/
│   └── statuses/
│       ├── export.ts       # pnpm nocobase app statuses export
│       └── _helpers.ts     # Führender Unterstrich: wird bei der Erkennung übersprungen
└── plugins.ts              # Registrierungseintrag für Plugin-CLIs
```

Jede Datei unter `cli/commands/`, die eine Unterklasse von `AppCommand` als Default-Export bereitstellt, wird ohne manuelle Indexdatei automatisch anhand ihres relativen Pfads unter dem Topic `app` registriert (so wird beispielsweise `cli/commands/sync-orders.ts` zu `pnpm nocobase app sync-orders` und `cli/commands/statuses/export.ts` zu `pnpm nocobase app statuses export`).

Beachten Sie folgende Struktur- und Paketierungsregeln:

- **Kein Zusammenfassen von `index.ts`**: `cli/commands/orders/index.ts` wird als `pnpm nocobase app orders index` registriert, nicht als `pnpm nocobase app orders`. Um `app orders` bereitzustellen, benennen Sie die Datei `cli/commands/orders.ts`.
- **Übersprungene Hilfspfade**: Dateien oder Verzeichnisse, die mit `_` oder `.` beginnen, sowie jedes Verzeichnis mit dem Namen `lib` werden vom Scanner übersprungen, sodass Hilfsmodule direkt neben Befehlen liegen können.
- **Reservierte Build-Verzeichnisnamen vermeiden**: Benennen Sie Unterverzeichnisse unter `cli/commands/` nicht `dist`, `build`, `coverage` oder `generated`, da Git-, Formatierungs- und Build-Regeln diese ignorieren.
- **Top-Level-Importe schlank halten**: Befehlsmodule werden während `--help` und der Erkennung durch `pnpm nocobase commands --json` importiert. Beschränken Sie Top-Level-Importe auf `@nocobase/app-cli`, `@oclif/core` und Node-Built-ins; laden Sie umfangreiche Laufzeitabhängigkeiten dynamisch innerhalb von `run()` über `await import(...)` und öffnen Sie beim Laden des Moduls niemals Datenbankverbindungen.
- **Laufzeitabhängigkeiten in `dependencies` deklarieren**: Jede Datei unter `cli/commands/` wird nach `dist/cli/` kompiliert und mit dem Produktions-Bundle ausgeliefert; ihre Laufzeitimporte müssen daher in `dependencies` der Root-`package.json` stehen. Reine Quellcode-Skripte gehören in `scripts/` oder in die `devCommands` eines Plugins.

### Integrierte vs. reine Entwicklungsbefehle in dist/cli/index.js

In der Entwicklung (`pnpm nocobase`) stehen sämtliche integrierten Topics zur Verfügung. Im kompilierten Produktionseinstieg (`node dist/cli/index.js`) sind nur Laufzeit-Topics enthalten, während reine Entwicklungs-Topics entfernt werden:

| Ebene | Integrierte Topics | Plugin-Beiträge |
| --- | --- | --- |
| **In `dist/cli/index.js` enthalten** | `backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets` sowie alle `app`-Befehle | `commands` und `rootCommand` von Plugins |
| **Nur Entwicklung (im Build ausgeschlossen)** | `authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start` | `devCommands` und `devRootCommand` von Plugins |

Führen Sie in der Entwicklung `pnpm nocobase commands --json` – oder gegen einen Produktions-Build `node dist/cli/index.js commands --json` – aus, um den exakten Befehlskatalog samt Flags und Quellen zu prüfen. Eine Übersicht der integrierten Topics finden Sie in der [CLI-Referenz](../../reference/cli.md).

## Anwendungsbefehle mit AppCommand schreiben

Anwendungsbefehle erben von `AppCommand` aus `@nocobase/app-cli`, das auf `@oclif/core` aufbaut und die Auflösung des Projekt-Wurzelverzeichnisses, den verwalteten Lebenszyklus `withApp()`, das standardisierte `--json`-Envelope sowie strukturierte Fehler bereitstellt.

### Argumente, Flags, withApp und der JSON-Vertrag

Der folgende Befehl unter `cli/commands/orders/summary.ts` stellt `pnpm nocobase app orders summary` bereit:

```ts
// cli/commands/orders/summary.ts
import { AppCommand, CommandError, appPath } from '@nocobase/app-cli';
import { databaseManagerToken } from '@nocobase/db';
import { Flags } from '@oclif/core';

export default class OrdersSummaryCommand extends AppCommand {
  static override description = 'Exportiert Verkaufsauftragszahlen gruppiert nach Status.';

  static override flags = {
    status: Flags.string({
      description: 'Aufträge nach Status filtern.',
      options: ['draft', 'pending', 'approved', 'shipped', 'completed'],
    }),
    output: appPath({
      description: 'Schreibt die JSON-Zusammenfassung in eine Datei relativ zum Anwendungs-Root.',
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
      this.warn('Keine passenden Aufträge gefunden.');
    }

    if (flags.output) {
      const { writeFile } = await import('node:fs/promises');
      await writeFile(flags.output, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
    }

    if (!this.jsonEnabled()) {
      this.log(`Aufträge (${summary.status}): ${summary.total}`);
      this.log(`Führen Sie ${this.cliCommand(['orders', 'summary', '--json'])} für eine strukturierte Ausgabe aus.`);
    }

    return summary;
  }
}
```

Zentrale `AppCommand`-Funktionen aus dem obigen Beispiel:

- **`enableJsonFlag = true` als Standard**: Jeder Befehl akzeptiert `--json` oder lässt sich global über `NOCOBASE_CONTENT_TYPE=json` umschalten. Im JSON-Modus verpackt `AppCommand` den Rückgabewert von `run()` in das Envelope der Schemaversion 1 (`COMMAND_JSON_SCHEMA_VERSION = 1`) auf `stdout` und leitet `warn()`-Meldungen an `stderr`:

```json
{
  "ok": true,
  "command": "app orders summary",
  "status": "success",
  "result": { "status": "all", "total": 42 },
  "warnings": []
}
```

- **`withApp(({ app, env }) => ...)`**: Erstellt die Serveranwendung auf Basis der aufgelösten Konfiguration und fährt sie nach Abschluss oder Fehler des Callbacks zuverlässig herunter, sodass Datenbankverbindungen und Handles freigegeben werden. Öffnen Sie die Laufzeit nicht außerhalb von `withApp()` – lässt ein Befehl eine Laufzeit offen, warnt der CLI-Runner auf `stderr` und schließt sie vor dem Beenden automatisch. Innerhalb des Callbacks wählen Sie beim Lesen der Konfiguration zwischen drei Starttiefen (siehe [Server > Konfiguration](../server/configuration.md)):
  - **Nur statische Konfiguration (am schnellsten, ohne DB-Verbindung)**: Rufen Sie `app.config.get(...)` direkt auf, um `defaults` + `config.yml` + `env` zu lesen (ohne Datenbank-`store`-Überschreibungen);
  - **Registrierte Services ohne Lebenszyklus-Boot**: Rufen Sie zuerst `app.registerProviders()` auf (der Datenbank-`store` ist weiterhin nicht eingebunden);
  - **Vollständige Laufzeitkonfiguration und Services**: Rufen Sie zuerst `await app.start()` auf, um Migrationen, Laufzeit-`store`-Überschreibungen und alle gestarteten Services zu laden.
- **`appPath()`-Flag-Helper**: Löst Dateipfade einheitlich relativ zu `this.rootDir` auf – unabhängig davon, ob der Aufruf aus einem Unterverzeichnis oder über `dist/cli/index.js` erfolgt.
- **`cliCommand(args)`**: Formatiert kopierbare Folgebefehle passend zum aktiven Einstiegspunkt (`pnpm nocobase ...` in der Entwicklung, `node dist/cli/index.js ...` in Produktions-Builds).

### Exit-Status, CommandError und Laufzeit-Guards

Verwenden Sie `setStatus()` und `CommandError`, damit Skripte und CI-Jobs zwischen sauberen No-ops, Teilerfolgen und handlungsrelevanten Fehlern unterscheiden können:

- **`setStatus(status)`**: Akzeptiert `'success'` (Standard), `'success-noop'` oder `'partial-success'` und schreibt den Wert in das Feld `status` des JSON-Envelopes.
- **`CommandError`**: Trägt einen stabilen maschinenlesbaren `code`, eine menschenlesbare `message`, optional `exitCode` (Standard `1`), `details` und `suggestions`. Im `--json`-Modus erfolgt die Ausgabe als `{ ok: false, command, error: { code, message, details, suggestions }, warnings }`. Setzen Sie `NOCOBASE_CLI_DEBUG=1`, um die zugrunde liegende Ursachenkette und den Stacktrace auszugeben:

```ts
throw new CommandError('ORDER_EXPORT_EMPTY', 'Keine Aufträge entsprachen dem angegebenen Statusfilter.', {
  exitCode: 2,
  details: { status: flags.status },
  suggestions: [{ command: this.cliCommand(['app', 'orders', 'summary']), summary: 'Ohne Statusfilter ausführen' }],
});
```

- **Harte Laufzeit- und Lint-Guards**:
  - Ein Aufruf von `this.exit()` oder `this.logJson()` innerhalb eines `AppCommand` löst einen Laufzeitfehler aus, damit das JSON-Envelope nicht umgangen wird und keine offenen Verbindungen zurückbleiben. Werfen Sie zum Abbrechen einen `CommandError` und geben Sie für strukturierte Ausgaben ein einfaches Objekt zurück.
  - Schützen Sie menschenlesbare Ausgaben mit `if (!this.jsonEnabled())` und senden Sie Diagnosen über `this.logToStderr()` oder `this.warn()`. ESLint-Regeln aus `@nocobase/dev-config` untersagen zudem direkte Schreibvorgänge auf `process.stdout` sowie `process.exit()`-Aufrufe innerhalb von `cli/`.

## Plugin-CLIs in einer Anwendung registrieren

Plugins können Wartungsbefehle, Entwicklungsbefehle und Lebenszyklus-Hooks über ihren Subpfad-Export `./cli` beisteuern.

### cli/plugins.ts konfigurieren und bestehende Topics erweitern

`cli/plugins.ts` ist die explizite Registrierungsdatei für Plugin-CLIs. Die Standardvorlage registriert ausschließlich `@nocobase/app-plugin-agents/cli` (importieren Sie nicht `@nocobase/app-plugin-foundation/cli`, das nicht existiert):

```ts
// cli/plugins.ts
import { defineCliPlugins } from '@nocobase/app-cli';
import agents from '@nocobase/app-plugin-agents/cli';
import approvals from '@nocobase/app-plugin-approvals/cli';

export default defineCliPlugins([agents, approvals]);
```

Zu den integrierten Plugins mit `./cli`-Export in Open-Source- und kommerziellen Editionen zählen:

- **Community**: `@nocobase/app-plugin-agents/cli`, `@nocobase/app-plugin-approvals/cli`, `@nocobase/app-plugin-demo-mode/cli`, `@nocobase/app-plugin-scheduler/cli`.
- **Kommerziell**: `@nocobase/app-plugin-approvals-pro/cli` (nutzt `extendsTopic`, um das Topic `approvals` zu erweitern), `@nocobase/app-plugin-snowflake-worker/cli` (Enterprise-Verwaltungs-Topic `snowflake-worker`).

Wird ein Plugin mit `defineCliPlugin()` erstellt, leitet es sein Standard-Topic über `pluginTopicFor(packageName)` ab (aus `@nocobase/app-plugin-scheduler` wird beispielsweise `scheduler`), kann ein bestehendes Topic über `extendsTopic` erweitern, optional einen Standard-`rootCommand` oder `devRootCommand` definieren und trennt produktive `commands` von reinen Entwicklungsbefehlen (`devCommands`).

Um eine eigene Plugin-CLI wie `@nocobase/app-plugin-orders-cli` zu aktivieren, importieren Sie ihren Default-Export in `cli/plugins.ts` und nehmen ihn in `defineCliPlugins([...])` auf. Ihre `commands` werden während `pnpm build` automatisch kompiliert und in `dist/cli/plugins.json` aufgeführt.

### Eigenständige CLI-Pakete sowie Build- und Dev-Hooks

Über `cli/plugins.ts` hinaus unterstützt `@nocobase/app-cli` zwei weitere Erweiterungspunkte:

- **Automatisch erkannte eigenständige CLI-Pakete**: Dedizierte `@nocobase/*-cli`-Pakete in den Anwendungsabhängigkeiten können ohne manuelle Registrierung automatisch anhand ihrer Paketmetadaten erkannt werden.
- **Build- und Dev-Lebenszyklus-Hooks**: Eine Plugin-CLI-Definition kann `buildHooks` (`beforeBuild`, `afterClientBuild`, `afterServerBuild`, `afterBuild`) und `devHooks` (`beforeDev`) deklarieren. Beispielsweise klinkt sich `@nocobase/app-plugin-agents/cli` in `afterServerBuild` ein, um während `pnpm build` verteilbare universelle CLI-Artefakte zu kompilieren. Siehe [Build](../build.md) und [CLI-Erweiterungen](../../plugins/extensions/cli.md).

## Unit-Tests und Befehlsverifizierung

Legen Sie Unit-Tests für Befehle unter `tests/cli/` an und verwenden Sie `createTestAppConfig()`, `bindTestAppCommand()` sowie `runAppCommand()` aus `@nocobase/app-testing/cli`. Diese Hilfsfunktionen verdrahten automatisch eine isolierte Konfigurationsdatei, ein Speicherverzeichnis und einen `stderr`-Logstream:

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

  it('gibt eine strukturierte JSON-Zusammenfassung auf einer isolierten Datenbank zurück', async () => {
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

Prüfen Sie vor dem Commit sowohl die Ausführung in der Entwicklung als auch das kompilierte Produktions-Bundle:

```bash
pnpm nocobase commands --json                  # Erkennung unter dem Topic app bestätigen
pnpm nocobase app orders summary --json        # Entwicklungsausführung und JSON-Envelope prüfen
pnpm test tests/cli/orders-summary.test.ts     # Unit-Tests ausführen
pnpm build && node dist/cli/index.js app orders summary --json  # Gebautes CLI-Artefakt prüfen
```

Weitere Test-Hilfsfunktionen finden Sie unter [Testen](../testing.md).

## Weiterführende Dokumentation

- Eine anwendungsspezifische CLI für Endnutzer aus OpenAPI-Endpunkten erstellen: [App-CLI](app-cli.md)
- Vollständige `pnpm nocobase`-Befehlsliste und `--json`-Ausgabeformat: [CLI-Referenz](../../reference/cli.md)
- CLI-Themen, Dev-Befehle und Build-Hooks aus wiederverwendbaren Plugins erweitern: [Plugins entwickeln › CLI-Erweiterungen](../../plugins/extensions/cli.md)
- Isolierte Testumgebungen für CLI-, Server- und Datenbank-Tests: [Testen](../testing.md)
