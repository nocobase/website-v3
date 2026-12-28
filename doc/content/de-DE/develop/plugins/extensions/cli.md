---
title: CLI-Erweiterungen
metaDescription: "Entwickeln Sie NocoBase-3-CLI-Plugins rund um defineCliPlugin – mit commands, devCommands, rootCommand, extendsTopic, Build- und Dev-Lifecycle-Hooks, Tests und dist-Paketierung."
---

Ein Plugin stellt CLI-Fähigkeiten über `./cli` mithilfe von **`defineCliPlugin()`** bereit; die Host-Anwendung registriert diesen Einstiegspunkt explizit in `cli/plugins.ts`. Die CLI bildet neben `./client` und `./server` eine eigenständige Kompositionsfläche – weder Client- noch Server-Code ist erforderlich. Für anwendungseigene `app`-Befehle siehe [App-Befehle schreiben](../../app/cli/app-commands.md); diese Seite behandelt **jeden `defineCliPlugin()`-Slot und plugin-spezifische Paketverträge**.

## `defineCliPlugin`-Überblick und Beitrags-Slots

Importieren Sie Befehlsklassen statisch in `cli/index.ts` und übergeben Sie sie an `defineCliPlugin()` (eine separate Datei `cli/plugin.ts` ist nicht nötig):

```ts
// cli/index.ts
import { defineCliPlugin, type AppCliPlugin } from '@nocobase/app-cli';

import ArtifactBuild from './artifact-build.js';
import PreviewNotice from './preview.js';

const cliPlugin: AppCliPlugin = defineCliPlugin({
  packageName: '@nocobase/app-plugin-notice',
  description: 'Befehle für das Notice-Plugin.',
  topics: {
    artifact: 'Erzeugte Notice-Artefakte verwalten.',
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
        label: 'Notice-Artefakte prüfen',
        command: ['node', './scripts/verify-notice.mjs'],
      },
    ],
  },
});

export default cliPlugin;
```

| Feld | Zuständigkeit |
| --- | --- |
| `packageName` | Erforderlicher Paketname mit Scope; leitet das Standard-Topic ab und benennt das Paket in Kollisionsfehlern |
| `topic` / `extendsTopic` | Optional und schließen einander aus: `topic` muss dem abgeleiteten Namen entsprechen (keine Umbenennung möglich); `extendsTopic` steuert Unterbefehle zum Topic eines anderen Plugins bei |
| `description` / `topics` | `--help`-Beschreibungen für das Haupt-Topic und verschachtelte Unter-Topics (z. B. `artifact` für `artifact:build`); Schlüssel ohne Befehle werden abgelehnt |
| `commands` / `devCommands` | `commands` laufen sowohl im Quellcode als auch im gebauten `dist/`; `devCommands` laufen nur in Quellcode-Checkouts und entfallen in `dist/`; Schlüssel dürfen nicht kollidieren |
| `rootCommand` / `devRootCommand` | Sich gegenseitig ausschließende Handler für den direkten Aufruf `pnpm nocobase <topic>` (Unterbefehle haben Vorrang, daher Flags gegenüber Positionsargumenten bevorzugen) |
| `buildHooks` / `devHooks` | Hook-Arrays für `pnpm build` (4 Phasen) und `pnpm dev` (`beforeDev`) |

> [!NOTE]
> `pnpm nocobase --help` importiert beim Aufbau des Befehlsbaums jede registrierte `cli/index.ts` samt Befehlsklassen. Beschränken Sie Top-Level-Importe auf `@nocobase/app-cli`, `@oclif/core` sowie Node-Built-ins und laden Sie umfangreiche Abhängigkeiten erst in `run()` per `await import()` nach.

## Befehle schreiben und Ausgabevertrag

### Von `AppCommand` erben und Starttiefe wählen

Plugin-Befehle erben von `AppCommand` aus `@nocobase/app-cli` (dies stellt `--json` und den einheitlichen JSON-Umschlag bereit; deklarieren Sie `--json` niemals neu und rufen Sie weder `this.exit()`, `this.logJson()`, `this.error()` noch `console.log()` auf):

