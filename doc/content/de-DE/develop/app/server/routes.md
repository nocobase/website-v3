---
title: "Routen"
metaDescription: "Erstellen Sie eigene Business-APIs, Repository-Daten-Endpoints und Web-Routen in NocoBase 3: Request-Validierung, idempotente Schreiboperationen mit executeIdempotentMutation, ApiError, globale Request-Limits, sicheres Überschreiben von Plugin-Routen sowie OpenAPI-3.1- und CLI-Vertragsprüfungen."
---

NocoBase 3 strukturiert das serverseitige HTTP-Routing auf Basis von Hono und führt eigene Business-APIs, deklarative Repository-Daten-Endpoints sowie browserorientierte Web-Routen über eine einheitliche Einbindungs-Pipeline zusammen. Diese stellt automatisch Request-IDs, Fehlerkonvertierung, Rate Limiting, Timeouts, Schutz vor übergroßen Request-Bodies, Kollisionsprüfungen beim Start und statische OpenAPI-3.1-Verifizierung bereit.

> [!TIP]
> Die vollständige HTTP-Protokollspezifikation samt Fehlercode-Verzeichnis finden Sie unter [HTTP-API-Spezifikation](../../reference/http-api.md). Zur zugrunde liegenden `/api`-Routen-Deduplizierung und In-Place-Override-Pipeline siehe [Plugin-Assemblierung](../../framework/plugin-assembly.md). Frontend-Seiten und Navigation gehören zu den Client-Routen; siehe [Seiten und Menüs](../client/pages-and-menus.md).

## Routentypen und Einbindungskonventionen

### Drei Routen-Factories

| Routen-Factory (`@nocobase/app-server/router`) | Mount-Punkt | Am besten geeignet für |
| --- | --- | --- |
| `defineApiRoutes(factory)` | Einheitlicher `/api`-Sub-Router | Eigene geschäftliche JSON-APIs, Streaming-Antworten, tabellenübergreifende Orchestrierung und idempotente Schreiboperationen |
| `defineRepositoryApiRoutes(options)` | `/api/{name}/{action}` (`POST`) | Standardabfragen auf Collections, Aggregationen, Streaming-Lesezugriffe und Einzelzeilen-Mutationen |
| `defineRootRoutes(factory)` | Root-Router `/` (nach `/api`, vor dem SPA-Fallback) | HTML-Seiten, Weiterleitungen, App-Manifeste (wie `/manifest.webmanifest`) und Download-Links |

### Einstiegspunkt zum Einbinden, Basispfad und reservierte Präfixe

In der Standardvorlage definiert `server/routes/index.ts` bereits inline `manifest` (`/manifest.webmanifest`) für die Installation auf dem mobilen Startbildschirm und Web Push. Hängen Sie neue Routenmodule einfach an dasselbe exportierte Array an:

```ts
// server/routes/index.ts
import type { Application } from '@nocobase/app-server/application';
import type { AppRouteContribution } from '@nocobase/app-server/router';
import { orderApiRoutes } from './orders.js';

// Die Inline-Definition der manifest-Route aus der Standardvorlage beibehalten
const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderApiRoutes,
];

export default routes;
```

Das Framework bindet am `/api`-Router automatisch `requestIdMiddleware()`, `noSniffMiddleware()`, über `app.addApiMiddleware()` registrierte Erweiterungs-Middlewares, den globalen Request-Schutz (Rate Limit -> Timeout -> Body-Limit) sowie einen Fallback `404 ROUTE_NOT_FOUND` und eine einheitliche Fehlerbehandlung (`toApiError`) ein. Beachten Sie beim Schreiben von Pfaden zwei Grenzen:

- **Schreiben Sie Pfade stets relativ ohne `APP_BASE_PATH`**: Verwenden Sie `/orders` oder `/manifest.webmanifest`. Im Produktivbetrieb entfernt der eingebundene Runtime-Adapter eingehende Präfixe automatisch und schreibt relative `Location`-Header bei `301`-, `302`-, `303`-, `307`- und `308`-Weiterleitungen um. Beachten Sie, dass direkte Aufrufe von `app.fetch()` in Unit-Tests den Basispfad-Adapter nicht durchlaufen.
- **Belegen Sie keine reservierten `/api`-Präfixe**: `/api/auth`, `/api/healthz`, `/api/swagger` und `/api/cli` sind vom Framework reserviert; weder eigene Routen noch Repository-Freigabenamen (`name`) dürfen sie verwenden.

