---
title: Testen
metaDescription: "Beherrschen Sie die NocoBase-3-Qualitäts-Gates (pnpm check), das Dual-Environment-Setup von Vitest, Debugging- und Proxy-Modi von pnpm dev, Server- und Multi-Dialekt-Datenbanktests, Integrationstests mit renderWithApp, CLI-Tests und Playwright-E2E-Tests."
---

Bevor Sie eine Funktion ausliefern, sollten Sie Geschäftslogik, Berechtigungsgrenzen, Datenbankdialekt-Portabilität und Projektverträge gemeinsam verifizieren. NocoBase 3 vereint vollständige statische Prüf-Gates (`pnpm check`), CLI-Diagnosewerkzeuge, lokales Hot-Reload-Debugging und mehrschichtige Tests mit `Vitest`, `@nocobase/app-testing` und `Playwright`.

## Qualitäts-Gates und Testschichten

Ordnen Sie Tests nach Laufzeitumgebung unter `tests/` ein, statt `*.test.ts`-Dateien neben dem Quellcode abzulegen oder `@vitest-environment` am Anfang einzelner Dateien zu überschreiben:

```text
tests/
├── database/     # Migrationen, Seeds, Constraints und Transaktionen (Node)
├── server/       # HTTP-Routen, Services, Authentifizierung, Autorisierung und OpenAPI (Node)
├── client/       # Seiten, Komponenten, Client-Services, Sprachabdeckung und In-Process-Integration (application)
├── cli/          # Tests für Anwendungs-CLI-Befehle (Node)
├── project/      # Root-Konfiguration, Paketmetadaten, Plugin-Overrides und Build-Artefaktprüfungen (Node)
├── fixtures/     # Gemeinsame Test-Fixtures (keine Testdateien)
├── helpers/      # Gemeinsame Test-Hilfsfunktionen (keine Testdateien)
├── setup/        # Vitest-Umgebungs- und globale Setup-Dateien
└── playwright/   # End-to-End-Tests im echten Browser (Playwright)
```

### pnpm-check-Gates und Dual-Environment-Setup mit Vitest

Führen Sie vor jedem Commit oder Release `pnpm check` aus, um das vollständige technische Prüf-Gate der Reihe nach durchlaufen zu lassen:

```text
pnpm check
  = pnpm check:packages          # Validiert und führt check-Skripte in ./packages/** aus
  && pnpm nocobase openapi check # Validiert describeRoute-, Schema- und cliRoute-Verträge
  && pnpm lint                   # ESLint sowie UI-Konventionen über scripts/lint-ui.mjs
  && pnpm format:check           # Prettier-Formatierungsprüfung
  && pnpm typecheck              # Typechecking über mehrere tsconfig-Dateien (Client, Server, Tests)
  && pnpm test                   # Vollständige Vitest-Testsuite
  && pnpm build                  # Vollständiger Produktions-Build und Prüfung der Server-Abhängigkeiten
```

Beachten Sie, dass `pnpm nocobase authorization check` und `pnpm nocobase locales check` **nicht** in `pnpm check` enthalten sind; führen Sie diese ausdrücklich aus, wenn Sie Berechtigungen oder Sprachdateien ändern.

Die `vitest.config.ts` im Projektwurzelverzeichnis teilt Tests in zwei Vitest-Projekte auf:

| Projekt | Glob | Laufzeit und Parallelität |
| --- | --- | --- |
| **`node`** | `tests/{server,database,cli,project}/**/*.test.{ts,tsx}` | Node-Laufzeit; Testdateien laufen standardmäßig **parallel**, wobei `@nocobase/app-testing` pro Testanwendung isolierte temporäre Verzeichnisse und Datenbanken bereitstellt |
| **`client`** | `tests/client/**/*.test.{ts,tsx}` | Verwendet das benutzerdefinierte `./tests/setup/application-environment.ts` (`name: 'application'`, `viteEnvironment: 'ssr'`, erweitert `jsdom`) mit `setupFiles: ['./tests/setup/client-config.ts']` und `server.deps.inline` und unterstützt sowohl gemockte React-Tests als auch reale In-Process-Integrationstests mit dem Node-Server |

### Diagnostische CLI-Prüfungen und isolierte Screenshot-Verifizierung

Über automatisierte Testsuiten hinaus liefert NocoBase 3 integrierte CLI-Diagnosen und Befehle zur visuellen Prüfung mit:

