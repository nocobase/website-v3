---
title: Server-Erweiterungen
metaDescription: "Entwickeln Sie NocoBase-3-Portal-Server-Pakete rund um defineServerPlugin, registrieren Sie Portale und Berechtigungsressourcen im PortalProvider, stellen Sie Fach-APIs unter /api/portals/<key> mit definePortalApiRoutes bereit und kooperieren Sie portalübergreifend mit ServiceTokens und Lebenszyklusabhängigkeiten."
---

Die Serverseite eines Portals nutzt den Standard-Container, das Routing und die asynchrone Laufzeit von NocoBase-3-Server-Plugins weiter und ergänzt sie um portalspezifische Verträge für die Portal-Center-Registrierung, den Dispatch-Namespace `/api/portals/<key>`, Berechtigungsoberflächen sowie portalübergreifende Zusammenarbeit. Allgemeine Funktionen von Server-Plugins finden Sie unter [Server-Erweiterungen](../../plugins/extensions/server.md), [Routen und APIs](../../app/server/routes.md) und in der [HTTP-API-Referenz](../../reference/http-api.md); Details zu Berechtigungen, Datenbankaufgaben und Browser-Aufrufen bieten [Berechtigungen und Grenzen](../permissions-and-isolation.md), [Datenbankerweiterungen](database.md) und [Client-Erweiterungen](client.md).

## Server-Einstiegspunkt und Registrierung eines Portals

### Einstiegsdefinition in `server/plugin.ts`

Deklarieren Sie die Server-Beiträge des Portals statisch in `server/plugin.ts` mit `defineServerPlugin` und re-exportieren Sie die Definition als Default-Export aus `server/index.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';
import serviceProviders from './providers/index.js';
import routes from './routes.js';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-portal-inventory',
  baseDir: path.resolve(import.meta.dirname, '..'),
  serviceProviders,
  routes: [routes],
  database: {
    connections: {
      main: {},
    },
  },
});

export default plugin;
```

- `packageName` muss mit `name` in `package.json` übereinstimmen und identifiziert sowohl das Portal als auch den Eigentümer seiner Laufzeitressourcen.
- `baseDir` verwendet stets `path.resolve(import.meta.dirname, '..')` und zeigt im Quellcode-Modus auf das Paketstammverzeichnis sowie in der kompilierten Datei `dist/server/plugin.js` auf `dist/`.
- Über Portal-Registrierung und Portal-Routen hinaus kann ein Portal sämtliche Standardfunktionen eines Server-Plugins wiederverwenden – einschließlich DI-Container, Hintergrundjobs und Queue-Consumer über `serviceProviders`, Server-`locales` und Deklarationen für Konfigurationsabschnitte (siehe [Server-Erweiterungen](../../plugins/extensions/server.md), [Datenbankerweiterungen](database.md), [Konfigurationserweiterungen](configuration.md) und [Internationalisierungserweiterungen](i18n.md)).
- Registrieren Sie Portal-Pakete in `server/plugins.ts` der Host-Anwendung immer **nach** `@nocobase/app-plugin-multi-portal/server`; andernfalls schlägt das Auflösen von `portalCenterServiceToken` beim Start fehl.

### Portal und Geschäftsressourcen im `PortalProvider` registrieren

In `server/providers/portal-provider.ts` registriert `PortalProvider` die Portaldefinition synchron in `register()` und deklariert die fachlichen Berechtigungsressourcen in `boot()`:

```ts
// server/providers/portal-provider.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import {
  portalFromPackage,
  portalSurface,
} from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };
import { MATERIALS_RESOURCE, PORTAL_ID } from '../access.js';

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      // Optional: dependencies: ['@nocobase/app-portal-shared'],
      // Optional: async start(onStop) { ... },
    });
  }

  public override async boot(): Promise<void> {
    this.app.container.resolve(authorizationToken).resources.define({
      id: MATERIALS_RESOURCE,
      surface: portalSurface(PORTAL_ID),
      title: { key: 'operations.materials', ns: PORTAL_ID },
      collection: 'invMaterials',
      recordAccess: ['allRecords', 'customFilter'],
      usedOn: [`portal:${PORTAL_ID}/materials`],
      actions: {
        view: {
          title: { key: 'actions.view', ns: PORTAL_ID },
          agentDefault: true,
        },
        create: {
          title: { key: 'actions.create', ns: PORTAL_ID },
          requires: ['view'],
        },
        update: {
          title: { key: 'actions.update', ns: PORTAL_ID },
          requires: ['view'],
        },
      },
    });
  }
}
```

- **Portal und Surface synchron in `register()` registrieren**: Der Aufruf `portalCenterServiceToken.register(...)` prüft die Metadaten aus `package.json` und registriert automatisch die Berechtigungsoberfläche `portalSurface(PORTAL_ID)` (`portal:<portalId>`). Halten Sie `register()` frei von Netzwerk-I/O, Datenbank-Schreibzugriffen, Timern oder Abonnements.
- **Geschäftsressourcen in `boot()` deklarieren**: Definieren Sie jede Geschäftsressource über `authz.resources.define(...)` auf `portalSurface(PORTAL_ID)`. Jede Prüfung auf diese Aktionen – ob über Portal-Routen, API-Schlüssel oder In-App-Agenten – erzwingt dann automatisch Installation, Aktivierungsstatus, Host-Policy-Berechtigung (Entitlement) und den Portal-Hauptschalter (siehe [Berechtigungen und Grenzen](../permissions-and-isolation.md)).
- **`dependencies` und `start(onStop)`**: Übergeben Sie optionale `dependencies` für vorausgesetzte Portale sowie `start(onStop)` für langlebige Laufzeitressourcen direkt im Aufruf von `register(...)`; Informationen zu Lebenszyklus-Sperren und Aufräumreihenfolge finden Sie unter [Lebenszyklus und Host](../lifecycle-and-host.md).

## Fach-APIs unter `/api/portals/<key>`

### Der Dispatch-Namespace `/api/portals/<key>`

Multi-Portal besitzt den Dispatch-Namespace `/api/portals/*` (`portalApiPrefix = '/api/portals'`), während seine eigenen administrativen Endpunkte (Portalkatalog, Installation, Aktivieren/Deaktivieren und My portals) unter `/api/portalCenter/*` liegen:

- **Gegen andere Plugins reserviert**: Beim Start prüft Multi-Portal alle Routenbeiträge und bricht den Start unter Nennung des betroffenen Plugins ab, wenn ein anderes Plugin außerhalb von `definePortalApiRoutes` eine Route unter `/api/portals` oder `/api/portals/*` registriert.
- **Reine Präfixe liefern nichts aus**: Anfragen an das nackte `/api/portals` oder `/api/portals/<key>` liefern `404`. Portal-Endpunkte müssen auf Unterpfaden unterhalb von `/api/portals/<key>/...` liegen.
- **`nocobase.portal.key` stabil halten**: `nocobase.portal.key` in `package.json` bestimmt `/portals/<key>`, `/api/portals/<key>/*` sowie den camelCase-Präfix von `operationId`. Eine Änderung nach der Veröffentlichung verschiebt sämtliche API-Endpunkte und gespeicherte Seiten-Lesezeichen.

### Portal-Routen mit `definePortalApiRoutes` definieren

Deklarieren Sie Portal-Endpunkte in `server/routes.ts` mit `definePortalApiRoutes` aus `@nocobase/app-plugin-multi-portal/server/http` und registrieren Sie sie in `server/plugin.ts` als `routes: [routes]`. Schreiben Sie Pfade relativ zu `/api/portals/<key>` und verwenden Sie `Hono<PortalApiEnv>()`, damit Handler typisierten Zugriff auf `c.var.portal` (`PortalDefinition`) und `c.var.authz` erhalten:

```ts
// server/routes.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import {
  definePortalApiRoutes,
  type PortalApiEnv,
} from '@nocobase/app-plugin-multi-portal/server/http';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import {
  apiErrorResponses,
  apiValidator,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import manifest from '../package.json' with { type: 'json' };
import { MATERIALS } from './access.js';

interface MaterialRow {
  id: string;
  code: string;
  name: string;
  stock: number;
}

const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

const materialSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  stock: z.number(),
});

const routes: AppApiRouteContribution<AppPluginApplication> =
  definePortalApiRoutes({
    manifest,
    createRouter: ({ container }) => {
      const authz = container.resolve(authorizationToken);
      const db = container.resolve(databaseManagerToken);

      return new Hono<PortalApiEnv>().get(
        '/materials', // Gemountet unter GET /api/portals/inventory/materials
        authz.guard(MATERIALS.view),
        describeRoute({
          tags: ['Inventory'],
          operationId: 'inventoryListMaterials',
          summary: 'Materialien auflisten',
          description: 'Erfordert die Aktion view für inventory.materials.',
          responses: {
            200: listResponse(materialSchema),
            ...apiErrorResponses,
          },
        }),
        apiValidator('query', listQuery),
        async (c) => {
          // Zeilen- und Feldrichtlinien für diesen Aufrufer auflösen (Rolle, API-Schlüssel oder Agent)
          const policy = await c.var.authz.policy(MATERIALS.view);
          const repository = db
            .repository<MaterialRow>('invMaterials')
            .withPolicy(policy);
          const { page, pageSize } = c.req.valid('query');
          const [data, total] = await Promise.all([
            repository.findMany({
              limit: pageSize,
              offset: (page - 1) * pageSize,
            }),
            repository.count({}),
          ]);
          return c.json({
            data,
            meta: { total, portalId: c.var.portal.id },
          });
        },
      );
    },
  });

export default routes;
```

### Start-Validierung von Routen und OpenAPI-Vertrag

Befolgen Sie innerhalb von `/api/portals/<key>` die [HTTP-API-Referenz](../../reference/http-api.md) der Anwendung so, als wäre dieser Präfix das eigene `/api` des Portals:

- **Kein redundanter Namespace**: Verwenden Sie `/materials`, nicht `/inventory/materials`.
- **Benennung und Reihenfolge**: Verwenden Sie Pfadsegmente in camelCase und Ressourcennamen im Plural; deklarieren Sie feste Pfade vor `:id`-Pfaden; bilden Sie Datensatzaktionen als `POST /materials/:id/approve` und nicht-ressourcenbezogene Berechnungen als `/calculateStock` ab.
- **Antwort-Envelopes und Validierung**: Geben Sie `{ data }` für einzelne Einträge und `{ data, meta }` für Listen zurück, validieren Sie Eingaben mit `apiValidator` und werfen Sie im Fehlerfall `ApiError`.
- **OpenAPI und `operationId`-Präfix**: Annotieren Sie jede Route mit `describeRoute`, verwenden Sie den Portalnamen in `tags` und benennen Sie die erforderliche Berechtigung in `description`. Jede `operationId` muss mit dem Portal-Schlüssel in camelCase gefolgt von einem großgeschriebenen Verb beginnen (`^<camelCaseKey>[A-Z][a-zA-Z0-9]*$` – zum Beispiel `inventory` -> `inventoryListMaterials`, `sales-crm` -> `salesCrmGetOrder`) und anwendungsweit eindeutig sein.
- **Automatische OpenAPI-Registrierung**: `definePortalApiRoutes` registriert den Router über `apiDocsToken.addApiRouter(...)`, sodass Routen in der OpenAPI- und Swagger-Dokumentation erscheinen und mit `pnpm nocobase openapi check --all` sowie `findUndeclaredApiRoutes(app)` geprüft werden können.