## Eigene APIs schreiben

### Request-Validierung, Autorisierungs-Guards und Standardantworten

Setzen Sie Middlewares für geschützte eigene APIs in einer festen Reihenfolge zusammen: **Authentifizierung -> fachlicher Autorisierungs-Guard -> `describeRoute()` -> `apiValidator()` -> Handler**.

`apiValidator(target, schema, options?)` unterstützt sechs Ziele: `param`, `query`, `json`, `header`, `form` und `cookie` (mit optionalem `{ media }` zur Angabe des Medientyps). Validierungsfehler liefern automatisch `400 INVALID_ARGUMENT` mit `fieldViolations`, und `400`-Antworten werden automatisch ins OpenAPI-Dokument aufgenommen (die Dokumentationsschicht lässt die drei Standard-Header `accept`, `authorization` und `content-type` automatisch aus).

```ts
// server/routes/orders.ts
import type { Application } from '@nocobase/app-server/application';
import {
  authenticationToken,
  credentialRouteSecurity,
  type AuthEnv,
} from '@nocobase/app-plugin-authentication/server';
import {
  authorizationToken,
  type AuthorizationEnv,
} from '@nocobase/app-plugin-authorization/server';
import {
  ApiError,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
} from '@nocobase/app-server/router';
import { databaseManagerToken } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    status: z.string(),
  })
  .meta({ ref: 'Order' });

const ListOrdersQuerySchema = z.object({
  status: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ORDERS_VIEW ist eine Ressourcen-Aktionskonstante aus dem Autorisierungsmodul Ihrer Anwendung; siehe Autorisierung
export const orderApiRoutes = defineApiRoutes<Application>((app) => {
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const db = app.container.resolve(databaseManagerToken);
  const router = new Hono<AuthEnv & AuthorizationEnv>();

  router.get(
    '/orders',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'List orders',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: {
        200: listResponse(OrderSchema),
        ...apiErrorResponses,
      },
    }),
    apiValidator('query', ListOrdersQuerySchema),
    async (c) => {
      const { status, page, pageSize } = c.req.valid('query');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const repo = db.repository('orders').withPolicy(policy);
      const filter = status ? { status } : undefined;
      const [items, total] = await Promise.all([
        repo.findMany({ filter, limit: pageSize, offset: (page - 1) * pageSize }),
        repo.count({ filter }),
      ]);
      return c.json({ data: items, meta: { page, pageSize, total } });
    },
  );

  // Detail-Endpoints nutzen dataResponse(OrderSchema) und apiValidator('param', ...); bei fehlendem Datensatz ApiError werfen
  router.get(
    '/orders/:id',
    auth.required({ scopedKeys: true }),
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'getOrder',
      summary: 'Get an order',
      security: credentialRouteSecurity,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('param', z.object({ id: z.string().min(1) })),
    async (c) => {
      const { id } = c.req.valid('param');
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const order = await db.repository('orders').withPolicy(policy).findOne({ filter: { id } });
      if (!order) {
        throw new ApiError({
          status: 'NOT_FOUND',
          reason: 'ORDER_NOT_FOUND',
          domain: 'orders',
          message: 'Auftrag nicht gefunden.',
        });
      }
      return c.json({ data: order });
    },
  );

  return router;
});
```

- Einfache `z.object(...)`-Schemas erlauben in OpenAPI standardmäßig zusätzliche Eigenschaften; verwenden Sie `z.strictObject(...)`, wenn Sie `additionalProperties: false` benötigen. Heben Sie wiederverwendbare Schemas mit `.meta({ ref: 'Order' })` nach `components.schemas`.
- Verwenden Sie `dataResponse()`, `listResponse()` und `emptyResponse()` für Detail-, Listen- und leere Antworten sowie `apiErrorResponses` oder `apiErrorResponse(status, description)` für Fehlerantworten. Lagern Sie komplexe Geschäftslogik in Geschäftsservices aus; siehe [Services und Container](services-and-container.md).