| Befehl | Umfang und Hinweise |
| --- | --- |
| `pnpm nocobase openapi check [--all \| --verbose \| --json]` | Prüft `describeRoute()`, benannte Schemas und `cliRoute({ action })` auf `{ runToken: [] }`-Routen |
| `pnpm nocobase authorization check [--dir \| --json]` | Prüft Seitenzugriffe, Ressourcendefinitionen, Voreinstellungen und Routen-Guards statisch |
| `pnpm nocobase config check [--strict \| --connect \| --no-connect \| --json]` | Validiert Konfigurationsschemas, Umgebungsvariablen-Interpolation und optional die Erreichbarkeit von Diensten |
| `pnpm nocobase collections doctor [--connection \| --all \| --fix \| --json]` | Diagnostiziert Abweichungen zwischen physischen Tabellen und dem Metadaten-Cache unter `database/<conn>/collections/`, optional mit automatischer Korrektur |
| `pnpm nocobase locales check [--json]` | Vergleicht **ausschließlich** `*.ts`-Dateinamen zwischen `client/locales/` und `server/locales/`; fehlende Übersetzungsschlüssel werden nicht geprüft (die Schlüsselabdeckung verifiziert `tests/client/app-locale-coverage.test.ts`) |
| `pnpm nocobase plugin eject --status \| --check` | Listet per Eject übernommene Plugin-Einheiten auf und erkennt Upstream-Abweichungen |
| `pnpm nocobase commands --json` | Gibt den ermittelten CLI-Befehlskatalog samt Quellen aus |
| `pnpm nocobase screenshot` | Startet eine isolierte Einweg-Entwicklungsinstanz (`NOCOBASE_DEV_ISOLATED=true`) und erstellt Screenshots über `--widths`, `--locales`, `--themes`, `--serve`, `--setup`, `--script`, `--sample-data` und `--guest` |

## Lokaler Entwicklungsserver und Debugging-Modi

Führen Sie `pnpm dev` (basiert auf `pnpm nocobase dev`) für Full-Stack-Hot-Reload im Entwicklungsalltag aus. Einzelheiten zu Server-Logfeldern und strukturiertem Logging finden Sie unter [Logging](server/logging.md).

### Full-Stack-Hot-Reload, LAN-Origins und Remote-Proxy-Modus

Im standardmäßigen Full-Stack-Modus koordiniert `pnpm dev` drei Komponenten:

1. **Vite-Client-Entwicklungsserver** (Standard `127.0.0.1:5173`): Liefert HMR-Module aus und leitet `/api` sowie `/ws` an den Server-Einstiegspunkt weiter.
2. **Hono-Verbindungsproxy-Einstieg** (Standard `127.0.0.1:13000`): Hält einen stabilen Port für den Browser offen und puffert Verbindungen während Backend-Neustarts.
3. **`tsx watch`-Server-Worker** (interner Port `14000`): Startet bei Änderungen unter `server/` und `database/` neu – mit `APP_SHUTDOWN_TIMEOUT_MS=4000` (unterhalb des 5-Sekunden-`SIGKILL`-Timeouts von `tsx watch`), sodass laufende Verbindungen sauber abgebaut werden.

Wichtige Laufzeitverhalten und Debugging-Flags:

- **Einzelinstanz-Sperre**: `storage/.dev-server.lock` verhindert, dass versehentlich zwei Entwicklungsserver im selben Verzeichnis gestartet werden; setzen Sie `NOCOBASE_DEV_ALLOW_MULTIPLE=true`, wenn Sie bewusst eine zweite Instanz starten möchten.
- **Konfigurationsgesteuerte Neustarts**: Änderungen an `.env` oder `.env.local` starten sowohl Vite als auch den Server neu; Änderungen an `config.yml`, `package.json` oder der Lockfile starten nur den Server neu. Steuern Sie die Aktualisierung des Collection-Caches über `NOCOBASE_COLLECTIONS_REFRESH`.
- **Lokale und LAN-Origins**: Der Entwicklungsmodus ergänzt `localhost` und `127.0.0.1` automatisch in `BETTER_AUTH_TRUSTED_ORIGINS`. Wenn Sie die Vorschau von einem anderen Gerät im LAN öffnen möchten, binden Sie die Host-Adressen und setzen Sie `APP_PUBLIC_ORIGIN` explizit, um `403 INVALID_ORIGIN` zu vermeiden:

```bash
APP_VITE_DEV_HOST=0.0.0.0 \
APP_SERVER_HOST=0.0.0.0 \
APP_PUBLIC_ORIGIN=http://192.168.50.145:13000 \
APP_VITE_HMR_HOST=192.168.50.145 \
pnpm dev
```

- **Remote-Proxy-Modus (`PROXY_TARGET_URL`)**: Setzen Sie `PROXY_TARGET_URL=https://staging.example.com`, um den Client gegen ein entferntes Backend zu entwickeln. Der Proxy-Modus überspringt den lokalen Server und die Dev-Sperre, leitet `/api` und `/ws` (einschließlich WebSockets) weiter, schreibt `Origin`, `Referer` sowie Cookie-`Domain`/`Path` um und lädt `#nocobase-runtime-config` aus dem entfernten HTML.

