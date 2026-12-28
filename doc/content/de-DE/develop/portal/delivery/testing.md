---
title: Testen
metaDescription: "Schreiben Sie mehrschichtige Tests für NocoBase-3-Portale: Prüfungen im App-Stammverzeichnis und gezielte Vitest-Läufe, Server-Routen-, Berechtigungs- und OpenAPI-Vertragstests mit createAppTest, Tests für Datenbankmigrationen und Installations-Seeds, Client-Tests mit usePortalApi sowie Checklisten für Lebenszyklus, Persistenz und End-to-End-Prüfungen."
---

Das Bestehen von Paketprüfungen, die Registrierung eines Portals in der Host-App und der Nachweis realer End-to-End-Benutzerabläufe prüfen drei unterschiedliche Ebenen. Diese Seite behandelt die portalspezifische Verifizierung: Prüfbefehle im App-Stammverzeichnis, Integrationstests für Server-Routen und die fünfstufige Zugriffskontrolle, Tests für Datenbankmigrationen und Installations-Seeds, Client-Tests für `usePortalApi()` und Übersetzungs-Namespaces sowie Checklisten für Lebenszyklus und End-to-End-Abläufe. Allgemeine Test-Fixtures für Plugins und Anwendungen sowie Werkzeuge für mehrere Datenbankdialekte finden Sie unter [Plugin-Tests](../../plugins/delivery/testing.md) und [App-Tests](../../app/testing.md).

## Wichtige Prüfbefehle und gezielte Testläufe

Führen Sie diese Befehle im Stammverzeichnis der Host-Anwendung aus, um Portal-Paket, Autorisierungsdeklarationen, OpenAPI-Verträge und den vollständigen Produktions-Build zu validieren:

```bash
pnpm --filter @nocobase/app-portal-inventory check   # lint, format:check, typecheck, test und build
pnpm nocobase authorization check                    # Ressourcen- und Aktionsdeklarationen von Portal und App prüfen
pnpm nocobase openapi check --all                    # OpenAPI-Verträge und Schemata für /api/portals/<key>/* prüfen
pnpm build                                           # vollständigen Produktions-Build der App mit allen Portalen prüfen
```

Jeder Befehl prüft eine eigene Ebene:

- `pnpm --filter @nocobase/app-portal-<name> check`: Führt Linting, Formatierungsprüfung, TypeScript-Typprüfung, Unit-/Integrationstests und Kompilierung (einschließlich `nocobase-db-manifests`) aus.
- `pnpm nocobase authorization check`: Prüft Geschäftsressourcen des Portals auf `portalSurface(PORTAL_ID)`, Aktionsabhängigkeiten, Datensatzbereiche und Seitenfreigaben (siehe [Berechtigungen und Grenzen](../permissions-and-isolation.md)).
- `pnpm nocobase openapi check --all`: Prüft `describeRoute`-Deklarationen, Routenabdeckung, eindeutige camelCase-`operationId`-Präfixe und Schemagültigkeit über alle App- und Portal-Endpunkte hinweg (siehe [Server-Erweiterungen](../extensions/server.md) und [HTTP-API-Referenz](../../reference/http-api.md)).
- `pnpm build`: Weist nach, dass Client-Bundles, Server-Exporte und Datenbankmanifeste sauber im `dist/`-Artefakt der Host-App paketiert werden.

Behalten Sie die vom Generator angelegte Trennung zwischen Node- und jsdom-Projekt in `vitest.config.ts` bei und importieren Sie Fixtures aus `@nocobase/app-testing` über die Unterpfade `/server`, `/client` oder `/cli`:

| Verzeichnis | Umgebung und Einstieg | Testfokus im Portal |
| --- | --- | --- |
| `tests/database/` | Node, `@nocobase/app-testing/server` | Anwenden und Zurückrollen von `database/main/migrations/` über Dialekte hinweg sowie Idempotenz von `seedPortalInstallation` |
| `tests/server/` | Node, `@nocobase/app-testing/server` | `createAppTest()` (`scope: 'test'`) für Installationsstatus, Hauptschalter, Geschäftsaktionen, Zeilenrichtlinien und OpenAPI |
| `tests/client/` | jsdom, `@nocobase/app-testing/client` | `renderWithApp()` und `answerApi()` für `usePortalApi()`, Klassifizierung von Zugriffsfehlern und `NamespaceScope`-Texte |
| `tests/cli/` | Node, `@nocobase/app-testing/cli` | `bindAppCommand()` und `runAppCommand()`, wenn das Portal optionale `./cli`-Befehle ergänzt |
| Host-App `tests/playwright/` | Echter Browser, `@playwright/test` | Echte Anmeldung, direkte verschachtelte URLs, Browser-Reload, Basispfad, Desktop-Seitenleiste und mobiler Drawer |

Führen Sie gezielte Vitest-Suiten im App-Stammverzeichnis aus (lassen Sie Datenbank-, Server- und CLI-Suiten sequenziell laufen, um Zustandsbeeinflussung zwischen Dateien zu vermeiden):

```bash
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/database/migrations.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/server/routes.test.ts --project node --no-file-parallelism
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/client/materials-page.test.tsx --project client
pnpm --filter @nocobase/app-portal-inventory exec vitest run tests/cli/sync-stock.test.ts --project node --no-file-parallelism
```

## Integrationstests für Portal-Server-Routen, Berechtigungen und OpenAPI

### Testabhängigkeiten und Fixture-Isolation

Fügen Sie dem Portal-Paket in `package.json` die folgenden Pakete unter `devDependencies` hinzu:

- `@nocobase/app-testing`
- `@nocobase/app-plugin-authentication`
- `@nocobase/app-plugin-authorization`

Starten Sie in `tests/server/routes.test.ts` die reale Factory `createStandaloneServer` der Host-Anwendung über `createAppTest()` aus `@nocobase/app-testing/server` mit `scope: 'test'`. Generierte Portale starten nicht installiert; mit `scope: 'test'` erhält jeder Testfall eine isolierte Datenbank, sodass die Installation oder Freigabe eines Portals in einem Test niemals in den nächsten hineinwirkt. Melden Sie Testkonten mit `signIn` und `DEFAULT_ADMIN_CREDENTIALS` aus `@nocobase/app-plugin-authentication/testing` an.

### Hilfsfunktionen für Portal-Installation und Berechtigungsfreigabe

Portal-Integrationstests benötigen zwei portalspezifische Hilfsfunktionen: die Installation des Portals über die echte Lebenszyklus-Sperre (`withLifecycleLock` → `installation` → `setInstallation` → `finishInstallation`) sowie die Vergabe von `portalAccess(id)` samt beliebigen benötigten Geschäftsaktionen an einen Testbenutzer:

```ts
// tests/server/routes.test.ts
import {
  DEFAULT_ADMIN_CREDENTIALS,
  signIn,
} from '@nocobase/app-plugin-authentication/testing';
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalAccess,
  portalFromPackage,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { Application } from '@nocobase/app-server/application';
import {
  findApiDocumentSchemaProblems,
  findUndeclaredApiRoutes,
} from '@nocobase/app-server/router';
import { createAppTest } from '@nocobase/app-testing/server';
import type { AccessCheck } from '@nocobase/authorization/core';
import { databaseManagerToken } from '@nocobase/db';
import { expect } from 'vitest';
import { createStandaloneServer } from '../../../../server/standalone.js';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS } from '../../server/access.js';

const { id, entry } = portalFromPackage(manifest); // entry: /portals/<key>; API ist /api + entry

const test = createAppTest({
  createServer: createStandaloneServer,
  scope: 'test',
});

/** Ein generiertes Portal startet nicht installiert; über die echte Lebenszyklus-Sperre installieren. */
async function install(app: Application): Promise<void> {
  const service = app.container.resolve(portalCenterServiceToken);
  const connection = app.container.resolve(databaseManagerToken).connection();
  await service.withLifecycleLock(async () => {
    const { revision } = await service.installation(id);
    const { operationId } = await connection.transaction((tx) =>
      service.setInstallation(id, true, revision, tx),
    );
    return service.finishInstallation(operationId);
  });
}

/** Einem Benutzer den Portal-Hauptschalter sowie optionale Geschäftsaktionen erteilen. */
async function grantPortal(
  app: Application,
  userId: string,
  extraChecks: readonly AccessCheck[] = [],
): Promise<void> {
  const authorization = app.container.resolve(authorizationToken);
  const checks: AccessCheck[] = [portalAccess(id), ...extraChecks];
  await authorization.permissionSets.create({
    key: 'portal-member',
    grants: checks.map(({ resource, action }) => ({
      resource,
      actions: [{ action }],
    })),
  });
  await authorization.permissionSets.assign({
    id: 'portal-member-assignment',
    permissionSet: 'portal-member',
    subject: { type: 'user', id: userId },
  });
}

// In Tests nur den Hauptschalter erteilen oder gezielte Geschäftsaktionen ergänzen:
// await grantPortal(app, member.user.id);
// await grantPortal(app, member.user.id, [MATERIALS.view]);
```

> [!NOTE]
> Sowohl `request()` aus `createAppTest` als auch `fetch()` am von `signIn()` gelieferten Client lösen Pfade relativ zur `/api`-Wurzel der Anwendung auf: `${entry}/materials` ruft `/api/portals/<key>/materials` auf und `/swagger` lädt das Live-OpenAPI-Dokument.

### Pflicht-Testfälle und OpenAPI-Vertragsprüfungen

Die Datei `tests/server/routes.test.ts` jedes Portals sollte mindestens diese fünf HTTP-Zugriffskontrollszenarien sowie die OpenAPI-Vertragsprüfungen abdecken:

| Nr. | Szenario | Erwarteter Status und Zusicherung |
| --- | --- | --- |
| 1 | Nicht authentifizierter Aufrufer | `401` mit `error.domain === 'portalCenter'` und `error.reason === 'PORTAL_AUTHENTICATION_REQUIRED'` |
| 2 | Angemeldeter Aufrufer, während das Portal nicht installiert ist | `404` mit `error.domain === 'portalCenter'` und `error.reason === 'PORTAL_NOT_AVAILABLE'` |
| 3 | Angemeldeter Aufrufer bei installiertem Portal ohne Hauptschalter | `403` mit `error.domain === 'portalCenter'` und `error.reason === 'PORTAL_ACCESS_DENIED'` |
| 4 | Aufrufer besitzt den Hauptschalter, aber nicht die Geschäftsaktion | `403` (blockiert durch `authz.guard(...)` auf der Route) |
| 5 | Aufrufer besitzt sowohl Hauptschalter als auch Geschäftsaktion | `200`, wobei zurückgegebene Zeilen durch die Zeilenrichtlinie (`withPolicy`) begrenzt sind |
| 6 | OpenAPI-Routenabdeckung und Schemagültigkeit | Sowohl `findUndeclaredApiRoutes(app)` als auch `findApiDocumentSchemaProblems(document)` liefern `[]` |

Beispiel für eine OpenAPI-Vertragsprüfung (liest das Live-Dokument von `GET /swagger`):

```ts
test('deklariert jede Portal-Route und gültige OpenAPI-Schemata', async ({
  app,
  testApp,
}) => {
  expect(findUndeclaredApiRoutes(app)).toEqual([]);
  const admin = await signIn(testApp, DEFAULT_ADMIN_CREDENTIALS);
  const response = await admin.fetch('/swagger');
  expect(response.status).toBe(200);
  const document = await response.json();
  expect(findApiDocumentSchemaProblems(document)).toEqual([]);
});
```

## Datenbank-, Client- und CLI-Tests

### Datenbankmigrationen und Installations-Seed