```ts
// cli/preview.ts
import { AppCommand, CommandError } from '@nocobase/app-cli';
import { Flags, type Command, type Interfaces } from '@oclif/core';

export interface NoticePreviewResult {
  readonly text: string;
  readonly length: number;
}

export default class PreviewNotice extends AppCommand {
  static override summary = 'Normalisierten Hinweistext in der Vorschau anzeigen.';
  static override examples: Command.Example[] = [
    '<%= config.bin %> <%= command.id %> --text "Hello" --json',
  ];
  static override flags: { text: Interfaces.OptionFlag<string> } = {
    text: Flags.string({ description: 'Hinweistext für die Vorschau.', required: true }),
  };

  public async run(): Promise<NoticePreviewResult> {
    const { flags } = await this.parse(PreviewNotice);
    const text = flags.text.trim();
    if (!text || text.length > 200) {
      throw new CommandError('Text muss 1 bis 200 Zeichen enthalten.', {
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

Wählen Sie stets die leichtgewichtigste erforderliche Starttiefe der Anwendung (booten Sie niemals alle Provider nur zum Prüfen einer Datei oder statischen Konfiguration):

| Bedarf | API |
| --- | --- |
| Nur Dateien im Anwendungsverzeichnis | `this.rootDir` (kein Lade-Overhead) |
| Statische Konfiguration, Umgebung oder Container-Services | `await this.withApp(async ({ app, env }) => ...)`; `app.registerProviders()` aufrufen, wenn Services benötigt werden |
| Migrationen, Config-Store oder vollständiger Lifecycle | `await app.start()` im Callback von `withApp()` aufrufen |

### Pfad-Flags, Logging und Fehler

- **`appPath()` für Pfad-Flags verwenden**: `appPath({ description, default })` löst Benutzereingaben relativ zum aktuellen Arbeitsverzeichnis und Standardwerte relativ zum Stammverzeichnis der Anwendung auf und übergibt dem Befehl direkt einen absoluten Pfad, statt `process.cwd()` zu nutzen.
- **Ausgabekanäle trennen**: Nutzen Sie `this.log()` für menschenlesbare Ausgaben (wird bei `--json` unterdrückt), `return result` für programmatische Ausgaben, `this.logToStderr()` für Fortschrittsmeldungen, `this.warn()` für Warnungen und `throw new CommandError(message, { code, suggestions, details, exit })` für Fehler (`exit: 2` bei ungültiger Verwendung; nutzen Sie `this.cliCommand(['db', 'apply'])` in Vorschlägen, damit sich Befehle automatisch zwischen Quellcode und `dist/` anpassen). Rufen Sie bei Dry-Runs oder No-Ops `this.setStatus('success-noop')` auf.
- **`isolatedDeclarations` sauber halten**: Annotieren Sie `args`, `flags`, `examples` und Rückgabetypen explizit, damit veröffentlichte `.d.ts`-Deklarationen fehlerfrei erzeugt werden.

## Topic-Benennung, `extendsTopic` und Dev-Befehle

### Abgeleitete Topics und paketübergreifendes `extendsTopic`

Plugins teilen sich einen flachen Top-Level-Topic-Namespace:
- **Automatisch abgeleitet**: Paketname ohne Scope und ohne Präfix `app-plugin-` (oder ohne Suffix `-cli` bei Nicht-Plugin-Paketen), z. B. `@nocobase/app-plugin-notice` → `notice`, `@nocobase/audit-cli` → `audit`. Zwei Pakete mit demselben Kurznamen unter verschiedenen Scopes kollidieren und lassen den Zusammenbau fehlschlagen; reservierte integrierte Topics (`build`, `config`, `db`, `plugin` usw.) können nicht beansprucht werden.
- **Topic eines anderen Plugins erweitern (`extendsTopic`)**: Begleit- oder kommerzielle Erweiterungs-Plugins (z. B. `@nocobase/app-plugin-approvals-pro`, das `approvals` erweitert) deklarieren `extendsTopic: 'approvals'` und lassen `topic` weg. Wird das Paket zusätzlich über `package.json#nocobase.cli.entry` erkannt, deklarieren Sie passend `nocobase.cli.extendsTopic: "approvals"` in `package.json`. Fehlt das Ziel-Plugin, gibt die CLI eine Warnung aus und überspringt die Erweiterung; doppelte Unterbefehle lassen den Zusammenbau fehlschlagen.