### Strikter Start, Polling-Watcher und sicheres Beenden von Prozessen

- **Strikter Start (`NOCOBASE_STRICT_STARTUP=true`)**: Deaktiviert den `.env`-Watcher, `tsx watch`, den Verbindungsproxy sowie Konfigurations- und Abhängigkeits-Watcher und beendet den Prozess bei Startfehlern sofort (`process.exit(1)`) – hilfreich für CI-Smoke-Skripte.
- **Polling-Datei-Watcher (`CHOKIDAR_USEPOLLING=true` oder `1`)**: **Ausschließlich per explizitem Opt-in** (es gibt keinen automatischen Fallback) für Container-Bind-Mounts oder Netzwerkdateisysteme, auf denen `inotify` nicht zuverlässig funktioniert. Passen Sie das Intervall über `CHOKIDAR_INTERVAL` an (Standard `300` ms); beim Aktivieren von Polling wird automatisch `AGENT_ANNOTATIONS_ENABLED='false'` gesetzt.
- **Entwicklungsprozesse sicher beenden**: Verwenden Sie `Ctrl+C` im Vordergrund oder senden Sie `SIGTERM` an eine geprüfte exakte PID. Führen Sie niemals pauschale `pkill -f`- oder `killall`-Befehle aus, die Entwicklungsserver in benachbarten Worktrees beenden könnten.

## Server-, Datenbank- und Multi-Dialekt-Tests

`@nocobase/app-testing/server` re-exportiert `@nocobase/db-testing/vitest`, sodass Server- und Datenbanktests aus einem einzigen Einstiegspunkt importieren.

### Einsatz von createAppTest und createDatabaseTest

- **`createAppTest()`**: Startet eine isolierte Anwendung (Routen, Authentifizierung, Autorisierung, Container und Datenbank) und stellt `fetch`, `database`, `expectCollection` sowie weitere Fixtures bereit. Steuern Sie die Lebenszyklus-Granularität über `scope: 'test' | 'file'`:

```ts
// tests/server/orders.test.ts
import { createAppTest } from '@nocobase/app-testing/server';
import { describe, expect } from 'vitest';
import { createServer } from '../../server/app.js';

const test = createAppTest({
  rootDir: process.cwd(),
  createServer,
});

describe('orders API', () => {
  test('lehnt anonyme Anfragen mit 401 ab', async ({ fetch }) => {
    const res = await fetch('/api/orders');
    expect(res.status).toBe(401);
  });
});
```

- **`createDatabaseTest()`**: Führt Datenbank- oder Repository-Tests ohne HTTP-Overhead aus. `isolation: 'schema'` (Standard) führt Migrationen und Seeds pro Test auf einer frischen Datenbank aus und isoliert `test.concurrent`-Fälle automatisch; `isolation: 'none'` teilt sich einen `DatabaseManager` über die gesamte Datei. Intern puffert `createTestDatabase({ template: true })` migrierte SQLite-Vorlagen, damit Testsuiten schnell bleiben.

### Migrationen, Seeds und per Eject übernommene Routen testen

- **Migrationsprüfung**: Verwenden Sie `describeMigration()` und `verifyMigration()`, um `up()` / `down()` und die resultierenden Schema-Snapshots zu prüfen (siehe [Migrationen](database/migrations.md)).
- **Testdatensätze**: Setzen Sie `APP_TEST_DATA=quality` oder `APP_TEST_DATA=perf`, um umfangreichere Seed-Fixtures zu laden (siehe [Seeds](database/seeds.md)).
- **Regressionstests für per Eject übernommene Routen**: Rufen Sie bei Plugin-API-Routen, die mit `nocobase plugin eject` übernommen wurden, `requestOverriddenApiRoutesAnonymously()` auf, um sicherzustellen, dass anonyme Anfragen die Authentifizierung nicht umgehen, und `testEjectableRoutes()`, um die Registrierungsparität zu prüfen (siehe [Quellcode-Anpassung](../plugins/delivery/source-customization.md)).

### Multi-Dialekt-Ausführung und Fähigkeitsprüfung

Tests auf Basis von `@nocobase/app-testing/server` oder `@nocobase/db-testing` nutzen standardmäßig SQLite und wechseln über `NOCOBASE_TEST_DB_DIALECT` sowie die entsprechenden Verbindungsvariablen zu PostgreSQL, MySQL oder MariaDB.

Steuern Sie dialektspezifisches Verhalten mit `testDatabaseCapabilities()` und `test.skipIf(...)`, statt Dialektnamen fest einzucodieren:

```ts
import { testDatabaseCapabilities } from '@nocobase/app-testing/server';

const caps = testDatabaseCapabilities();
test.skipIf(!caps.supportsReturning)('gibt eingefügte Spalten über RETURNING zurück', async () => {
  // ...
});
```

Dialekt-Maintainer, die Low-Level-Adapter entwickeln, können zusätzlich `@nocobase/db-testkit` verwenden; siehe [Verbindungen und Dialekte](database/connections-and-dialects.md).

## Client-Komponenten- und CLI-Befehlstests

### Gemockte und reale In-Process-Integrationstests mit renderWithApp

`@nocobase/app-testing/client` stellt `renderWithApp()` und `answerApi()` für zwei Modi bereit:

1. **Gemockte Client-Tests**: Übergeben Sie `fetch: answerApi(...)`, um `/api/*`-Endpunkte zu stubben und Formularvalidierung, Sichtbarkeit über `useCan()` sowie `toasts()` zu prüfen.
2. **Reale In-Process-Server-Integrationstests**: Dank `application-environment.ts` können Sie einen echten `server: testApp` (aus `createTestApp()`) und ein Sitzungs-`cookie` direkt an `renderWithApp()` übergeben, um vollständige Abläufe von React bis zur Datenbank zu testen, ohne einen Netzwerk-Socket oder Browser zu öffnen:

```tsx
// tests/client/orders-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('OrdersPage', () => {
  it('lädt Aufträge und zeigt Toast-Feedback an', async () => {
    const view = await renderWithApp({
      initialPath: '/orders',
      fetch: answerApi({
        'GET /api/orders': () => ({ data: [], meta: { total: 0 } }),
      }),
    });

    expect(await screen.findByText(/orders/i)).toBeTruthy();
    expect(view.toasts()).toHaveLength(0);
  });
});
```

### Anwendungsbefehle mit bindTestAppCommand testen

Legen Sie CLI-Tests unter `tests/cli/` an und verwenden Sie `createTestAppConfig()`, `bindTestAppCommand()` sowie `runAppCommand()` aus `@nocobase/app-testing/cli`. `bindTestAppCommand()` konfiguriert `configPath`, `storageDir` und `consoleLogStream: 'stderr'` bereits automatisch – verdrahten Sie `loadRuntime()` nicht manuell. Ein vollständiges Testbeispiel finden Sie unter [Anwendungsbefehle schreiben](cli/app-commands.md).

## Playwright-End-to-End-Tests und häufige Fallstricke

Browserbasierte End-to-End-Tests liegen unter `tests/playwright/*.test.ts` und werden in `playwright.config.ts` konfiguriert (`workers: 1`, `timeout: 120_000` ms). Sie decken vollständige Anmelde-Weiterleitungen, Datei-Uploads/-Downloads, Live-WebSocket-Aktualisierungen und visuelle Regressionen ab.

Achten Sie auf diese wiederkehrenden Fallstricke:

- **Stiller Erfolg durch `passWithNoTests`**: Wenn `passWithNoTests: true` oder `--pass-with-no-tests` aktiv ist, trifft ein Tippfehler im Testdateipfad null Tests und endet dennoch mit Exit-Code `0`. Prüfen Sie beim gezielten Ausführen einzelner Dateien stets die Anzahl tatsächlich ausgeführter Tests.
- **Minimal-Kompositions-Guard**: `tests/server/app-server.test.ts` startet den Server mit minimalen Plugins, um zu verifizieren, dass Kerncode fehlende optionale Services wie `authorizationToken` toleriert. Sichern Sie optionale Container-Tokens mit `app.container.has(token)` ab.
- **Projektvertragsprüfungen**: `tests/project/` prüft `config.example.yml`, Plugin-Overrides und Build-Invarianten. Führen Sie nach Änderungen an Konfigurationsschemas oder Build-Skripten `pnpm check` aus oder starten Sie `tests/project/` zusammen mit den Prüfungen aus [Build](build.md) erneut.

## Weiterführende Dokumentation

- Produktions-Bundles in `dist/`, native Abhängigkeiten und Vorlagen-Upgrades prüfen: [Build](build.md)
- Reversible Migrationstests (`describeMigration`) und Seed-Idempotenztests schreiben: [Datenbankmigrationen](database/migrations.md), [Seeds und Beispieldaten](database/seeds.md)
- Eigene Routen, Authentifizierungsstufen und Berechtigungsgrenzen testen: [Routen](server/routes.md), [Autorisierung](server/authorization.md)
- Plugin-spezifische Testpraktiken und Prüfungen vor der Veröffentlichung: [Plugins entwickeln › Testen](../plugins/delivery/testing.md)