Verwenden Sie `describeMigration` und `createDatabaseTest` aus `@nocobase/app-testing/server` für `database/main/migrations/` (und etwaige zusätzliche Verzeichnisse benannter Verbindungen), damit Migrationstests portabel bleiben, statt SQLite-Verbindungen fest zu verdrahten (siehe [Datenbankerweiterungen](../extensions/database.md)):

```ts
// tests/database/migrations.test.ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';

const migrationsDir = path.resolve(
  import.meta.dirname,
  '../../database/main/migrations',
);

describeMigration('202611100001_inv_materials', {
  sources: [
    {
      packageName: '@nocobase/app-portal-inventory',
      directory: migrationsDir,
    },
  ],
  async up({ expectCollection }) {
    await expectCollection('invMaterials').toHaveField('code', {
      type: 'string',
      nullable: false,
    });
  },
  async down({ expectCollection }) {
    await expectCollection('invMaterials').not.toExist();
  },
});
```

- **Prüfung über mehrere Dialekte**: Tests laufen standardmäßig auf einer isolierten SQLite-Datenbank. Schalten Sie vor dem Deployment auf PostgreSQL oder einen anderen unterstützten Dialekt den Testdialekt per Umgebungsvariable um:

```bash
NOCOBASE_TEST_DB_DIALECT=postgres pnpm --filter @nocobase/app-portal-inventory test
```

- **Idempotenz von `seedPortalInstallation` prüfen**: Stellen Sie beim mehrfachen Ausführen von `database/main/seeds/portal_<id>_installation.ts` in Datenbanktests sicher, dass der erste Lauf eine initiale Zeile mit `installed: false` einfügt, während nachfolgende Läufe eine bestehende Zeile in `portalInstallations` (etwa `installed: true` oder `enabled: false`) niemals überschreiben.

### Client-Komponenten, `usePortalApi()` und Übersetzungs-Namespace

Verwenden Sie `renderWithApp()` und `answerApi()` aus `@nocobase/app-testing/client`, um das reale Portal-Client-Plugin, den Router und die i18n-Laufzeit zu testen (siehe [Client-Erweiterungen](../extensions/client.md) und [Internationalisierungserweiterungen](../extensions/i18n.md)):

- **Pfade und Cache-Schlüssel von `usePortalApi()`**: Prüfen Sie, dass Anfragen über `usePortalApi()` auf `portals/<key>/...` relativ zu `/api` (also `/api/portals/<key>/...`) auflösen und `api.portalQueryKey(...)` den Schlüssel `['portal', key, userId, ...parts]` erzeugt. Da `usePortalApi()` die ID des angemeldeten Benutzers liest, umschließen Sie isolierte Komponententests mit `<AuthenticationProvider>` und registrieren Sie einen Stub für `authenticationClientToken` über `services`.
- **Klassifizierung über `isPortalAccessFailure`**: Prüfen Sie, dass Dispatcher-Fehler (`401 PORTAL_AUTHENTICATION_REQUIRED`, `403 PORTAL_ACCESS_DENIED`, `404 PORTAL_NOT_AVAILABLE` unter `domain: 'portalCenter'`) als Portal-Zugriffsfehler erkannt und von `PortalGate` behandelt werden, während Ablehnungen aus Fachrouten innerhalb der gemounteten Seite verbleiben.
- **Übersetzungen über `NamespaceScope`**: Komponenten innerhalb von `PortalLayout` lösen den Portal-Namespace automatisch über `<NamespaceScope>` auf; wenn Sie eine Komponente außerhalb von `PortalLayout` testen, übergeben Sie `namespace: manifest.name` sowie das Ziel-`locale` an `renderWithApp()`. Halten Sie `expect(...)`-Zusicherungen außerhalb des `answerApi()`-Callbacks, damit fehlgeschlagene Zusicherungen nicht in HTTP-500-Antworten umgewandelt werden.