### Idempotente Schreiboperationen mit executeIdempotentMutation

Für schreibende Endpoints wie das Anlegen, Freigeben oder Abrechnen, die bei Netzwerk-Wiederholungen keinesfalls doppelt ausgeführt werden dürfen, verwenden Sie `executeIdempotentMutation()`. Gestützt auf die Tabelle `mutationReceipts` auf derselben Datenbankverbindung garantiert die Funktion Idempotenz innerhalb einer einzigen Transaktion:

```ts
import {
  ApiError,
  executeIdempotentMutation,
} from '@nocobase/app-server/router';

const idempotencyKey = c.req.header('Idempotency-Key');
if (!idempotencyKey) {
  throw new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'OPERATION_KEY_REQUIRED',
    domain: 'orders',
    message: 'Der Header Idempotency-Key ist erforderlich.',
  });
}

const { data, replayed } = await executeIdempotentMutation({
  connection: db.connection('main'),
  key: idempotencyKey,
  principal: `${app.appName}:${user.id}`,
  operation: 'orders:create',
  input: body,
  authorize: async () => {
    await c.var.authz.policy(ORDERS_CREATE);
  },
  authorizeReplay: async (result) => {
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    const visible = await db
      .repository('orders')
      .withPolicy(viewPolicy)
      .exists({ filter: { id: result.id } });
    if (!visible) {
      throw new ApiError({
        status: 'PERMISSION_DENIED',
        reason: 'REPLAY_FORBIDDEN',
        domain: 'orders',
        message: 'Sie können den erstellten Auftrag nicht mehr einsehen.',
      });
    }
  },
  execute: async (tx) => {
    // Eine Policy mit on: 'create' hat standardmäßig read: false; kombinieren Sie sie mit einer autorisierten Lesepolicy, damit createOne() die erstellte Zeile zurücklesen kann
    const createPolicy = await c.var.authz.policy(ORDERS_CREATE);
    const viewPolicy = await c.var.authz.policy(ORDERS_VIEW);
    return tx
      .repository('orders')
      .withPolicy({ ...createPolicy, read: viewPolicy.read })
      .createOne({ values: { ...body, ownerId: user.id } });
  },
});

c.header('Idempotency-Replayed', replayed ? 'true' : 'false');
return c.json({ data }, replayed ? 200 : 201);
```

Wichtige Laufzeitdetails:

- **Validierungsreihenfolge und Schlüsselformat**: Zuerst läuft `authorize()`, anschließend wird das Format des Operationsschlüssels `<13-stelliger ms-Zeitstempel>.<UUID v4>` geprüft. Ungültige Schlüssel liefern `400 INVALID_OPERATION_KEY`, Schlüssel älter als 24 Stunden `400 OPERATION_EXPIRED`, Schlüssel mehr als 60 Sekunden vor der Serveruhr `400 OPERATION_CLOCK_SKEW`, und die Wiederverwendung eines Schlüssels mit abweichendem Eingabe-Digest liefert `409 OPERATION_CONFLICT`.
- **JSON-Roundtrip beim ersten Durchlauf**: Der Rückgabewert von `execute()` durchläuft bereits beim ersten Aufruf `JSON.parse(JSON.stringify(data))` (wobei `Date`-Werte zu ISO-Zeichenketten werden), sodass Erstantwort und wiederholte Antwort exakt übereinstimmen.
- **Automatische Bereinigung**: Der `SubmissionProvider` der Standardvorlage registriert `repositoryIdempotencyToken` und ruft automatisch stündlich `pruneMutationReceipts()` auf, um abgelaufene Quittungen zu löschen.

## Repository-Daten-Endpoints bereitstellen

### Collection-Konfiguration, Policy-Bindung und neun Aktionen

