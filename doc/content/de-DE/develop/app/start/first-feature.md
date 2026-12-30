---
title: Aufbau Ihrer ersten Funktion
metaDescription: "Gehen Sie eine vollständige Full-Stack-Funktion für Verkaufsaufträge in NocoBase 3 Schritt für Schritt durch: Datenbankmigration, Ressourcenautorisierung und Datensatz-Scopes, geschützte Routen mit OpenAPI und cliRoute, transaktionale Benachrichtigungen, Client-UI und Qualitätsprüfungen."
---

In [Erste Geschäftsfunktion entwickeln](../../../manual/start/first-feature.md) wird eine Funktion für **Kundenaufträge (`orders`)** aus fachlichen Anforderungen heraus erstellt und in der Oberfläche geprüft. Dieser Leitfaden geht den zugrunde liegenden Anwendungsquellcode Schicht für Schicht durch – Datenmodell, Autorisierung, Server-Routen und Benachrichtigungen, Client-UI sowie Qualitätsprüfungen – und zeigt, wie eine Funktion zusammengreift, die `pnpm check` besteht.

## Umfang und Dateistruktur

Entsprechend den Verzeichnis- und Registrierungskonventionen aus [Projektstruktur](project-structure.md) erstreckt sich das Modul für Verkaufsaufträge über folgende Dateien:

| Schicht | Fachliche Datei | Registrierungseintrag | Zuständigkeit |
| --- | --- | --- | --- |
| **Datenbankmigration** | `database/main/migrations/202612180001_create_orders.ts` | Geladen durch `pnpm nocobase db apply` | Deklariert Spalten, Standardwerte, Unique-Constraint und Indizes von `orders` |
| **Gemeinsame Zugriffskonstanten** | `shared/access.ts` | Importiert von Client und Server | Definiert `pageAccess`- und `actionAccess`-Deskriptoren an einer zentralen Stelle |
| **Server-Provider** | `server/providers/orders.ts` | `server/providers/index.ts` | Registriert Autorisierungsressourcen und den Benachrichtigungstyp für die Auftragsfreigabe in `boot()` |
| **Server-Routen** | `server/routes/orders.ts` | `server/routes/index.ts` | Wendet Authentifizierungs- und Autorisierungs-Guards, OpenAPI- und `cliRoute`-Metadaten, transaktionale Updates sowie Post-Commit-Benachrichtigungen an |
| **Client-Route und -Seite** | `client/pages/orders/index.tsx` | `client/routes.ts` | Fügt den Navigationseintrag hinzu, steuert Aktionen über `useCan()`, ruft APIs auf und gibt Feedback per Toast aus |
| **Sprachdateien und Tests** | `client/locales/{en-US,zh-CN}.ts`, `tests/server/orders.test.ts` | Automatisch von der Vorlage geladen, `pnpm test` | Stellt Übersetzungen bereit und testet Nicht-Root-Rollen gegen eine echte Datenbank |

Eine einzelne Freigabeanfrage durchläuft die Anwendung Ende-zu-Ende wie folgt:

```text
Benutzer klickt auf Freigeben (client/pages/orders/index.tsx)
  -> POST /api/orders/:id/approve (server/routes/orders.ts)
  -> auth.required({ scopedKeys: true }) + authz.guard(ORDERS_APPROVE)
  -> apiValidator('json', ApproveBody) validiert den Payload
  -> c.var.authz.policy(ORDERS_APPROVE) ermittelt die Einzeltabellen-RepositoryPolicy
  -> db.transaction() aktualisiert bedingt über tx.repository('orders').withPolicy(policy)
  -> tx.afterCommit() ruft asynchron notification.notify('orders.approved', ...) auf
```

## Datenmodell und Migrationen

In NocoBase 3 bilden unveränderliche Migrationen unter `database/<connection>/migrations/` die alleinige Quelle der Wahrheit für Schemadefinitionen; neben den Migrationen gibt es keine separaten Model-Dateien:

```ts
// database/main/migrations/202612180001_create_orders.ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612180001_create_orders',
  async up({ builder }) {
    await builder.createCollection('orders', (collection) => {
      collection.string('id', { length: 64 }).primary().notNull();
      collection.string('orderNo', { length: 32 }).notNull();
      collection.string('customerName', { length: 120 }).notNull();
      collection.decimal('amount', { precision: 12, scale: 2 }).notNull();
      collection.decimal('discount', { precision: 5, scale: 2 }).notNull().defaultTo(0);
      collection.string('status', { length: 24 }).notNull().defaultTo('draft');
      collection.string('ownerId', { length: 64 }).notNull();
      collection.string('branch', { length: 64 }).notNull();
      collection.date('orderDate').notNull();
      collection.unique('orderNo');
      collection.index(['status', 'branch']);
      collection.index('ownerId');
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orders');
  },
});
```

Drei Modellierungspraktiken stechen dabei hervor:

- **Von der Datenbank durchgesetzte Invarianten**: Die Eindeutigkeit von `orderNo`, der Standardwert `'draft'` für `status` und `0` für `discount` liegen direkt im Datenbankschema, sodass parallele Schreibvorgänge konsistent bleiben.
- **Logische Namen getrennt von physischen Spalten**: Der Anwendungscode verwendet stets logische camelCase-Namen (`orderNo`, `ownerId`), während der Datenbankdialekt physische Bezeichner abbildet und korrekt maskiert.
- **Eigentümerspalte für zeilenbasierte Zugriffskontrolle**: Das Speichern der Benutzer-ID des zuständigen Vertriebsmitarbeiters in `ownerId` aktiviert den integrierten Scope `recordsIOwn` ohne eigene Filter-Resolver.

Der Aufruf von `pnpm nocobase db apply` legt die Tabelle an und aktualisiert die zwischengespeicherten Collection-Metadaten unter `database/main/collections/`. Siehe [Migrationen](../database/migrations.md).

## Ressourcenberechtigungen und Datensatz-Scopes

Deklarieren Sie Seiten- und Aktionszugriffs-Deskriptoren einmalig in `shared/access.ts`, damit Client und Server identische Schlüssel referenzieren:

```ts
// shared/access.ts
import { actionAccess, pageAccess } from '@nocobase/authorization/core';

export const ORDERS_PAGE = pageAccess('sales.orders');
export const ORDERS_VIEW = actionAccess('orders', 'view');
export const ORDERS_CREATE = actionAccess('orders', 'create');
export const ORDERS_EDIT = actionAccess('orders', 'edit');
export const ORDERS_APPROVE = actionAccess('orders', 'approve');
```

Registrieren Sie sowohl die Autorisierungsressource als auch den benutzerorientierten Benachrichtigungstyp in `server/providers/orders.ts` (`boot()`) und fügen Sie `OrdersProvider` dem von `server/providers/index.ts` exportierten Array hinzu:

```ts
// server/providers/orders.ts
import { authorizationToken } from '@nocobase/app-plugin-authorization/server';
import { notificationTemplateRegistryToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import { ServiceProvider } from '@nocobase/service-provider';

// ns muss mit package.json#name im Root übereinstimmen und in client/locales/{en-US,zh-CN}.ts vorhanden sein
const label = (key: string) => ({ key, ns: 'my-app' });

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app.orders';

  override async boot(): Promise<void> {
    const authz = this.app.container.resolve(authorizationToken);
    authz.resources.define({
      id: 'orders',
      title: label('orders.title'),
      usedOn: ['sales.orders'],
      collection: 'orders',
      recordAccess: ['recordsIOwn', 'allRecords', 'customFilter'],
      actions: {
        view: { title: label('orders.actions.view'), defaultFor: ['sales.orders'], agentDefault: true },
        create: { title: label('orders.actions.create'), requires: ['view'] },
        edit: { title: label('orders.actions.edit'), requires: ['view'] },
        approve: {
          title: label('orders.actions.approve'),
          requires: ['view'],
          on: 'update',
          risk: 'sensitive',
        },
      },
    });

    if (this.app.container.has(notificationTemplateRegistryToken)) {
      const templates = this.app.container.resolve(notificationTemplateRegistryToken);
      templates.register({
        id: 'orders.approved',
        contributor: 'my-app',
        category: 'Orders',
        name: 'Order approval result',
        trigger: 'When a pending sales order is approved or returned',
        recipients: 'The sales owner of the order',
        businessRule: 'Sent after the order status update commits',
        locales: ['en-US', 'zh-CN'],
        languagePolicy: 'Uses each recipient preference, falling back to app default',
        variables: [
          { name: 'orderNo', description: 'Sales order number' },
          { name: 'decision', description: 'Approval decision (approved or draft)' },
        ],
        channels: { 'in-app': 'required', email: 'on' },
        content: ({ locale, data }) => {
          const orderNo = String(data.orderNo ?? '');
          const decision = String(data.decision ?? '');
          if (locale === 'zh-CN') {
            return {
              title: `订单 ${orderNo} 审批结果更新`,
              body: `订单 ${orderNo} 状态已变更为 ${decision}。`,
            };
          }
          return {
            title: `Order ${orderNo} ${decision}`,
            body: `Order ${orderNo} status changed to ${decision}.`,
          };
        },
        sample: { orderNo: 'SO-2026-0001', decision: 'approved' },
      });
    }
  }
}
```