```tsx
// tests/client/materials-page.test.tsx
import { ApiClientError } from '@nocobase/app-client';
import {
  AuthenticationProvider,
  authenticationClientToken,
} from '@nocobase/app-plugin-authentication/client';
import multiPortal from '@nocobase/app-plugin-multi-portal/client';
import {
  isPortalAccessFailure,
  usePortalApi,
} from '@nocobase/app-plugin-multi-portal/client/layout';
import { answerApi, renderWithApp } from '@nocobase/app-testing/client';
import { useTranslation } from '@nocobase/i18n/client';
import { useQuery } from '@tanstack/react-query';
import { screen } from '@testing-library/react';
import { expect, test } from 'vitest';
import manifest from '../../package.json' with { type: 'json' };
import plugin from '../../client/index.js';

function MaterialsCard() {
  const { t } = useTranslation();
  const api = usePortalApi(manifest);
  const { data } = useQuery({
    queryKey: api.portalQueryKey('materials'),
    queryFn: ({ signal }) =>
      api.request<{ data: { name: string }[] }>({ path: 'materials', signal }),
  });
  return (
    <section>
      <h2>{t('overview')}</h2>
      <p>{data?.data[0]?.name}</p>
    </section>
  );
}

test('ruft /api/portals/<key> auf, nutzt den Portal-Namespace und klassifiziert Zugriffsfehler', async () => {
  const calls: { method: string; path: string }[] = [];

  await renderWithApp(
    <AuthenticationProvider>
      <MaterialsCard />
    </AuthenticationProvider>,
    {
      plugins: [multiPortal(), plugin()],
      namespace: manifest.name,
      locale: 'en-US',
      services: (app) => {
        app.container.instance(authenticationClientToken, {
          getSession: async () => ({
            data: { user: { id: 'member-1', name: 'Lin' }, session: { id: 's1' } },
          }),
        });
      },
      fetch: answerApi((call) => {
        calls.push({ method: call.method, path: call.path });
        if (call.method === 'GET' && call.path === 'portals/inventory/materials') {
          return { data: [{ name: 'Copper' }] };
        }
        return new Response(null, { status: 404 });
      }),
    },
  );

  expect(await screen.findByText('Copper')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Overview' })).toBeInTheDocument();
  expect(calls).toContainEqual({
    method: 'GET',
    path: 'portals/inventory/materials',
  });
  expect(
    isPortalAccessFailure(
      new ApiClientError('denied', {
        status: 403,
        domain: 'portalCenter',
        reason: 'PORTAL_ACCESS_DENIED',
        method: 'GET',
        url: '/api/portals/inventory/materials',
      }),
    ),
  ).toBe(true);
});
```

### Tests für CLI-Befehle

Die Vorlage `minimal` aus `@nocobase/create-portal` erzeugt standardmäßig kein `./cli`. Wenn ein Portal CLI-Befehle ergänzt (siehe [CLI-Erweiterungen](../extensions/cli.md)), testen Sie die produktiven Befehlsklassen unter `tests/cli/` mit `bindAppCommand()` und `runAppCommand()` aus `@nocobase/app-testing/cli`, um `--json`-Envelopes, Argumentvalidierung und Exit-Codes zu prüfen – kombiniert mit `bindTestAppCommand()` und `createTestAppConfig()`, sobald ein Befehl eine datenbankgestützte App öffnet. Allgemeine Fixtures über alle Ebenen hinweg finden Sie unter [Plugin-Tests](../../plugins/delivery/testing.md) und [App-Tests](../../app/testing.md).

## Checkliste für Lebenszyklus, Persistenz und End-to-End-Verifizierung

Prüfen Sie über automatisierte Tests hinaus stets das reale Laufzeitverhalten, sobald sich Installationslebenszyklus, Persistenz oder UI-Layout ändern.

### Lebenszyklus und portalübergreifende Abhängigkeiten

Durchlaufen Sie den vollständigen Lebenszyklus in einer Wegwerf-Testanwendung (deinstallieren Sie niemals ein aktives Portal bestehender Benutzer allein zum Abhaken einer Checkliste):

