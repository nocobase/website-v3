---
title: HTTP-API-Spezifikation
metaDescription: "Nachschlagewerk zu öffentlichen Import-Einstiegspunkten in NocoBase 3, HTTP-API-URL- und Envelope-Konventionen, Fehlerstatus-Zuordnungen, Zod-Validierung, OpenAPI-describeRoute-Deklarationen, Zugangsdaten-Scoping, Idempotency-Key-Quittungen, Client-Anfragen sowie Server-HTTP- und Konfigurations-APIs."
---

Diese Seite vereint die HTTP-API-Designkonventionen von NocoBase 3 mit einer Kurzreferenz für häufig genutzte öffentliche Laufzeit-APIs rund um HTTP, Client-Anfragen und Konfiguration. Vollständige Signaturen und Überladungen entnehmen Sie den installierten Typdeklarationen. Zu Laufzeit-Lebenszykluskonzepten siehe [Start-Lebenszyklus](../framework/startup-lifecycle.md); zu Routing- und Validierungsabläufen siehe [Routen](../app/server/routes.md); zu Datenabfragen und Repository-Verträgen siehe [Lesen und Schreiben mit Repository](../app/database/repositories.md).

## Öffentliche Import-Einstiegspunkte

| Einstiegspunkt | Gängige Exporte | Zweck |
| --- | --- | --- |
| `@nocobase/app-client` | `createApp`, `useService`, `useApiClient`, `useSubmission`, `useToaster`, `ApiClientError` | Zusammenbau der Client-Laufzeit, Service-Auflösung, API-Anfragen, Schutz vor Doppelübermittlung und Toasts |
| `@nocobase/app-client/plugins` | `defineClientPlugin`, `defineClientPlugins`, `defineAppRoutes`, `defineSystemSettingsRoutes`, `definePersonalSettingsRoutes`, `pageAccess`, `actionAccess` | Client-Plugin-Deklarationen, Anwendungs- und Einstellungsrouten sowie Hilfsfunktionen für Seiten- und Aktionszugriff |
| `@nocobase/app-server/plugins` | `defineServerPlugin`, `defineServerPlugins` | Server-Plugin-Deklarationen |
| `@nocobase/app-server/router` | `defineApiRoutes`, `defineRepositoryApiRoutes`, `defineRootRoutes`, `defineHttpMiddleware`, `describeRoute`, `cliRoute`, `apiValidator`, `ApiError`, `apiErrorHandler`, `dataResponse`, `listResponse`, `emptyResponse`, `apiErrorResponse`, `apiErrorResponses`, `executeIdempotentMutation`, `apiDocsToken`, `cliToken` | HTTP-Endpoints, Validierung, Fehler, OpenAPI-Metadaten, CLI-Hinweise und idempotente Mutationen |
| `@nocobase/app-server/config` | `defineAppConfig`, `defaultAppConfigs`, `envString`, `envInteger`, `envBoolean`, `envStrings` | Serverseitige Konfigurationsabschnitte und Umgebungsvariablen-Zuordnungen |
| `@nocobase/service-provider` | `ServiceProvider`, `ServiceContainer`, `createServiceToken` | Client- und Server-Service-Container sowie Provider-Lebenszyklus |
| `@nocobase/api-client` | `createApiClient`, `ApiClientError` | Eigenständiger Fetch-basierter HTTP- und Remote-Repository-Client |
| `@nocobase/db` | `createDatabaseManager`, `databaseManagerToken`, `isUniqueConstraintViolation`, `repositoryErrorStatuses` | Datenbankverwaltung, Repositories und Fehlerklassifizierung |

Quellverzeichnisse und npm-Paketexporte können voneinander abweichen. Importieren Sie immer aus öffentlichen Einstiegspunkten gemäß `package.json`, niemals aus privaten `src/`- oder Build-Dateien einer Abhängigkeit. Siehe [Kernpakete und Plugins](packages-and-plugins.md) für den Zweck der einzelnen Pakete.

## HTTP-API-Design und URL-Konventionen

