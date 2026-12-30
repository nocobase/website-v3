---
title: Testen
metaDescription: "Schreiben Sie geschichtete Datenbank-, Server-, Client- und CLI-Tests für NocoBase-3-Plugins mit @nocobase/app-testing – einschließlich Dialektwechsel, Validierung des Ejectable-Manifests und Build-Prüfung in der Zielanwendung."
---

Das Bestehen der plugin-eigenen Unit-Tests, die Registrierung in einer Anwendung und der Nachweis echter Benutzerabläufe bilden drei unterschiedliche Verifizierungsebenen. Arbeiten Sie sich schichtweise entlang der Wirkungsfläche Ihrer Änderungen vor: Führen Sie zuerst die Unit- und Integrationstests des Plugins aus, prüfen Sie anschließend das Laufzeitverhalten und den vollständigen Build in der Zielanwendung und verifizieren Sie bei externer Veröffentlichung zusätzlich das Paketmanifest sowie die Installation auf Konsumentenseite.

## Testverzeichnisse und `@nocobase/app-testing`-Einstiegspunkte

Deklarieren Sie `@nocobase/app-testing` in den `devDependencies` des Plugins und importieren Sie Hilfsmittel je nach Testverzeichnis über den Subpfad `/server`, `/client` oder `/cli` (es gibt keine Exporte `/database` oder `/playwright`). Legen Sie Test-Fixtures unter `tests/fixtures/` und gemeinsame Hilfsfunktionen unter `tests/helpers/` ab und behalten Sie die erzeugte Aufteilung in `vitest.config.ts` bei (`createNodeVitestConfig()` für Node-Suiten und `createReactVitestConfig()` für `tests/client/**/*.test.{ts,tsx}`).

| Verzeichnis | Umgebung und Einstiegspunkt | Abdeckung |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | `describeMigration()` für `up`, `down` und Wiederholung; `createDatabaseTest()` zur Prüfung von Repositories und Seeds |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createRouter()`, `testEjectableRoutes()`, `createAppTest()` / `createTestApp()` für APIs, Services und Berechtigungen |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` und `answerApi()` für Komponenten, Übersetzungen, Interaktionen und Anfrageverträge |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()`, `runAppCommand()`, `bindTestAppCommand()` und `validateEjectableManifest()` |
| Zielanwendung `tests/playwright/` | Echter Browser, `@playwright/test` | Echte Anmeldung, seitenübergreifende Navigation, Neuladen, Fokusverhalten und End-to-End-Seitenabläufe |

Führen Sie gezielte Tests im Stammverzeichnis der Anwendung aus (lassen Sie Datenbank-, Server- und CLI-Suiten sequenziell laufen, um wechselseitige Zustandsbeeinflussung zu vermeiden):

```bash
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/client/page.test.tsx --project client
pnpm --filter @my-company/app-plugin-announcements exec vitest run tests/cli/info.test.ts --project node --no-file-parallelism
```

## Produktive Implementierungen direkt testen

Tests müssen die realen Deklarationen und Implementierungen des Plugins direkt ansteuern, statt vereinfachte Routen, Services oder Modelle in den Testdateien nachzubauen.

### Datenbank- und Multi-Dialekt-Migrationstests

Verwenden Sie `describeMigration()` und `createDatabaseTest({ migrations })` aus `@nocobase/app-testing/server`, um gegen eine echte Datenbank zu prüfen, statt SQLite-Verbindungen fest in Plugin-Tests einzucodieren:

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(import.meta.dirname, '../../database/migrations');

describeMigration('202611040020_announcements_create_table', {
  sources: [
    {
      packageName: '@my-company/app-plugin-announcements',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('announcements').toHaveField('title', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('announcements').not.toExist();
  },
});
```