Der Start schlägt sofort unter Nennung des verursachenden Portal-Pakets fehl, wenn eine dieser Prüfungen verletzt wird:

1. Die Host-Anwendung hat das Multi-Portal-Server-Plugin (`portalCenterServiceToken`) nicht registriert.
2. Zwei Portale verwenden denselben Portal-API-Schlüssel, oder zwei verschiedene Schlüssel fallen auf denselben camelCase-`operationId`-Präfix zusammen (etwa `sales-1` und `sales1`).
3. Eine Route wird direkt auf dem nackten Präfix `/api/portals/<key>` registriert.
4. Eine deklarierte, nicht versteckte Route hat keinen oder einen ungültigen `operationId`-Präfix oder kollidiert mit einer `operationId` an anderer Stelle in der Anwendung.
5. Dieselbe Kombination aus HTTP-Methode und Pfadsignatur wird im selben Portal doppelt registriert (auch bei unterschiedlichen Parameternamen).

## Vorprüfungs-Pipeline des Dispatchers und Fehlerdomänen

### Vierstufige Vorprüfungs-Pipeline

Bevor der Dispatcher unter `/api/portals/:key/*` eine Anfrage an den Hono-Router des Portals weiterleitet, durchläuft er vier Prüfungen in fester Reihenfolge und bewahrt dabei URL-kodierte Pfadsegmente sowie den Header `X-Request-Id`:

| Schritt | Prüfung | Fehlerantwort (Status, `domain`, `reason`) |
| --- | --- | --- |
| 1 | Authentifizierung über `authenticationToken.required({ scopedKeys: true })` (Sitzungen, eingeschränkte API-Schlüssel und Agent-Tokens) | `401`, `portalCenter`, `PORTAL_AUTHENTICATION_REQUIRED` |
| 2 | Registrierung des Portal-Routers, passende Portaldefinition und abgeschlossene Installation (`requireInstalled`) | `404`, `portalCenter`, `PORTAL_NOT_AVAILABLE` |
| 3 | Portal-Hauptschalter `c.var.authz.can(portalAccess(portal.id))` (einschließlich eingeschränkter API-Schlüssel-Scopes) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |
| 4 | Aktivierungsstatus des Portals (`installation.enabled !== false`) und Host-Policy-Berechtigung (`getPolicy(portal.id).entitled`) | `403`, `portalCenter`, `PORTAL_ACCESS_DENIED` |

Nach der Weiterleitung an den Portal-Router gilt:

1. **Geschäftsberechtigung vor der Validierung erzwingen**: Platzieren Sie `authz.guard(...)` vor `apiValidator(...)`, damit unberechtigte Aufrufer Eingabeschemata nicht ausforschen können.
2. **Zeilen- und Felddatenrichtlinien anwenden**: Rufen Sie `await c.var.authz.policy(...)` auf und übergeben Sie die Richtlinie an `db.repository(...).withPolicy(policy)`. Prüfen Sie in Server-Endpunkten niemals Seitenberechtigungen (`pageAccess`) – diese gelten ausschließlich für menschliche Browser-Sitzungen.

### Fehlerdomänen und Konventionen für Fachfehler

- **Reservierte Dispatcher-Gründe**: Innerhalb der Domäne `portalCenter` sind die Gründe `PORTAL_AUTHENTICATION_REQUIRED` (`401`), `PORTAL_ACCESS_DENIED` (`403`) und `PORTAL_NOT_AVAILABLE` (`404`) für die portalweiten Ablehnungssignale des Dispatchers reserviert.
- **Portal-eigene Fachfehler**: Eigene `ApiError`-Fehler aus Portal-Routen verwenden `domain: 'portalCenter'` mit einem portalweit eindeutigen `reason`-Präfix (wie `INVENTORY_MATERIAL_NOT_FOUND` oder `INVENTORY_STOCK_INSUFFICIENT`), das weder mit dem Dispatcher noch mit anderen Portalen kollidiert.
- **Durchgereichte Fehler anderer Plugins**: Fehler, die aus anderen Plugins oder externen Integrationen durchgereicht werden, behalten ihre ursprüngliche `domain` und `reason` bei – einschließlich durchgereichter `401`-Fehler –, damit der Client sie nicht fälschlich als abgelaufene Portal-Sitzung einordnet.