Wenn ein Endpoint im Wesentlichen Standard-Datenoperationen auf einer einzelnen Collection bereitstellt, mounten Sie mit `defineRepositoryApiRoutes()` schnell `POST /api/{name}/{action}`. Es werden neun Aktionen unterstützt: `findMany`, `findOne`, `count`, `exists`, `aggregate`, `groupBy`, `createOne`, `updateOne` und `deleteOne`:

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const catalogRepoRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'products',
      collection: 'products',
      connection: 'main',
      policy: {
        read: { scope: true, fields: ['id', 'sku', 'name', 'price'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
        exists: {},
        aggregate: {},
        groupBy: {},
      },
    },
  ],
});
```

- **Dynamische Policies und geschäftliche Autorisierung**: Neben einer statischen `policy` können Sie `principal(context)` zusammen mit `policy: (principal) => RepositoryPolicy` angeben (ein leerer `principal` liefert `403 PRINCIPAL_REQUIRED`) oder `authz.database.authorizeRepository()` nach der Authentifizierungs-Middleware einbinden, um Rollen-Policies dynamisch zu injizieren (siehe [Autorisierung](authorization.md#repository-endpoints-autorisieren)). Policies dürfen `ref()` nicht verwenden.
- **Sicherheits- und Größenbeschränkungen**: Jeder Repository-Endpoint verlangt `Content-Type: application/json` (sonst `415 UNSUPPORTED_MEDIA_TYPE`), setzt ein integriertes Limit von **1 MiB** für den Request-Body durch (`413 BODY_TOO_LARGE`), lehnt `idempotencyKey` im JSON-Body ab (verwenden Sie stattdessen den Header `Idempotency-Key`) und validiert `computedFields` gegen die Spalten der Collection.

### Streaming-Lesezugriffe, Antwortunterschiede und Idempotenz-Quittungen

- **Standard-Seitenlimit**: `findMany` setzt `maxLimit` standardmäßig auf **`100`**; lässt ein Request `limit` weg, gilt standardmäßig `maxLimit`.
- **NDJSON-Streaming-Lesezugriffe**: Das Senden von `Accept: application/x-ndjson` an `POST /api/{name}/findMany` schaltet auf eine Streaming-NDJSON-Antwort um, die zeilenweise `{"type":"record","data":...}` ausgibt und mit `{"type":"end"}` oder `{"type":"error","error":...}` abschließt.
- **Rückgabewert von `findOne` (HTTP vs. Client)**: Wird kein Datensatz gefunden, liefert der HTTP-Endpoint `200` mit `{ "data": null }`; beim Aufruf über `@nocobase/api-client` (`api.repository('products').findOne(...)`) wandelt der Client `null` automatisch in `undefined` um.
- **Quittungen für Schreiboperationen**: Bei aktiviertem `repositoryIdempotencyToken` enthalten Schreibantworten immer den Header `Idempotency-Replayed: true | false`, und Replays prüfen sowohl den Policy-Digest als auch die aktuelle Leseberechtigung (`403 REPLAY_FORBIDDEN`, falls der Zugriff nicht mehr erlaubt ist). Läuft `deleteOne` unter einer nicht tabellenweiten `read`-Policy, liefert es `{ "data": { "deleted": true } }`.

## Web-Routen schreiben

Registrieren Sie browserorientierte HTML-Fragmente, Weiterleitungen oder geschützte Dateidownloads am Root-Router `/` mit `defineRootRoutes`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineRootRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { html } from 'hono/html';

export const publicWebRoutes = defineRootRoutes<Application>(() => {
  const router = new Hono();

  router.get('/status-card', (c) => {
    const title = c.req.query('title') ?? 'Order Service';
    // hono/html verwenden, um interpolierte Werte automatisch zu escapen und XSS zu verhindern
    return c.html(html`<!doctype html>
      <html>
        <body>
          <h1>${title}</h1>
        </body>
      </html>`);
  });

  router.get('/legacy-orders', (c) => c.redirect('/orders', 302));

  return router;
});
```