Standardmäßig laufen Tests gegen eine isolierte SQLite-Datenbank. Um Zieldialekte wie PostgreSQL oder MySQL zu prüfen, schalten Sie direkt über die Umgebungsvariable um:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @my-company/app-plugin-announcements test
```

Weitere Testmuster für Migrationen und Seeds finden Sie unter [Datenbank-Migrationen](../../app/database/migrations.md) und [Seeds und Beispieldaten](../../app/database/seeds.md).

### Server-Routen, Berechtigungen und OpenAPI-Prüfungen

- **Leichtgewichtige Routen-Unit-Tests**: Rufen Sie das produktive `apiRoutes.createRouter({ container })` direkt mit einem echten `Request` auf, um Parametervalidierung, Statuscodes und Fehlerantworten zu prüfen.
- **Vollständige Anwendungs-Integrationstests**: Sobald Authentifizierung, Berechtigungen, Transaktionen oder plugin-übergreifende Zusammenarbeit beteiligt sind, pflegen Sie eine minimale Fixture-Anwendung unter `tests/fixtures/app/`, registrieren Sie produktive Plugins über ein echtes `createStandaloneServer`, das an `createAppTest({ createServer: createStandaloneServer })` übergeben wird, melden Sie sich per `signIn()` aus `@nocobase/app-plugin-authentication/testing` an und prüfen Sie alle drei Pfade: **anonymer Zugriff (`401`)**, **angemeldet ohne Berechtigung (`403`)** sowie **berechtigter Zugriff**.
- **OpenAPI- und Ejectable-Routenprüfungen**: Stellen Sie in Integrationstests sicher, dass `findUndeclaredApiRoutes()` und `findApiDocumentSchemaProblems()` leere Ergebnisse liefern. Deklariert das Plugin `nocobase.ejectable`, prüfen Sie zusätzlich mit `validateEjectableManifest()` und `testEjectableRoutes()` das Manifest sowie die Zugriffssicherheit jedes einzelnen Endpoints gegen anonyme Anfragen (siehe [Quellcode-Anpassung](source-customization.md)).

### Client-Komponenten und `answerApi()`

`renderWithApp()` bindet das echte Client-Plugin, den Service-Container, den Router und die i18n-Laufzeit ein (ein manueller `MemoryRouter`-Wrapper ist nicht nötig). Befolgen Sie beim Mocken von Anfragen drei Regeln:

- Prüfen Sie in `answerApi()` sowohl `call.method` als auch den API-relativen `call.path` und liefern Sie für unerwartete Anfragen ein `404` oder eine Fehlerantwort zurück.
- Platzieren Sie `expect(...)`-Assertions außerhalb des Callbacks, damit Assertion-Fehler nicht abgefangen und in HTTP-500-Antworten umgewandelt werden.
- Verwenden Sie beim Testen von Ladezuständen und Schutzmechanismen gegen Mehrfachübermittlung `Promise.withResolvers<Response>()`, um die Anfrage anzuhalten, und lösen Sie sie in `finally` innerhalb von `act()` auf, statt ein festes `sleep` zu nutzen.

```tsx
// tests/client/announcements-page.test.tsx
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import plugin from '../../client/index.js';
import AnnouncementsPage from '../../client/pages/announcements.js';