Wichtige Konventionen beim Definieren von Ressourcen:

- **Namespace und Aktionsbezeichnungen**: Setzen Sie `ns` passend zu `package.json#name` im Projektwurzelverzeichnis und hinterlegen Sie Übersetzungen in `client/locales/en-US.ts` sowie `client/locales/zh-CN.ts`. Halten Sie Aktionsbezeichnungen als kurze, generische Verben (`View`, `Create`, `Edit`, `Approve`), ohne das Ressourcensubstantiv zu wiederholen.
- **Automatische Datensatz-Scopes**: Durch die Bindung `collection: 'orders'` können Administratoren unter **System settings > Roles & permissions** Vertriebsmitarbeitern `recordsIOwn` und Vertriebsleitern `allRecords` zuweisen.
- **Isolierung sensibler Aktionen**: Die Markierung von `approve` mit `on: 'update'` und `risk: 'sensitive'` zeigt im Rolleneditor ein Sensitiv-Badge an und verhindert, dass Sammelvorlagen („Alle auswählen“) die Aktion versehentlich gewähren.

Siehe [Autorisierung](../server/authorization.md) und [Benachrichtigungen](../server/notifications.md).

## Server-Routen, OpenAPI und Geschäftsaktionen

`server/routes/orders.ts` registriert `/api/orders`-Endpunkte mit `defineApiRoutes()` und wird in `server/routes/index.ts` eingetragen.

### Geschützte Listen- und Freigaberouten deklarieren

Jede Route muss Authentifizierung, Autorisierung, OpenAPI-Metadaten und CLI-Metadaten kombinieren. Insbesondere muss jede Route, die `{ runToken: [] }` in `security` deklariert, `...cliRoute({ action: '...' })` enthalten – andernfalls schlägt `pnpm nocobase openapi check` fehl:

```ts
// server/routes/orders.ts
import { authenticationToken, type AuthEnv } from '@nocobase/app-plugin-authentication/server';
import { authorizationToken, type AuthorizationEnv } from '@nocobase/app-plugin-authorization/server';
import { notificationServiceToken } from '@nocobase/app-plugin-notification/server';
import type { Application } from '@nocobase/app-server/application';
import {
  ApiError,
  apiErrorHandler,
  apiErrorResponses,
  apiValidator,
  cliRoute,
  dataResponse,
  defineApiRoutes,
  describeRoute,
  listResponse,
  type AppApiRouteContribution,
} from '@nocobase/app-server/router';
import { databaseManagerToken, isDatabaseError, type FilterBuilder } from '@nocobase/db';
import { Hono } from 'hono';
import { z } from 'zod';
import { ORDERS_APPROVE, ORDERS_VIEW } from '../../shared/access.js';

const OrderSchema = z
  .object({
    id: z.string(),
    orderNo: z.string(),
    customerName: z.string(),
    amount: z.union([z.number(), z.string()]),
    discount: z.union([z.number(), z.string()]),
    status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']),
    ownerId: z.string(),
    branch: z.string(),
    orderDate: z.string(),
  })
  .meta({ ref: 'Order' });

const ListQuery = z.object({
  status: z.enum(['draft', 'pending', 'approved', 'shipped', 'completed']).optional(),
  branch: z.string().trim().max(64).optional(),
  q: z.string().trim().max(100).optional(),
});

const ApproveBody = z.strictObject({
  decision: z.enum(['approved', 'draft']),
});

const ORDER_SECURITY = [{ cookieAuth: [] }, { apiKeyAuth: [] }, { runToken: [] }];

export const orderRoutes: AppApiRouteContribution<Application> = defineApiRoutes((app) => {
  const router = new Hono<AuthEnv & AuthorizationEnv>();
  router.onError(apiErrorHandler);

  const db = app.container.resolve(databaseManagerToken);
  const auth = app.container.resolve(authenticationToken);
  const authz = app.container.resolve(authorizationToken);
  const notification = app.container.resolve(notificationServiceToken);

  // Auth-Middleware auf dieses Modul beschränken statt Wildcard '*' zu verwenden
  router.use('/orders', auth.required({ scopedKeys: true }));
  router.use('/orders/*', auth.required({ scopedKeys: true }));

  router.get(
    '/orders',
    authz.guard(ORDERS_VIEW),
    describeRoute({
      tags: ['Orders'],
      operationId: 'listOrders',
      summary: 'Verkaufsaufträge auflisten',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/view' }),
      responses: { 200: listResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('query', ListQuery),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_VIEW);
      const { status, branch, q } = c.req.valid('query');
      const repo = db.repository('orders').withPolicy(policy);
      const criteria = {
        filter: (f: FilterBuilder) =>
          f.and([
            ...(status ? [f.string('status').eq(status)] : []),
            ...(branch ? [f.string('branch').eq(branch)] : []),
            ...(q
              ? [f.or([f.string('orderNo').includes(q), f.string('customerName').includes(q)])]
              : []),
          ]),
      };
      const [rows, total] = await Promise.all([
        repo.findMany({ ...criteria, limit: 100 }),
        repo.count(criteria),
      ]);
      return c.json({ data: rows, meta: { total } });
    },
  );
```