Führen Sie bei privaten Dateidownloads immer zuerst Authentifizierung und Autorisierung auf dem Server durch und setzen Sie `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` sowie einen sicheren `Content-Disposition`-Header. Verknüpfen Sie niemals vom Client gelieferte Pfade mit Dateisystempfaden auf dem Server; nutzen Sie für Anhänge [Dateispeicher](file-storage.md).

## Fehlerbehandlung, globale Limits und Überschreiben von Plugin-Routen

### `ApiError` und einheitliche Fehlerkonvertierung

Wenn ein Service oder eine Route `ApiError` wirft (erforderlich: `status`, `reason`, `domain`, `message`; optional: `httpStatus`, `localizedMessage`, `fieldViolations`, `metadata`), gibt der `/api`-Fehlerhandler automatisch den einheitlichen Antwort-Envelope inklusive `requestId` aus:

- `recognizeApiError()` erkennt automatisch `ApiError`, Hono-`HTTPException`, nicht-interne `RepositoryError` aus `@nocobase/db` (unter Beibehaltung von `fieldViolations` und `metadata`) sowie Ausnahmen mit einem 4xx-`status` (z. B. `AuthorizationDeniedError`).
- Nicht erkannte Ausnahmen werden an der Spitze von `/api` in ein opakes `500 INTERNAL_ERROR` normalisiert, ohne Stacktraces oder interne Details preiszugeben.

### Body-Größe, Timeout und Rate-Limit konfigurieren

Die Datei `server/config/api.ts` der Standardvorlage deklariert globale Schutzparameter für `/api` (alle standardmäßig deaktiviert; Änderungen erfordern einen Neustart):

```yaml
# config.yml
api:
  bodyLimit: 2mb
  timeout: 30s
  rateLimit:
    max: 300
    window: 1m
```

- Die Umgebungsvariablen `API_BODY_LIMIT` und `API_TIMEOUT` überschreiben `api.bodyLimit` bzw. `api.timeout` (`api.rateLimit` besitzt keine integrierte Umgebungsvariable).
- **`bodyLimit`**: Ein Überschreiten des Limits liefert `413` (`status: 'INVALID_ARGUMENT'`, `reason: 'BODY_TOO_LARGE'`).
- **`timeout`**: Ein Überschreiten des Timeouts liefert **`503 UNAVAILABLE`** (`reason: 'REQUEST_TIMEOUT'`), nicht `504`. Eine bereits begonnene Streaming-Antwort wird nicht unterbrochen, und **ein noch im Hintergrund laufender asynchroner Handler lässt sich dadurch nicht abbrechen** (lang laufende Aufgaben sollten Timeouts explizit prüfen oder an [Hintergrundjobs](jobs.md) ausgelagert werden). `/api/healthz` ist vom Timeout ausgenommen.
- **`rateLimit`**: Wendet ein **In-Process-Fixed-Window-Rate-Limiting** pro Client-IP an (verfolgt bis zu 100.000 IPs, wird übersprungen, falls keine Client-IP verfügbar ist, und nimmt `/api/healthz` aus) und liefert `429 RESOURCE_EXHAUSTED` (`reason: 'RATE_LIMITED'` mit `Retry-After`). In Multi-Instanz-Deployments zählt jeder Knoten unabhängig; konfigurieren Sie globale Limits an Ihrem API-Gateway oder Reverse-Proxy.

### Plugin-Routen sicher überschreiben

Beim Start führt das Framework eine parameter-normalisierte Kollisionserkennung über alle eingebundenen und weitergeleiteten Routen unter `/api` aus und bricht den Start sofort ab, sobald ein Konflikt auftritt (zur zugrunde liegenden Pipeline siehe [Plugin-Assemblierung](../../framework/plugin-assembly.md)). Wenn Sie den API-Endpoint eines offiziellen Plugins anpassen möchten, verwenden Sie bevorzugt die Eject-CLI:

```bash
pnpm nocobase plugin eject <plugin> --list
pnpm nocobase plugin eject <plugin> <unit>
```