### `commands`, `devCommands` und `rootCommand`

- **`commands`**: Sowohl in Quellcode-Checkouts (`pnpm nocobase <topic> <cmd>`) als auch im gebauten `dist/` (`node dist/cli/index.js <topic> <cmd>`) verfügbar; nutzen Sie Doppelpunkte für verschachtelte Befehle (`'artifact:build'` → `nocobase notice artifact build`).
- **`devCommands` / `devRootCommand`**: Nur in Quellcode-Checkouts verfügbar (Codegenerierung, Quellcode-Prüfungen) und aus `dist/` entfernt, damit Produktions-Bundles frei von Entwicklungswerkzeugen bleiben.
- Reine Hook-Plugins ohne Befehle werden unterstützt; werden weder Befehle noch Hooks deklariert, erscheint eine Warnung.

## Build- und Dev-Lifecycle-Hooks

Hängen Sie Befehle über `buildHooks` an `pnpm build` und über `devHooks` an `pnpm dev` an:

| Hook-Zuordnung | Phase | Ausführungszeitpunkt |
| --- | --- | --- |
| `buildHooks` | `beforeBuild` | Unmittelbar **nachdem** `dist/` geleert wurde (hier erzeugte Dateien überstehen den Build) |
| `buildHooks` | `afterClientBuild` | Nach Abschluss des Builds von `dist/client` |
| `buildHooks` | `afterServerBuild` | Nach Abschluss des Builds von `dist/server` |
| `buildHooks` | `afterBuild` | Unmittelbar vor Abschluss von `pnpm build` |
| `devHooks` | `beforeDev` | Bevor `pnpm dev` die parallelen Client- und Server-Watcher startet (keine `after*`-Phase, da `dev` fortlaufend läuft) |

Jeder Hook hat die Struktur `{ command: readonly string[], label?: string }`. Befehle werden direkt als Argument-Array **ohne Shell** gestartet – verwenden Sie niemals `&&`, Pipes, Umleitungen oder `FOO=1`-Präfixe; deklarieren Sie für aufeinanderfolgende Schritte mehrere Hooks. Jeder Exit-Code ungleich null bricht den Build- oder Dev-Lauf ab.

## Exporte, Tests und Registrierung

Koppeln Sie Quell- und kompilierte `./cli`-Exporte paarig in `package.json` und deklarieren Sie `@nocobase/app-cli` sowie `@oclif/core` in `peerDependencies` (und `@nocobase/app-testing` in `devDependencies`).

Nutzen Sie in `tests/cli/` `bindAppCommand()` und `runAppCommand()` aus `@nocobase/app-testing/cli` (oder `createTestAppConfig()` + `bindTestAppCommand()` für Tests gegen eine echte Fixture-Anwendung; führen Sie Befehlstests sequenziell aus, da stdio abgefangen wird):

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
  it('liefert strukturiertes JSON bei Erfolg und Exit-Code 2 bei ungültiger Eingabe', async () => {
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

Registrieren Sie das Plugin im Stammverzeichnis der Anwendung und prüfen Sie sowohl die Ausführung aus dem Quellcode als auch aus dem gebauten `dist/`:

```bash
pnpm --filter @nocobase/app-plugin-notice check
pnpm nocobase plugin register @nocobase/app-plugin-notice --no-install
pnpm nocobase notice preview --text "Hello" --json
pnpm build && node dist/cli/index.js notice preview --text "Hello" --json
```

## Weiterführende Dokumentation

- Anwendungseigene `app`-Befehle: [App-Befehle schreiben](../../app/cli/app-commands.md)
- Integrierte CLI und JSON-Umschlag-Referenz: [CLI-Referenz](../../reference/cli.md)
- Struktur und Tests: [Plugin-Struktur](../start/plugin-structure.md), [Plugin-Tests](../delivery/testing.md)