- **Server-Authentifizierung aus `@nocobase/app-plugin-authentication/server` importieren**: Beschränken Sie Server-Importe stets auf den Subpfad `/server`.
- **Antwortschemas mit `.meta({ ref: 'Order' })` benennen**: Erzeugt wiederverwendbare OpenAPI-Komponentenschemas statt untypisierter `z.record(...)`-Objekte.
- **Services einmalig beim Setup auflösen**: `db`, `auth`, `authz` und `notification` werden einmal in der Routen-Factory aufgelöst, und `findMany()` sowie `count()` teilen sich dieselbe `policy`.

### Transaktionale Updates, Nebenläufigkeitsprüfungen und Benachrichtigungen

Freigabe-Mutationen kombinieren Zustands-Vorbedingungen, Nebenläufigkeitsbehandlung und Post-Commit-Benachrichtigungen. Übergeben Sie `new ApiError(...)` immer die Pflichteigenschaft `domain` und übersetzen Sie `RECORD_NOT_FOUND` aus einem bedingten `updateOne({ filter: { id, status: 'pending' } })` in `400 FAILED_PRECONDITION`, damit konkurrierende Freigaben einen Vorbedingungskonflikt statt `404` melden:

```ts
  router.post(
    '/orders/:id/approve',
    authz.guard(ORDERS_APPROVE),
    describeRoute({
      tags: ['Orders'],
      operationId: 'approveOrder',
      summary: 'Verkaufsauftrag freigeben oder zurückweisen',
      security: ORDER_SECURITY,
      ...cliRoute({ action: 'orders/approve', command: 'orders approve' }),
      responses: { 200: dataResponse(OrderSchema), ...apiErrorResponses },
    }),
    apiValidator('json', ApproveBody),
    async (c) => {
      const policy = await c.var.authz.policy(ORDERS_APPROVE);
      const id = c.req.param('id');
      const { decision: nextStatus } = c.req.valid('json');

      const updated = await db.transaction(async (tx) => {
        const repo = tx.repository('orders').withPolicy(policy);
        const current = await repo.findOne({ filter: { id } });
        if (!current) {
          throw new ApiError({
            status: 'NOT_FOUND',
            domain: 'orders',
            reason: 'ORDER_NOT_FOUND',
            message: 'Auftrag nicht gefunden.',
          });
        }
        if (current.status !== 'pending') {
          throw new ApiError({
            status: 'FAILED_PRECONDITION',
            domain: 'orders',
            reason: 'ORDER_NOT_PENDING',
            message: 'Nur ausstehende Aufträge können freigegeben werden.',
          });
        }

        let record: Record<string, unknown>;
        try {
          ({ record } = await repo.updateOne({
            filter: { id, status: 'pending' },
            values: { status: nextStatus },
          }));
        } catch (error) {
          if (isDatabaseError(error, 'RECORD_NOT_FOUND')) {
            throw new ApiError({
              status: 'FAILED_PRECONDITION',
              domain: 'orders',
              reason: 'ORDER_NOT_PENDING',
              message: 'Der Auftragsstatus hat sich geändert, bevor die Freigabe abgeschlossen wurde.',
            });
          }
          throw error;
        }

        // Benachrichtigungen in afterCommit versenden, damit zurückgerollte Transaktionen niemals benachrichtigen
        tx.afterCommit(() =>
          notification.notify('orders.approved', {
            to: [String(current.ownerId)],
            data: { orderNo: String(current.orderNo), decision: nextStatus },
            target: { type: 'route', path: `/orders/${id}` },
            source: { type: 'sales.order', referenceId: id },
            idempotencyKey: `order-approval:${id}:${nextStatus}`,
          }),
        );
        return record;
      });

      return c.json({ data: updated });
    },
  );

  return router;
});
```