Führen Sie nach dem manuellen Hinzufügen oder Entfernen von Override-Dateien unter `server/overrides/_app/` den Befehl `pnpm nocobase plugin eject --sync` aus, um `server/overrides/index.ts` neu zu erzeugen. Override-Router müssen Middlewares inline an einzelne Routen hängen, dürfen weder `router.use()` noch `router.all()` verwenden und dürfen weder anwendungseigene Routen noch weitergeleitete Routen oder denselben Endpoint doppelt überschreiben; siehe [Quellcode-Anpassung](../../plugins/delivery/source-customization.md).

## OpenAPI-Dokumentation und CLI-Vertragsprüfungen

### `describeRoute`, Sicherheitsdeklarationen und Agent-Zugriff

Importieren Sie `describeRoute()` stets aus `@nocobase/app-server/router`. Sein Feld `security` wirkt direkt an der **Laufzeit-Zugangsdatenprüfung** mit:

- Wenn `auth.required()` oder `auth.optional()` ausgeführt wird, liest das Framework `describeRoute({ security })` **ausschließlich vom Ziel-Endpoint selbst** (auf `router.use(...)` eingebundene Beschreibungen haben keine Wirkung), um zu entscheiden, ob das aktuelle Credential (z. B. ein Agent-`runToken`) für diese Route zulässig ist.
- Routenspezifisches `security` überschreibt globale Standardwerte. Standard-Business-APIs sollten `credentialRouteSecurity` aus `@nocobase/app-plugin-authentication/server` (umfasst `cookieAuth`, `bearerAuth`, `apiKeyAuth` und `runToken`) zusammen mit `auth.required({ scopedKeys: true })` verwenden.
- **Zwei verpflichtende Regeln von `openapi check`**:
  1. Jede Route, die `{ runToken: [] }` akzeptiert, muss zusätzlich `...cliRoute({ action: '<resource>/<action>' })` (oder `requiresAny`) deklarieren; andernfalls schlägt die Prüfung fehl.
  2. Jede anwendungseigene `GET`-Route (auch bei gesetztem `hide: true`) muss entweder `{ runToken: [] }` + `cliRoute` öffnen oder ein nicht-leeres `'x-agent-read-opt-out': '<Begründung>'` setzen.

### Swagger-Dokumentation und automatisierte Vertragstests

Zur Laufzeit können Sie die erzeugte Dokumentation unter `/api/swagger` (interaktive Oberfläche) und `/api/swagger/docs` (JSON-Spezifikation) einsehen; um die Sichtbarkeit über Berechtigungen zu steuern oder eigene Fragmente einzubinden, lösen Sie `apiDocsToken` auf. Führen Sie nach Änderungen an Routen oder Schemas statische Prüfungen und den Export aus:

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all
pnpm nocobase openapi export --output openapi.json
```

Rufen Sie in Anwendungstests `findApiDocumentProblems(app, { applicationOnly: true })` auf, um nicht deklarierte Routen, das Read-only-Opt-in für Agenten, `runToken`-Aktionsbindungen, fehlende oder doppelte `operationId`-, `tags`- und `summary`-Felder sowie die Gültigkeit von `$ref` in einem Durchlauf zu prüfen (zur Einrichtung der Testumgebung siehe [Testen](../testing.md)):

```ts
import { findApiDocumentProblems } from '@nocobase/app-server/router';
import { expect, it } from 'vitest';

it('besteht OpenAPI- und CLI-Vertragsprüfungen', async () => {
  const problems = await findApiDocumentProblems(app, {
    applicationOnly: true,
  });
  expect(problems).toEqual([]);
});
```

## Weiterführende Dokumentation

- Vollständige Referenz zu HTTP-Protokoll und Fehlercodes: [HTTP-API-Spezifikation](../../reference/http-api.md)
- Serverseitige Autorisierungs-Middleware, Rollen-Guards und Datenbereiche: [Autorisierung](authorization.md)
- Komplexe Geschäftslogik in wiederverwendbare Services auslagern: [Services und Container](services-and-container.md)
- Zugrunde liegende `/api`-Routen-Deduplizierung und In-Place-Override-Pipeline: [Plugin-Assemblierung](../../framework/plugin-assembly.md)
- Server-Routen von Plugins ejecten und überschreiben: [Quellcode-Anpassung](../../plugins/delivery/source-customization.md)