Jede Route unter `/api` folgt den API-Designrichtlinien von Google ([aip.dev](https://google.aip.dev)) mit einer Anpassung: Benutzerdefinierte Methoden verwenden einen Schrägstrich (`/orders/{orderId}/cancel`) statt eines Doppelpunkts (`/orders/{orderId}:cancel`). Mit `defineRootRoutes()` deklarierte Root-Routen folgen dem jeweiligen externen Protokoll, das sie bedienen (etwa Webhooks), und sind davon ausgenommen.

### URL-Struktur und Namespaces

- **Segmente in `camelCase`.** Verwenden Sie `/apiKeys` und `/permissionSets`, niemals `/api-keys` oder `/api_keys`. Collection-Segmente sind Substantive im Plural.
- **Plugin-Namespaces:** Die Routen eines Plugins beginnen mit dessen Namespace – dem Paketnamen ohne `app-plugin-`, in `camelCase`, im Singular oder Plural, je nachdem was als Hauptressource natürlich klingt (z. B. `/scheduler/schedules` oder `/notificationInApp/...`). Stimmt der Name der Hauptressource mit dem Plugin-Namen überein, wiederholen Sie ihn nicht (`/users` und `/users/{userId}/disable`, niemals `/users/users`). Anwendungseigene Routen haben keinen Plugin-Namespace (`/orders`).
- **Dispatched- und gehostete Routen:** Plugins, die hinter dem Dispatcher eines anderen Plugins eingebunden sind, behalten Namespace und Fehler-Domain des Hosts bei (z. B. `/authorization/defaultAccess`, `/authorization/sharingRules`, `/authorization/restrictionRules`). Ein dispatchfähiges Plugin darf höchstens einen zusätzlichen Dispatch-Namespace der Form `/{dispatchNamespace}/{hostedKey}/...` besitzen (wie `/portals/{portalKey}/...` bei Multi-Portal), registriert über `apiDocsToken.addApiRouter()`.
- **Reservierte Präfixe:** `/swagger`, `/auth` und `/healthz` sind für die generierte API-Dokumentation, Better Auth und den Health-Check reserviert.
- **Routenrangfolge und Konflikte:** Registrieren Sie feste Segmente vor Pfadparametern (`/orders/archived` vor `/orders/:orderId`) und weisen Sie benutzergewählte IDs ab, die mit festen Geschwistersegmenten kollidieren (`400 INVALID_ARGUMENT`). Doppelte Registrierungen derselben Methode und desselben Pfads lassen den Anwendungsstart fehlschlagen (Parameternamen unterscheiden Routen nicht). Clients URL-kodieren IDs, die `/` oder `:` enthalten.

### Standard- und benutzerdefinierte Methoden

| Operation | Methode | Pfad | Erfolgsantwort |
| --- | --- | --- | --- |
| Liste | `GET` | `/orders` | `200 { data: [], meta }` |
| Einzelabruf | `GET` | `/orders/{orderId}` | `200 { data }` |
| Erstellen | `POST` | `/orders` | `201 { data }` |
| Ausgewählte Felder aktualisieren | `PATCH` | `/orders/{orderId}` | `200 { data }` |
| Singleton-Konfiguration ersetzen | `PUT` | `/orders/{orderId}/config` | `200 { data }` |
| Löschen | `DELETE` | `/orders/{orderId}` | `204` (ohne Body) |
| Benutzerdefinierte Methode auf einer Ressource | `POST` | `/orders/{orderId}/cancel` | `200 { data }`, `202` oder `204` |
| Benutzerdefinierte Methode auf einer Collection | `POST` | `/orders/archiveCompleted` | `200 { data }`, `202` oder `204` |

- `GET` darf niemals Zustände ändern, abgelaufene Zeilen löschen oder Sitzungs-Cookies umschreiben. Bereinigungen gehören in Schreibpfade oder geplante Aufgaben.
- `DELETE` trägt keinen Request-Body; übergeben Sie Bestätigungen als Query-Parameter (z. B. `DELETE /users/5?confirm=true`). Asynchrone Löschungen dürfen `202` zurückgeben.
- Verwenden Sie benutzerdefinierte Methoden nur, wenn Standard-CRUD den Vorgang nicht ausdrückt (etwa `deploy`, `enable`, `disable`, `send`, `cancel`). Benennen Sie sie mit einem Verb oder Verb + Substantiv in `camelCase` (`/markRead`, `/batchDelete`), niemals mit Standard-CRUD-Verben (`/getDetails`, `/listAll`), Präpositionen (`/sendToUser`) oder einem `Async`-Suffix (`/deployAsync`). Gegenläufige Operationen erhalten gepaarte Verben (`enable` / `disable`). Jede Operation hat systemweit genau eine kanonische URL.

### Antwort-Envelopes, Paginierung, Sortierung und Filterung

Jede erfolgreiche JSON-Antwort nutzt `{ data }`; jede Liste nutzt `{ data: [...], meta }`. Geben Sie niemals ein nacktes Array oder Objekt zurück und platzieren Sie keine Nutzdatenfelder neben `data`.

- **Paginierung:** Wählen Sie pro Listen-Endpoint genau einen von zwei Stilen:
  - **Cursor-Paginierung** (Feeds und externe Aufrufer): Query-Parameter `pageSize` und `pageToken`; `meta` liefert `nextPageToken` (auf der letzten Seite weggelassen).
  - **Seitenzahl-Paginierung** (Administrationstabellen): Query-Parameter `page` und `pageSize`; `meta` liefert `page`, `pageSize` und `total`.
  - `pageSize` ist standardmäßig `20` und auf `100` begrenzt (dokumentieren Sie jede bewusst höhere Obergrenze im Quellcode).
  - Begrenzte Konfigurationslisten (Rollen, Provider, Vorlagen, Kataloge) dürfen auf Paginierung verzichten, geben aber weiterhin `{ data, meta }` mit mindestens `meta.total` zurück.
- **Suche, Sortierung und Filterung:** Verwenden Sie `q` für die Suche und `orderBy` für die Sortierung. Akzeptieren Sie Mehrfachwert-Filter auf demselben Feld in einer Anfrage (z. B. `GET /orders?status=open,closed`) mit ODER-Semantik, prüfen Sie zulässige Werte und begrenzen Sie die Listenlänge über `apiValidator()`.
- **Datenformate:** IDs sind immer Zeichenketten (Snowflake-IDs überschreiten `Number.MAX_SAFE_INTEGER`), Zeitstempel sind RFC-3339-Zeichenketten (`2026-10-04T08:00:00.000Z`), Wahrheitswerte sind JSON `true` / `false`, und JSON-Feldnamen sind in `camelCase` gehalten.

### Fehler-Envelope und Statuszuordnung

Werfen Sie `ApiError` aus `@nocobase/app-server/router`, statt Fehler-JSON von Hand zu schreiben. Eigene `onError`-Handler auf Routen sollten lediglich domänenspezifische Fehler in `ApiError` übersetzen und alles Übrige an `apiErrorHandler(error, context)` delegieren.

```ts
import { ApiError } from '@nocobase/app-server/router';

throw new ApiError({
  status: 'NOT_FOUND',
  reason: 'ORDER_NOT_FOUND',
  domain: 'orders',
  message: `Order ${orderId} was not found.`,
});
```

Jede fehlgeschlagene `/api`-Antwort liefert diesen Envelope passend zum Antwort-Header `x-request-id`:

```json
{
  "error": {
    "code": 404,
    "status": "NOT_FOUND",
    "reason": "ORDER_NOT_FOUND",
    "domain": "orders",
    "message": "Order 42 was not found.",
    "requestId": "7f1c9a3e-..."
  }
}
```

| `status` | HTTP | Verwendung |
| --- | --- | --- |
| `INVALID_ARGUMENT` | `400` | Fehlerhafte Anfrage oder ungültiges Feld (`fieldViolations: [{ field, description }]`) |
| `FAILED_PRECONDITION` | `400` | Anfrage ist syntaktisch gültig, aber der Ressourcenzustand verbietet die Aktion |
| `UNAUTHENTICATED` | `401` | Fehlende oder ungültige Sitzung bzw. ungültiger API-Schlüssel |
| `PERMISSION_DENIED` | `403` | Aufrufer ist authentifiziert, aber nicht berechtigt |
| `NOT_FOUND` | `404` | Aufrufer ist berechtigt, und die per URL adressierte Ressource existiert nicht |
| `ALREADY_EXISTS` | `409` | Anlegen einer bereits existierenden Ressource (z. B. Verletzung eines Unique-Constraints) |
| `ABORTED` | `409` | Konflikt durch gleichzeitige Änderung (z. B. veraltete Version) |
| `RESOURCE_EXHAUSTED` | `429` | Ratenlimit oder Kontingent überschritten |
| `INTERNAL` | `500` | Unerwarteter Serverfehler (niemals absichtlich werfen) |
| `UNAVAILABLE` | `503` | Vorgelagerte Abhängigkeit nicht verfügbar oder Anfrage-Timeout; späterer Wiederholungsversuch sicher |

- **Status-Ausnahmen:** Ausschließlich `413` (Request-Body überschreitet Routenlimit oder `api.bodyLimit`) und `415` (nicht unterstützter Request-`Content-Type`) überschreiben den HTTP-Status über `INVALID_ARGUMENT` mit `httpStatus`. NocoBase-APIs liefern weder `422` (nutzen Sie `400 INVALID_ARGUMENT` oder `400 FAILED_PRECONDITION`) noch `502` (nutzen Sie `503 UNAVAILABLE`).
- **Envelope-Felder:** `reason` ist ein stabiler Bezeichner in `UPPER_SNAKE_CASE`, eindeutig innerhalb von `domain` (Clients verzweigen auf `reason`, niemals auf `message`). `domain` ist der definierende Plugin-Namespace, der Anwendungsname oder `app` für Framework-Fehler; aus einem anderen Plugin weitergeworfene Fehler behalten die ursprüngliche `domain`. Optionale Felder sind `localizedMessage` (`{ locale, message }`), `fieldViolations` (`[{ field, description }]`) und maschinenlesbare `metadata`.
- **Prüfreihenfolge:** Erzwingen Sie Authentifizierungs- und Autorisierungs-Middleware immer **vor** Existenzprüfungen von Ressourcen und **vor** `apiValidator()`, sodass unberechtigte Aufrufer `403` erhalten, ohne zu erfahren, ob IDs existieren oder welches Schema erwartet wird. Ein fehlendes URL-Ziel liefert `404 NOT_FOUND`; eine fehlende Referenz im Body oder Query liefert `400 INVALID_ARGUMENT` mit einem `fieldViolations`-Eintrag.
- **Vom Framework behandelte Fehler:** Unerwartete Ausnahmen werden zu einem undurchsichtigen `500 INTERNAL` (`INTERNAL_ERROR`). Unbekannte `/api`-Pfade liefern `404 ROUTE_NOT_FOUND`. Repository-Fehler aus `@nocobase/db` bringen ihre eigene Statuszuordnung in `repositoryErrorStatuses` mit (`400`, `403`, `404`, `409` oder opakes `500` bei internen Policy-Fehlern) und sollten unverändert weiterpropagiert werden.

### API-Limits und dokumentierte Ausnahmen

Optionale anwendungsweite `/api`-Limits lassen sich unter `api` in `config.yml` konfigurieren (`api.bodyLimit` → `413 BODY_TOO_LARGE`, `api.timeout` → `503 REQUEST_TIMEOUT`, `api.rateLimit` → `429 RATE_LIMITED` mit `Retry-After`). Routenbezogene Limits können Honos `bodyLimit` zusammen mit `apiErrorHandler` einsetzen.

Die folgenden `/api`-Routen behalten bewusst eigene Protokollformate bei:

- **Repository-Daten-Endpoints** (`defineRepositoryApiRoutes`): `POST /api/{name}/{action}` (wie `findMany`, `createOne`), immer `POST`, um Filterbäume zu transportieren, mit dem Standard-Fehler-Envelope.
- **Datei-Upload-Endpoints**: `POST /api/{name}/uploadOne` und `POST /api/{name}/uploadMany` akzeptieren `multipart/form-data` und nutzen den Standard-Fehler-Envelope.
- **Better-Auth-Routen**: `/api/auth/*` behalten den Vertrag von Better Auth bei.
- **Health-Probe**: `GET /api/healthz` behält das Load-Balancer-Probe-Format bei.
- **Streaming-Antworten**: `text/event-stream` und `application/x-ndjson` behalten nach dem Öffnen ihre Frame-Formate bei, während Fehler vor Beginn des Streams weiterhin den Standard-Fehler-Envelope liefern.

## Eingabevalidierung, OpenAPI und CLI-Hinweise

Validieren Sie jeden Pfadparameter, jeden Query-String und jeden JSON-Body mit Zod über `apiValidator(target, schema)` aus `@nocobase/app-server/router`. Lesen Sie validierte Daten ausschließlich über `context.req.valid(...)` (niemals direkt über `context.req.json()` oder `context.req.query()`):

- JSON-Body: `z.strictObject(...)` – weist unbekannte Felder mit `400 INVALID_INPUT` und `fieldViolations` ab.
- Query-String und Pfadparameter: `z.object(...)`.
- Vermeiden Sie `z.any()`; nutzen Sie `z.unknown()` nur für wirklich frei strukturierte Payloads mit einem erläuternden Kommentar.

Jede von Hand geschriebene `/api`-Route muss sich mit `describeRoute()` aus `@nocobase/app-server/router` deklarieren (niemals direkt aus `hono-openapi`, da dies eine separate Metadaten-Registry erzeugt):

```ts
import {
  apiErrorResponse,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  describeRoute,
} from '@nocobase/app-server/router';

router.post(
  '/orders/:orderId/cancel',
  auth.required(),
  ordersAccess('cancel'),
  describeRoute({
    tags: ['Orders'],
    summary: 'Auftrag stornieren',
    operationId: 'cancelOrder',
    ...cliRoute({
      command: 'order cancel',
      flags: { orderId: { name: 'order' }, reason: { contentFile: true } },
      confirm: 'Auftrag stornieren?',
      action: 'shop.orders/cancel',
    }),
    responses: {
      '200': dataResponse(OrderSchema, 'Der stornierte Auftrag.'),
      ...apiErrorResponses,
      '400': apiErrorResponse(400, 'Der Auftrag ist bereits storniert (`ORDER_NOT_OPEN`).'),
      '404': apiErrorResponse(404),
    },
  }),
  apiValidator('param', OrderParams),
  apiValidator('json', CancelOrderInput),
  async (context) => {
    const { orderId } = context.req.valid('param');
    const input = context.req.valid('json');
    return context.json({ data: await orders.cancel(orderId, input) });
  },
);
```

- **`tags` / `summary` / `operationId`:** `tags` verwendet den Plugin- oder Ressourcennamen in PascalCase. `operationId` ist global eindeutig in `camelCase`: `<pluginNamespace><Verb><Resource>` für Plugins (`schedulerListOccurrences`), `<verb><Resource>` für Anwendungsrouten (`cancelOrder`) oder `<hostedKey><Verb><Resource>` für gehostete Dispatch-Routen (`salesListOrders`).
- **Antwort-Hilfsfunktionen:** Verwenden Sie `dataResponse(schema)`, `listResponse(itemSchema, metaSchema?)`, `emptyResponse()`, `apiErrorResponse(status, description?)` und `apiErrorResponses` (`401`, `403`, `500`). Routen mit `apiValidator()` dokumentieren `400` für Validierungsfehler automatisch.
- **Ausgeblendete Routen (`describeRoute({ hide: true })`):** Nur zulässig für App-Shell-/Bootstrap-Endpoints, reine Browser-OAuth-/Session-Handshakes, die Dokumentationsrouten selbst, Nicht-HTTP-Transports (WebSocket-Upgrades) oder unkonfigurierte `503`-Fallback-Router.
- **OpenAPI-Endpoints und Prüfungen:**
  - `GET <APP_BASE_PATH>/api/swagger` liefert das OpenAPI-3.1-JSON-Dokument aus.
  - `GET <APP_BASE_PATH>/api/swagger/docs` liefert Swagger UI aus (gebündelt mit `@nocobase/app-server`, ohne externes CDN).
  - Der Zugriff wird über `apiDocsToken`-Prüfungen geschützt (angemeldetes Sitzungs-Cookie oder `x-api-key`-Header); nicht authentifizierte Aufrufer erhalten `401 API_DOCS_UNAUTHENTICATED`, und Anwendungen ohne Zugriffsprüfung geben `404 ROUTE_NOT_FOUND` zurück.
  - Führen Sie `pnpm nocobase openapi check` aus, um Routendeklarationen, Schemas und Agenten-Zugriffsregeln zu prüfen, und `pnpm nocobase openapi export --output openapi.json`, um das Dokument offline zu exportieren.
- **CLI-Hinweise (`cliRoute()`):** Verfeinert, wie eine Operation über `GET <APP_BASE_PATH>/api/cli/manifest` veröffentlicht wird (`command`, `args`, `flags`, `bodyFile`, `columns`, `confirm`, `action`, `requiresAll`, `requiresAny` oder `cliRoute(false)` zum Ausschließen). Siehe [Anwendungs-CLI](../app/cli/app-cli.md).

## Zugangsdaten-Scoping (`scopedKeys`, `humanOnly`) und `Idempotency-Key`

### Scoped Keys, Agent-`runToken` und `humanOnly`

- **`auth.required({ scopedKeys: true })`:** Schaltet eine geeignete Route explizit für Scoped API Keys und In-App-Agent-`runToken`-Zugangsdaten frei.
- **Lesezugriff für Agenten:** Anwendungseigene Lese-Endpoints (`GET` für Listen und Details), die für den integrierten Agenten vorgesehen sind, deklarieren `auth.required({ scopedKeys: true })` und führen `{ runToken: [] }` neben den bestehenden Alternativen in `describeRoute.security` auf (da `security` auf Operationsebene den Dokumentstandard überschreibt):

  ```ts
  security: [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }]
  ```

  Halten Sie Schreib-Endpoints (`POST`, `PATCH`, `PUT`, `DELETE`) standardmäßig für Agenten-Zugangsdaten geschlossen (Antwort `403 CREDENTIAL_NOT_ACCEPTED`). Für jede anwendungseigene `GET`-Route, die bewusst für Agenten gesperrt bleibt (einschließlich ausgeblendeter `GET`-Routen), deklarieren Sie eine nicht-leere Begründung unter `'x-agent-read-opt-out'` in `describeRoute()`. `pnpm nocobase openapi check` prüft, dass jede anwendungseigene `GET`-Route entweder `runToken` oder `'x-agent-read-opt-out'` besitzt.
- **`humanOnly`:** Bei Autorisierungs-Aktionsdefinitionen (`@nocobase/authorization`) schließt eine lokalisierte `humanOnly`-Begründung **alle** API-Schlüssel (einschließlich „Same as me“-Schlüsseln) und In-App-Agenten aus und verlangt eine interaktive menschliche Anmeldesitzung. Reservieren Sie dies für sensible Vorgänge wie das Anlegen von Konten, das Zuweisen von Rollen oder das Ändern von Zugangsdaten. Siehe [Autorisierung](../app/server/authorization.md).

### `Idempotency-Key` und Schutz vor Doppelübermittlung

Standardanwendungen registrieren `SubmissionProvider`, der einen `Idempotency-Key`-Header bei Standard-Repository-Endpoints (`createOne`, `updateOne` und `deleteOne`) sowie bei nativen administrativen Schreibvorgängen (Benutzer, Rollen, Standardzugriff) verlangt:

- **Header-Format:** `<13-stellige Unix-Millisekunden>.<UUID v4>`, gültig innerhalb eines 24-Stunden-Wiederholungsfensters und bis zu 1 Minute vor der Serverzeit.
- **Clientseitig:** Verwenden Sie `useSubmission({ scope })` aus `@nocobase/app-client`, damit Schaltflächenklicks, Enter-Übermittlung und Wiederholungsversuche denselben Operationsschlüssel und SHA-256-Anfrage-Digest teilen. Nutzen Sie `deriveSubmissionKey(groupKey, stepLabel)` für mehrstufige Schreibvorgänge.
- **Serverseitig:** Quittungen werden atomar in der internen Tabelle `mutationReceipts` auf derselben verwalteten Datenbankverbindung gespeichert. Wiederholungen liefern die ursprüngliche Wire-Antwort mit `Idempotency-Replayed: true`, nachdem aktuelle Authentifizierung, Autorisierung und Ergebnissichtbarkeit erneut geprüft wurden. Für eigene HTTP-Endpoints mit Seiteneffekten nutzen Sie `executeIdempotentMutation()` aus `@nocobase/app-server/router`.
- **Standard-Fehlergründe für Idempotenz:** `OPERATION_EXPIRED` (außerhalb des Wiederholungsfensters), `OPERATION_CONFLICT` (abweichende Payload unter demselben Schlüssel), `REPLAY_FORBIDDEN` (Policy oder Zeilensichtbarkeit des Aufrufers hat sich vor der Wiederholung geändert) und `IDEMPOTENCY_UNAVAILABLE` (Quittungsspeicher nicht integriert).

## Client-Anfragen

Rufen Sie `useApiClient()` innerhalb einer React-Komponente der Anwendung auf, um den konfigurierten Client zu erhalten. Eigenständige Aufrufer können `createApiClient({ baseURL })` aus `@nocobase/api-client` verwenden und dieses Paket als direkte Abhängigkeit deklarieren.

| API | Rückgabewert / Einschränkung |
| --- | --- |
| `api.request<T>(options)` | `Promise<T>` mit dem geparsten Antwort-Body |
| `api.stream(options)` | `Promise<ReadableStream<Uint8Array>>` |
| `api.repository(name)` | Remote-Client für passende Server-Repository-Endpoints |
| `ApiClientError` | Strukturierter HTTP-Fehler mit Status, `reason`, `domain`, `fieldViolations` und `requestId` |

Anfrageoptionen umfassen `path`, `method`, `query`, `headers`, `signal` und `credentials`. Verwenden Sie `json` für JSON-Bodies oder `body` für andere Inhalte; setzen Sie nicht beides gleichzeitig. Standardmethode ist `GET`; Standard für `credentials` ist `include`.

```ts
import type { ApiClient } from '@nocobase/app-client';

type Announcement = { id: string; title: string };

export async function loadAnnouncements(api: ApiClient) {
  const response = await api.request<{ data: Announcement[]; meta: { total: number } }>({
    path: '/announcements',
    method: 'GET',
    query: { pageSize: 20 },
  });
  return response.data;
}
```

`request()` bewahrt den `{ data, meta }`-Envelope; TypeScript-Generics validieren Laufzeit-Payloads nicht. Remote-Aufrufe über `repository()` erfordern passende, mit `defineRepositoryApiRoutes()` registrierte Server-Endpoints; das bloße Anlegen einer Datenbanktabelle gibt diese nicht über HTTP frei.

## Server-HTTP- und Konfigurations-APIs

| API | Zweck |
| --- | --- |
| `defineApiRoutes(createRouter)` | Hono-Routen unter `/api` deklarieren |
| [`defineRepositoryApiRoutes({ repositories, principal? })`](../app/server/routes.md) | Repository-Daten-Endpoints mit expliziten Collections, Aktionen und Policies deklarieren |
| `defineRootRoutes(createRouter)` | Routen unterhalb der Anwendungswurzel (außerhalb von `/api`) deklarieren |
| `defineHttpMiddleware({ name, register })` | Benannte HTTP-Middleware registrieren |
| `defineAppConfig({ defaults, env, fields, writable, apply, public, validate })` | Serverseitigen Konfigurationsabschnitt samt Metadaten und Regeln definieren |
| `defaultAppConfigs({ section: factory })` | Serverseitige Konfigurationsabschnitte zusammensetzen |
| `config.get<T>(key)` | Effektiven Konfigurationswert lesen; kann `undefined` zurückgeben |
| `config.update(changes, options)` | Beschreibbare Änderungen der Laufzeitkonfiguration im aktiven Store speichern |
| `config.reload()` | Konfigurationsquellen neu laden |

Siehe [Routen](../app/server/routes.md), [Lesen und Schreiben mit Repository](../app/database/repositories.md), [Server-Erweiterungen](../plugins/extensions/server.md) und [Konfigurationsreferenz](configuration.md).

## Weiterführende Dokumentation

- [Routen](../app/server/routes.md): Durchgängiger Leitfaden für eigene Server-Routen, Middleware und Repository-Endpoints.
- [API-Anfragen](../app/client/api-requests.md): API-Aufrufe vom Client mit `useApiClient()`, TanStack Query und `useSubmission()`.
- [Dependency-Injection-Container](../framework/dependency-injection.md): `ServiceContainer`, `ServiceProvider`-Lebenszyklus-Hooks sowie Client- und Server-DI.
- [Service-Tokens](service-tokens.md): Referenzindex öffentlicher Framework- und integrierter Plugin-Service-Tokens.
- [Lesen und Schreiben mit Repository](../app/database/repositories.md): `databaseManagerToken`, Repository-Queries, Schreibvorgänge, Transaktionen und Berechtigungs-Policies.
- [CLI-Referenz](cli.md): `pnpm nocobase`-Befehle einschließlich `openapi check` und `openapi export`.