Der Aufruf von `notification.notify('orders.approved', ...)` anstelle des Low-Level-Aufrufs `notification.send()` berücksichtigt registrierte Vorlagen, Empfängersprachen und Kanalpräferenzen, während `idempotencyKey` doppelte Zustellungen bei Wiederholungsversuchen verhindert. Siehe [HTTP-Routen](../server/routes.md), [Repositories](../database/repositories.md) und [Transaktionen](../database/transactions.md).

## Client-Routen, Seiten und berechtigungsgesteuerte Oberfläche

Die Anbindung der Seite an das Anwendungsgerüst und den Autorisierungsstatus erfolgt in zwei Schritten.

### Routen und Menüeinträge registrieren

Hängen Sie die Auftragsroute in `client/routes.ts` an `defineAppRoutes([...])` an und verwenden Sie dabei `ORDERS_PAGE` aus `shared/access.ts` wieder:

```ts
// client/routes.ts
import { ShoppingCart } from 'lucide-react';
import { ORDERS_PAGE } from '../shared/access.js';

{
  name: 'orders',
  path: '/orders',
  auth: 'required',
  authz: ORDERS_PAGE,
  navigation: { title: 'navigation.orders', icon: ShoppingCart },
  componentLoader: () => import('./pages/orders/index.js'),
}
```

- Lassen Sie einen eventuellen Deployment-Basispfad (wie `/main`) in `path` weg; die Client-Laufzeit stellt ihn automatisch voran.
- Durch `authz: ORDERS_PAGE` wird das Seitenleistenmenü pro Benutzer gefiltert und die Seite unter **Roles & permissions > Page access** verfügbar gemacht.

### APIs aufrufen, Schaltflächen steuern und Feedback anzeigen

Rufen Sie in `client/pages/orders/index.tsx` APIs über `useApiClient()` auf, destrukturieren Sie `can` aus `useCan()`, schützen Sie Mutationen mit `useSubmission()` und melden Sie Ergebnisse über `useToaster()`:

```tsx
import { useApiClient, useSubmission, useToaster } from '@nocobase/app-client';
import { useCan } from '@nocobase/app-plugin-authorization/client';
import { ORDERS_APPROVE, ORDERS_CREATE } from '../../shared/access.js';

interface OrderRow {
  id: string;
  orderNo: string;
  customerName: string;
  status: string;
}

const api = useApiClient();
const toaster = useToaster();
const { can: canCreate } = useCan(ORDERS_CREATE);
const { can: canApprove } = useCan(ORDERS_APPROVE);

// ApiClient verwendet api.request() mit `query` (nicht `params`)
async function fetchOrders(filters: { status?: string; branch?: string; q?: string }, signal?: AbortSignal) {
  return api.request<{ data: OrderRow[]; meta: { total: number } }>({
    path: 'orders',
    query: filters,
    signal,
  });
}

const approveSubmission = useSubmission(async (orderId: string) => {
  await api.request({
    method: 'POST',
    path: `orders/${orderId}/approve`,
    json: { decision: 'approved' },
  });
});

async function handleApprove(order: OrderRow) {
  try {
    await approveSubmission.run(order.id);
    toaster.show({ type: 'success', title: `Auftrag ${order.orderNo} freigegeben.` });
  } catch (error) {
    toaster.show({
      type: 'error',
      title: error instanceof Error ? error.message : 'Auftrag konnte nicht freigegeben werden.',
    });
  }
}
```