## Generische Collection-APIs und Grenzen für Root-Routen

- **Generische Collection-APIs (`defineRepositoryApiRoutes`)**: Standard-Collection-CRUD verbleibt bei `defineRepositoryApiRoutes` des Frameworks unter `/api/<collection>/...` (siehe [Repositories](../../app/database/repositories.md)). Beachten Sie, dass generische Collection-Routen durch Collection-Berechtigungen und nicht durch den Portal-Hauptschalter gesteuert werden; Endpunkte, die dem Portal-Hauptschalter und den Portal-Geschäftsoperationen unterliegen sollen, müssen über `definePortalApiRoutes` unter `/api/portals/<key>` bereitgestellt werden.
- **Niemals `/portals/<key>` in Root-Routen belegen**: Nicht-API-Routen, die mit `defineRootRoutes` registriert werden, dürfen niemals unter `/portals/<key>` oder dessen Unterpfaden gemountet werden, da diese ausschließlich für die Client-Seiten des Portals reserviert sind.

## Portal-Services und portalübergreifende Zusammenarbeit

### Domänen-Services mit `ServiceToken` und `ServiceProvider` strukturieren

Wenn ein Portal komplexere Fachlogik oder Persistenz umsetzt, trennen Sie Geschäftslogik über Standard-Server-Provider von HTTP-Routenhandlern (siehe [Services und Container](../../app/server/services-and-container.md)):

```text
packages/app-portal-inventory/
└── server/
    ├── index.ts                    # Exportiert Server-Plugin-Definition und öffentliche ServiceTokens
    ├── plugin.ts                   # defineServerPlugin-Einstieg
    ├── access.ts                   # PORTAL_ID und Prüfungen für Geschäftsaktionen
    ├── routes.ts                   # Portal-API-Routen (definePortalApiRoutes)
    ├── services/
    │   └── materials.ts            # Domänen-Service und Repository-Zugriff (HTTP-unabhängig)
    └── providers/
        ├── index.ts                # Exportiert alle ServiceProvider-Konstruktoren
        ├── portal-provider.ts      # Registriert das Portal und Geschäftsressourcen
        └── materials.ts            # Registriert den Domänen-Service und das ServiceToken
```

- Entkoppeln Sie Domänen-Services in `server/services/` von Hono-Kontexten; beziehen Sie Repositories über `databaseManagerToken` und übergeben Sie Aufrufer-Richtlinien sowie Transaktionen als Methodenargumente.
- Definieren Sie für wiederverwendbare Services das ursprüngliche `ServiceToken` in `server/providers/` oder `server/tokens.ts` und exportieren Sie es aus `server/index.ts`; exportieren Sie das vollständige Array der `ServiceProvider`-Konstruktoren aus `server/providers/index.ts`.
- Verwalten Sie langlebige Hintergrundressourcen (Timer, Abonnements oder persistente Verbindungen) bei der Portalregistrierung in `start(onStop)`, anstatt Laufzeit-Seiteneffekte in `register()` auszulösen (siehe [Lebenszyklus und Host](../lifecycle-and-host.md)).

### Portalübergreifende Service-Zusammenarbeit und Lebenszyklusabhängigkeiten

Mehrere Portale innerhalb eines Hosts greifen häufig auf gemeinsame Stammdaten zu – etwa ein Orders-Portal auf Materialien, die vom Inventory-Portal gepflegt werden. Die Zusammenarbeit zwischen Portalen muss sowohl die Schema-Eigentümerschaft als auch Berechtigungsgrenzen einhalten:

- **Single-Owner-Regel für gemeinsam genutzte Tabellen**: Genau ein Anbieter-Portal besitzt jede gemeinsam genutzte Tabelle samt aller ihrer Migrationen (siehe [Datenbankerweiterungen](database.md)). Konsumierende Portale dürfen weder Migrationen duplizieren noch private interne Dateien des Anbieters importieren.
- **Zugriff über öffentliche Verträge**: Konsumierende Portale lösen das öffentlich exportierte ursprüngliche `ServiceToken` des Anbieters auf oder rufen dessen authentifizierte HTTP-API auf.
- **npm-Paketabhängigkeiten deklarieren**: Importiert ein Konsument zur Laufzeit das `ServiceToken` oder gemeinsame Typen eines Anbieters, muss dieses Paket in `peerDependencies` oder `dependencies` der `package.json` deklariert werden.
- **Derselbe Prozess ersetzt keine Autorisierung**: Ein gemeinsamer Prozess oder eine gemeinsame Datenbank umgeht niemals Zugriffsprüfungen. Gemeinsame Services und Endpunkte müssen weiterhin Aufruferidentität, Portalverfügbarkeit und Datenbereich erzwingen.

Übergeben Sie in `PortalProvider.register()` des konsumierenden Portals die IDs der vorausgesetzten Portale (vollständige Paketnamen) in `dependencies`:

```ts
// packages/app-portal-orders/server/providers/portal-provider.ts
import { portalCenterServiceToken } from '@nocobase/app-plugin-multi-portal/server';
import { portalFromPackage } from '@nocobase/app-plugin-multi-portal/shared';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';
import manifest from '../../package.json' with { type: 'json' };

export class PortalProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = manifest.name;

  public override register(): void {
    this.app.container.resolve(portalCenterServiceToken).register({
      ...portalFromPackage(manifest),
      defaultInstalled: false,
      dependencies: ['@nocobase/app-portal-inventory'],
    });
  }
}
```

Die Deklaration von `dependencies` erzwingt die folgenden Lebenszyklusregeln:

| Garantie | Verhalten |
| --- | --- |
| Installationsreihenfolge | Jedes vorausgesetzte Portal muss bereits den Status `installed` haben, bevor das abhängige Portal installiert werden kann |
| Deinstallationsschutz | Ein vorausgesetztes Portal kann nicht deinstalliert werden, solange ein installiertes abhängiges Portal es benötigt; deinstallieren Sie zuerst die abhängigen Portale |
| Keine Zyklen | Zyklische Portalabhängigkeiten werden bei der Lebenszyklusvalidierung abgelehnt |

Beachten Sie, was `dependencies` **nicht** bewirkt:

- Es gewährt Aufrufern keinen Zugriff auf das vorausgesetzte Portal oder dessen Geschäftsdaten.
- Es konfiguriert keine Datenbankverbindungen und teilt keine Migrationen für den Konsumenten.
- Es ersetzt nicht die Deklaration von npm-`dependencies` oder `peerDependencies` in `package.json`.

Server-Integrationstests für anonyme, nicht installierte, ohne Hauptschalter oder ohne Geschäftsaktion ausgeführte sowie erlaubte Aufrufe und `findUndeclaredApiRoutes(app)` finden Sie unter [Testen](../delivery/testing.md).

## Weiterführende Dokumentation

- Portal-Seiten, Navigation und `usePortalApi()`-Aufrufe entwickeln: [Client-Erweiterungen](client.md)
- Portal-Migrationen, Datenbankausführung im Lebenszyklus und Eigentumsregeln für Tabellen: [Datenbankerweiterungen](database.md)
- Portal-Zugriffsschalter, Datensatzrichtlinien und Host-Lebenszyklus: [Berechtigungen und Grenzen](../permissions-and-isolation.md), [Lebenszyklus und Host](../lifecycle-and-host.md)
- Portal-Berechtigungsstufen und Prüfungen auf undeklarierte Routen testen: [Testen](../delivery/testing.md)