- Testen Sie Installation → regulären Zugriff → Deaktivierung oder Deinstallation → abgelehnte Fach-API → Neuinstallation und bestätigen Sie, dass bestehende Geschäftsdaten und Einstellungen nach der Neuinstallation unverändert vorhanden sind.
- Bestätigen Sie bei deklarierten portalübergreifenden `dependencies` (siehe [Server-Erweiterungen](../extensions/server.md)), dass die Installation eines abhängigen Portals vor der Installation seiner Voraussetzung fehlschlägt und ein installiertes abhängiges Portal die Deinstallation seiner Voraussetzung blockiert.
- Bestätigen Sie bei Timern, Listenern oder persistenten Verbindungen aus `start(onStop)` (siehe [Lebenszyklus und Host](../lifecycle-and-host.md)), dass diese bei der Deinstallation und beim regulären Herunterfahren des Servers sauber in LIFO-Reihenfolge freigegeben werden.

### Persistenz und Datengrenzen

Führen Sie Migrationen und Seeds gegen eine Testdatenbank aus – verwenden Sie niemals Produktionsdaten als Test-Fixtures:

- Prüfen Sie Erstellen → Browser-Reload → Lesen, damit Schreibvorgänge Seitenneuladungen sichtbar überstehen.
- Prüfen Sie mit einer gewöhnlichen Fachrolle (niemals `root`) sowie einem eingeschränkten API-Schlüssel, dass unzulässige Datensätze und eingeschränkte Felder weder gelesen noch geändert werden können (siehe [Berechtigungen und Grenzen](../permissions-and-isolation.md)).
- Wenn in der Produktion PostgreSQL oder ein anderer Dialekt zum Einsatz kommt, prüfen Sie das Anwenden und Zurückrollen von Migrationen sowie zentrale Abfragen erneut gegen den Zieldialekt.

### Frontend-Routing, Layout und Styling

Prüfen Sie das reale Browser-Verhalten bei Änderungen an der Portal-UI (siehe [Client-Erweiterungen](../extensions/client.md)):

- **Routing und Reload**: Der direkte URL-Aufruf verschachtelter Routen, ein vollständiger Browser-Reload sowie die Navigation zwischen Startseite und Unterseiten gelingen zuverlässig – auch bei einem Deployment unter einem nicht-root `APP_BASE_PATH`.
- **Responsives Layout und Navigation**: Einklappbare Desktop-Seitenleiste und mobiler Drawer öffnen und schließen sauber; unberechtigte Menüpunkte bleiben ausgeblendet und der direkte Aufruf ihrer URLs bleibt gesperrt.
- **Lokalisierung, Umschalter und gemeinsamer Header**: Lokalisierte Titel und Beschreibungen werden korrekt gerendert, `<PortalSwitcher />` wechselt Portale zuverlässig und gemeinsame Host-Header-Aktionen entsprechen der `headerActions`-Konfiguration.
- **Tailwind-Klassen-Scanning**: Falls neuen Seiten oder Komponenten Tailwind-Stile fehlen, prüfen Sie, dass das Tailwind-Source-Scanning der Host-App `packages/app-portal-*` einschließt.

Sobald Tests und Laufzeitprüfungen bestanden sind, fahren Sie mit [Build und Veröffentlichung](build-and-publish.md) fort.

## Weiterführende Dokumentation

- Portale bauen, Tarballs prüfen, veröffentlichen und Portal-Skills synchronisieren: [Build und Veröffentlichung](build-and-publish.md)
- Zu testende Portal-Berechtigungsgrenzen und Lebenszyklusübergänge: [Berechtigungen und Grenzen](../permissions-and-isolation.md), [Lebenszyklus und Host](../lifecycle-and-host.md)
- Allgemeine Plugin-Testschichten und Praktiken vor der Auslieferung: [Plugins entwickeln › Testen](../../plugins/delivery/testing.md)