Achten Sie auf drei häufige Fallstricke:

- **`ApiClient` bietet keine `.get()`- oder `.post()`-Hilfsmethoden**: Verwenden Sie stets `api.request({ method, path, query, json, signal })` mit Pfaden relativ zu `/api`.
- **`useCan()` gibt `{ can, isPending, error, retry }` zurück**: Destrukturieren Sie `can` (zum Beispiel `const { can: canApprove } = useCan(ORDERS_APPROVE)`), statt das Rückgabeobjekt als Wahrheitswert zu behandeln. Während des Ladens oder bei Fehlern ist `can` standardmäßig `false` (Fail-Closed).
- **Jede abgeschlossene Aktion über `useToaster()` melden**: Bauen Sie kein eigenes Hinweisbanner und fügen Sie Toasts keine farbigen Rahmen hinzu.

Siehe [Seiten und Menüs](../client/pages-and-menus.md), [Client-Authentifizierung](../client/auth.md) und [API-Anfragen](../client/api-requests.md).

## Statische Prüfungen und automatisierte Tests

Ergänzen Sie vor dem Abschluss einer Funktion Übersetzungen sowie Tests und führen Sie die technischen Prüfungen aus:

- **Übersetzungsabdeckung**: Fügen Sie `navigation.orders` und die Aktionsschlüssel der Ressource in `client/locales/en-US.ts` und `client/locales/zh-CN.ts` hinzu (bearbeiten Sie niemals `client/locales/system/`) und prüfen Sie die Abdeckung anschließend mit `pnpm test tests/client/app-locale-coverage.test.ts`.
- **Server-Integrationstests**: Verwenden Sie in `tests/server/orders.test.ts` `createAppTest` aus `@nocobase/app-testing/server` mit regulären **Vertriebsmitarbeiter**- und **Vertriebsleiter**-Konten (nicht mit einem Root-Administrator), um vier Pfade zu prüfen: nicht authentifiziertes `401`, Datensatzisolation des Vertriebsmitarbeiters und `403` bei der Freigabe, Statusaktualisierung und Benachrichtigungserstellung durch die Freigabe des Vertriebsleiters sowie `400 FAILED_PRECONDITION` bei doppelter Freigabe.
- **Sicherheitsprüfung für Berechtigungszuweisungen**: Die Standardvorlage enthält `tests/server/authorization-assignment-safety.test.ts`, die neue Ressourcen und Voreinstellungen auf Rechteausweitungen prüft.
- **Prüfbefehle**:

```bash
pnpm nocobase db apply              # Migrationen anwenden und Collection-Metadaten aktualisieren
pnpm nocobase authorization check   # Seiten, Ressourcen und Routen-Guards validieren
pnpm nocobase openapi check         # describeRoute, Schemas und cliRoute-Metadaten validieren
pnpm lint                           # ESLint und UI-Prüfungen über scripts/lint-ui.mjs ausführen
pnpm test tests/server/orders.test.ts
pnpm check                          # Vollständiges Pre-Commit-Qualitäts-Gate
```

Alle Test-Hilfsfunktionen und das lokale Debugging im Entwicklungsserver finden Sie unter [Testen](../testing.md). Um die einzelnen Schichten im Detail zu vertiefen, fahren Sie mit [Services und Container](../server/services-and-container.md), [HTTP-Routen](../server/routes.md) und [App-CLI](../cli/app-cli.md) fort.

## Nächste Schritte

- Tabellen, Feldtypen, Relationen und versionierte Migrationen vertiefen: [Collections und Felder](../database/collections.md), [Datenbankmigrationen](../database/migrations.md)
- Domänen-Services, HTTP-Routen und Autorisierungs-Guards strukturieren: [Services und Container](../server/services-and-container.md), [Routen](../server/routes.md), [Autorisierung](../server/authorization.md)
- Frontend-Seiten, Menüs und typisierte API-Anfragen entwickeln: [Seiten und Menüs](../client/pages-and-menus.md), [API-Anfragen](../client/api-requests.md)
- Isolierte Vitest-Integrationstests und Playwright-E2E-Tests aufsetzen: [Testen](../testing.md)