test('rendert den Leerzustand auf Chinesisch', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(<AnnouncementsPage />, {
    plugins: [plugin()],
    namespace: '@my-company/app-plugin-announcements',
    locale: 'zh-CN',
    fetch: answerApi((call) => {
      calls.push({ method: call.method, path: call.path });
      if (call.method === 'GET' && call.path === 'announcements') {
        return { data: [], meta: { total: 0 } };
      }
      return new Response(null, { status: 404 });
    }),
  });

  expect(await screen.findByText('暂无公告。')).toBeInTheDocument();
  expect(calls).toEqual([{ method: 'GET', path: 'announcements' }]);
});
```

### Tests für CLI-Befehle

Verwenden Sie `bindAppCommand()` / `runAppCommand()` aus `@nocobase/app-testing/cli`, um produktive Befehlsklassen zu binden und `--json`-Ausgaben sowie Exit-Codes zu prüfen. Muss ein Befehl eine vollständige datenbankgestützte Anwendung öffnen, kombinieren Sie `createTestAppConfig()` mit `bindTestAppCommand()` (und bereinigen Sie das Konfigurationsverzeichnis sowie die temporäre Datenbank in `finally`). Siehe [CLI-Erweiterungen](../extensions/cli.md).

## Tests schlank halten und Prüfungen vor der Auslieferung

- **Verhalten auf der kostengünstigsten Ebene nachweisen**: Prüfen Sie Texte, Interaktionen sowie Leer-, Fehler- und Ladezustände in Komponenten-Unit-Tests; Validierung, Berechtigungen und Datengrenzen in Routen- oder Anwendungs-Integrationstests; seitenübergreifende Navigation, Browser-Neuladen und echte Anmeldung in den Playwright-Tests der Zielanwendung.
- **Echtzeit-Wartezeiten vermeiden**: Injizieren Sie kurze Werte über die Konfiguration oder nutzen Sie Fake-Timer für Polling-Intervalle, Backoff-Verzögerungen und Cache-TTLs und verwenden Sie niemals eine Timeout-Wartezeit als Beweis dafür, dass etwas „nicht passiert“ ist.
- **Tests beim Entfernen von Fähigkeiten bereinigen**: Löschen oder aktualisieren Sie zugehörige Tests in derselben Änderung, wenn Routen, Optionen oder Exporte entfernt werden; behalten Sie keine redundanten Fälle für Dokumentationsformulierungen oder entfernte Funktionen bei.
- **Sicherstellen, dass Testfälle tatsächlich gelaufen sind**: Betrachten Sie eine leere Suite, die unter `--passWithNoTests` grün wird, niemals als bestandenen Testlauf.

Führen Sie vor einem Commit oder einer Auslieferung im Stammverzeichnis der Anwendung der Reihe nach Plugin-Check, Autorisierungsprüfung, OpenAPI-Prüfung und den vollständigen Anwendungs-Build aus:

```bash
pnpm --filter @my-company/app-plugin-announcements check
pnpm nocobase authorization check   # Wenn das Plugin Autorisierungsressourcen und -aktionen deklariert
pnpm nocobase openapi check         # OpenAPI-Deklarationen der Routen prüfen
pnpm build
```

| Geänderte Fläche | Zusätzliche Prüfung vor der Auslieferung |
| --- | --- |
| Client-Seiten | Angemeldeter Zugriff, direkte URLs, Neuladen, Zurück-/Vorwärts-Navigation, Hell-/Dunkel-Theme und Sprachwechsel |
| Server-APIs | Reales Deployment-Präfix, anonyme/unberechtigte/berechtigte Antworten, Fehlerstrukturen und `/api/swagger/docs` |
| Migrationen und Seeds | Neuinstallation auf leerer Datenbank, Upgrade mit Bestandsdaten, Rollback und Wiederholung sowie kompilierte Artefakte `dist/database/` und `.manifest.json` |
| CLI-Befehle | Tatsächliche Ausführung registrierter Dev-Modus-Befehle und der gebauten Produktions-CLI |
| Öffentliche Exporte oder externe Veröffentlichung | Export-Maps, Abhängigkeitskategorien und Tarball-Inhalt mit `pnpm pack` prüfen sowie Installation in einer separaten Anwendung validieren |

> `pnpm nocobase plugin inspect` liest ausschließlich statische Registrierungsmetadaten aus und ersetzt weder Tests noch Laufzeitprüfungen. Lesen Sie als Nächstes [Build und Veröffentlichung](build-and-publish.md).

## Weiterführende Dokumentation

- Tarball-Exporte prüfen und Pakete in eine private Registry veröffentlichen: [Build und Veröffentlichung](build-and-publish.md)
- Paketaufbau, gepaarte Exporte und Regeln für Abhängigkeiten: [Plugin-Struktur](../start/plugin-structure.md)
- `nocobase.ejectable`-Manifeste und Kompatibilität ejecteter Routen prüfen: [Quellcode-Anpassung](source-customization.md)
- Anwendungsseitige Vitest- und Playwright-Testinfrastruktur: [Testen](../../app/testing.md)
