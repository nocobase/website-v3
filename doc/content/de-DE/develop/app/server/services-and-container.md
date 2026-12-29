---
title: "Services und Container"
metaDescription: "Lernen Sie serverseitige Geschäftsservices und Dependency Injection in NocoBase 3 Schritt für Schritt kennen: vier Kernkonzepte, den ersten Service in vier Schritten erstellen und aufrufen, häufig genutzte integrierte Tokens, Fallstricke bei Lifecycle-Hooks sowie Policies, Transaktionen und Wiederverwendung über mehrere Einstiegspunkte."
---

Geschäftslogik direkt in HTTP-Routen zu platzieren blockiert schnell die Wiederverwendung in App-CLI-Befehlen, Hintergrundjobs und Integrationstests. Services an globale Variablen auf Modulebene zu hängen scheitert wiederum am Zugriff auf zur Laufzeit verdrahtete Datenbank-, Logging- und Plugin-Abhängigkeiten, führt zu gegenseitiger Beeinflussung mehrerer Anwendungen oder paralleler Tests und bietet keine geordnete Ressourcenfreigabe beim Herunterfahren.

Reine Hilfsfunktionen oder zustandslose Berechnungen (wie Formatierungen oder reine Validierungen) können Sie einfach über normales TypeScript-`export` importieren, **ohne** sie im Container abzulegen. Sobald eine Geschäftsfunktion von Framework- oder Plugin-Services abhängt, über Routen, CLI-Befehle und Hintergrundjobs hinweg wiederverwendet werden soll oder beim Starten und Herunterfahren initialisiert und bereinigt werden muss, kapseln Sie sie als Geschäftsservice unter Verwaltung von `@nocobase/service-provider`. Das Framework nutzt explizite `ServiceToken`-Objekte ganz ohne Decorators; jede `Application` verwaltet einen eigenen Lazy-Singleton-`ServiceContainer` ohne impliziten Request-Scope.

> [!TIP]
> Diese Seite konzentriert sich auf die praktische Entwicklung von Serveranwendungen. Tiefergehende Details zur vierstufigen State Machine des Containers, zur paketübergreifenden Token-Identitätstrennung, zu vollständigen Phasenbarrieren und zur Startreihenfolge der drei Laufzeiten finden Sie unter [Dependency-Injection-Container](../../framework/dependency-injection.md) und [Start-Lebenszyklus](../../framework/startup-lifecycle.md).

## Vier Kernkonzepte

Klären Sie vor dem Schreiben von Code die Rolle jedes der vier Konzepte:

| Konzept | Rolle | Typisches Muster |
| --- | --- | --- |
| **Service** | Normale TypeScript-Klasse, die konkrete Geschäftslogik kapselt | `class OrderService { ... }` |
| **ServiceToken** | Stark typisierter Nachschlageschlüssel für einen Service, der die vollständigen Typen beim Registrieren und Auflösen bewahrt | `createServiceToken<OrderService>('app/order-service')` |
| **ServiceContainer** | Anwendungsweites Singleton-Register zur Verwaltung von Instanzen und Abhängigkeitsauflösung | `container.singleton(...)` / `container.resolve(...)` |
| **ServiceProvider** | Registriert Services im Container und klinkt sich in den Start- und Shutdown-Lebenszyklus der Anwendung ein | `class OrdersProvider extends ServiceProvider<Application>` |

Der gesamte Ablauf umfasst nur vier Schritte: **Service und Token definieren -> im `register()` des Providers registrieren -> den Provider in `server/providers/index.ts` eintragen -> `resolve(token)` in Routen, Befehlen oder Jobs aufrufen**.

## Schnellstart: Ihren ersten Service erstellen und aufrufen

Das folgende Minimalbeispiel verdrahtet zunächst einen durchgängigen Geschäftsservice, noch ohne Autorisierung, Transaktionen oder OpenAPI-Annotationen hinzuzufügen.

### Schritt 1: Service-Klasse und Token schreiben

Erstellen Sie `server/services/order-service.ts`, nehmen Sie langlebige Abhängigkeiten (wie `DatabaseManager`) im Konstruktor entgegen und exportieren Sie das passende `ServiceToken` aus demselben Modul:

```ts
import type { DatabaseManager } from '@nocobase/db';
import { createServiceToken } from '@nocobase/service-provider';

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async getOrderSummary(orderId: string) {
    return this.db.repository('orders').findOne({
      filter: { id: orderId },
      select: (s) => s.fields('id', 'orderNo', 'status', 'amount'),
    });
  }
}

export const orderServiceToken =
  createServiceToken<OrderService>('app/order-service');
```

### Schritt 2: Den Service in einem ServiceProvider registrieren

Erstellen Sie `server/providers/orders.ts` und registrieren Sie `OrderService` als Lazy Singleton innerhalb der synchronen Methode `register()` (der Factory-Parameter `resolver` ist eine schreibgeschützte Sicht zum Auflösen anderer Framework- oder Geschäfts-Tokens):

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';
import { OrderService, orderServiceToken } from '../services/order-service.js';

export default class OrdersProvider extends ServiceProvider<Application> {
  readonly name = 'app/orders';

  override register(): void {
    this.app.container.singleton(
      orderServiceToken,
      (resolver) => new OrderService(resolver.resolve(databaseManagerToken)),
    );
  }
}
```

Der `name` jedes Providers muss innerhalb der Anwendung eindeutig sein; doppelte Namen werfen sofort bei der Registrierung einen Fehler. Wenn Services voneinander abhängen, rufen Sie innerhalb der Factory einfach `resolver.resolve(otherServiceToken)` auf. Für reine Unit-Tests umgehen Sie den Container direkt mit `new OrderService(fakeDb)` (siehe [Testen](../testing.md)).

### Schritt 3: Den Provider zur Provider-Liste der Anwendung hinzufügen

Hängen Sie `OrdersProvider` an `server/providers/index.ts` an und behalten Sie dabei die integrierten Provider der Standardvorlage bei:

```ts
import TestDataProvider from '../test-data/provider.js';
import ConversationSharingProvider from './conversation-sharing.js';
import OrdersProvider from './orders.js';
import SubmissionProvider from './submission.js';
import type { ApplicationServiceProviderConstructor } from '@nocobase/app-server/application';

const serviceProviders: readonly ApplicationServiceProviderConstructor[] = [
  SubmissionProvider,
  ConversationSharingProvider,
  TestDataProvider,
  OrdersProvider,
];

export default serviceProviders;
```

Beim Start laufen von Plugins registrierte Provider immer vor den anwendungseigenen `serviceProviders`, sodass Anwendungs-Provider sicher Tokens auflösen können, die von offiziellen Plugins exportiert werden.

### Schritt 4: In einer HTTP-Route auflösen und einbinden

Erstellen Sie `server/routes/orders.ts` und lösen Sie den Service über `app.container.resolve(orderServiceToken)` auf (Informationen zu Authentifizierung, Autorisierung, Validierung und OpenAPI-Deklarationen für produktive Routen finden Sie unter [Routen](routes.md) und [Autorisierung](authorization.md)):

```ts
import type { Application } from '@nocobase/app-server/application';
import { defineApiRoutes } from '@nocobase/app-server/router';
import { Hono } from 'hono';
import { orderServiceToken } from '../services/order-service.js';

export const orderRoutes = defineApiRoutes<Application>((app) => {
  const orders = app.container.resolve(orderServiceToken);
  const router = new Hono();

  router.get('/orders/:id/summary', async (c) => {
    const summary = await orders.getOrderSummary(c.req.param('id'));
    return c.json({ data: summary });
  });

  return router;
});
```

Fügen Sie anschließend `orderRoutes` dem exportierten Array in `server/routes/index.ts` hinzu, um die Route zu aktivieren (erreichbar unter `/api/orders/:id/summary`):

```ts
import { orderRoutes } from './orders.js';

const routes: readonly AppRouteContribution<Application>[] = [
  manifest,
  orderRoutes,
];

export default routes;
```

## Häufige integrierte Service-Tokens und Lifecycle-Fallstricke

### Häufig injizierte integrierte Server-Tokens

Importieren Sie diese häufig verwendeten integrierten Tokens innerhalb von `ServiceProvider`-Factories oder Lifecycle-Hooks aus ihren dedizierten Subpfaden (die vollständige Referenz finden Sie unter [Service-Tokens](../../reference/service-tokens.md)):

| Token | Empfohlener Import-Subpfad | Zweck |
| --- | --- | --- |
| `databaseManagerToken` | `@nocobase/db` | Datenbankverbindungen, Repositories und Transaktionsverwaltung |
| `loggingToken` | `@nocobase/app-server/logging` | Modulbezogene strukturierte Logger (`getLogger('orders')`) |
| `cachingToken` | `@nocobase/app-server/caching` | Anwendungs-Caching, Counter und BloomFilter |
| `driveManagerToken` | `@nocobase/app-server/drive` | Lokale, S3-, OSS- und weitere Dateispeicher-Treiber |
| `jobExecutorServiceToken` | `@nocobase/app-server/jobs` | Registrieren und Planen asynchroner Hintergrund- und wiederkehrender Jobs |
| `authenticationToken` | `@nocobase/app-plugin-authentication/server` | Authentifizierungsinstanz und Route-Guard-Middlewares (`required()` / `optional()`) |
| `authorizationToken` | `@nocobase/app-plugin-authorization/server` | Serverseitige Autorisierungs-Guard-Middlewares und Auswertung von Datenrichtlinien |

### Lifecycle-Hooks richtig wählen und Fallstricke vermeiden

Über `register()` hinaus durchläuft `ServiceProvider` die Phasenbarrieren in fester Reihenfolge: `boot()` -> *(HTTP-Routen einbinden)* -> `start()` -> `ready()`, und führt `shutdown()` beim Herunterfahren oder bei Startfehlern in **umgekehrter Registrierungsreihenfolge** aus (die vollständige Abfolge und Container-Invarianten finden Sie unter [Start-Lebenszyklus](../../framework/startup-lifecycle.md) und [Dependency-Injection-Container](../../framework/dependency-injection.md)). Vermeiden Sie vier häufige Fallstricke in der Anwendungsentwicklung:

- **`register()` ist strikt synchron; I/O und verfrühtes Lesen beschreibbarer Konfiguration sind unzulässig**: Registrieren Sie hier ausschließlich `singleton()`- / `instance()`-Bindungen. Platzieren Sie Initialisierungen, die von der Datenbank, der vollständigen Konfiguration oder Event-Abonnements abhängen, in `boot()`, und aktive Laufzeitkomponenten wie Queue-Consumer oder Scheduler in `start()`.
- **Keine erst in `start()` aktivierten Komponenten auf oberster Ebene von Route-Factories aufrufen**: Da `defineApiRoutes` nach `boot()` und vor `start()` ausgeführt wird, dürfen Route-Factories Geschäftsservices auf oberster Ebene auflösen, während erst in `start()` gestartete Funktionen erst zur Request-Verarbeitungszeit aufgerufen werden dürfen.
- **Die Auflösung erfolgt über Objektidentität des Tokens, und Singletons dürfen niemals Request-Zustand speichern**: Importieren Sie stets exakt dasselbe Token aus einem einzigen Modul (rufen Sie niemals `createServiceToken('same-name')` doppelt auf). Singletons werden von allen gleichzeitigen Requests geteilt; übergeben Sie daher den aktuellen Benutzer, die Transaktion `tx` und die `RepositoryPolicy` als Methodenparameter.
- **`shutdown()` muss idempotent sein und `resolveIfCreated()` verwenden, um eigene Ressourcen freizugeben**: Schlägt der Start mittendrin fehl, ruft das System `shutdown()` in umgekehrter Reihenfolge für jeden erreichten Provider auf. Rufen Sie in `shutdown()` niemals `resolve()` auf (das würde eine Lazy-Instanziierung auslösen) und schließen Sie niemals geliehene gemeinsame Framework-Services:

```ts
override async boot(): Promise<void> {
  // Initialisierungen, die von der Datenbank oder dem eingebundenen Konfigurationsspeicher abhängen, gehören in boot()
}

override async shutdown(): Promise<void> {
  const service = this.app.container.resolveIfCreated(orderServiceToken);
  if (!service) return;
  await service.close();
}
```

## Produktionsmuster und Wiederverwendung über mehrere Einstiegspunkte

### Verantwortlichkeitsgrenzen zwischen Services und Einstiegspunkten

Belassen Sie **wiederverwendbare Fachregeln** in der Service-Schicht und **Transport- sowie Protokolldetails** in der Einstiegspunktschicht:

| Schicht | Zuständig für | Nicht zuständig für |
| --- | --- | --- |
| **Einstiegspunkt (Route / CLI / Hintergrundjob)** | Authentifizierung, Parsen von Request-Parametern oder Befehlsoptionen, Auswerten von Autorisierungsrichtlinien, Abbilden auf HTTP-Statuscodes oder CLI-Ausgaben | Tabellenübergreifende Fachvalidierung, Transaktionsorchestrierung, direktes Zusammenbauen von Datenbankschreibvorgängen |
| **Geschäftsservice** | Lesen und Schreiben von Daten, Validierung von Fachzuständen, Verwaltung von Transaktionen und `afterCommit`, Werfen fachlich benannter Domänenfehler | Abhängigkeit vom Hono-`Context`, Zwischenspeichern von Request-Zustand, Erstellen von HTTP-`Response`-Objekten |

### Autorisierungsrichtlinien, Transaktionen und Domänenfehler übergeben

Übergeben Sie **aufrufbezogenen Kontext** (wie den handelnden Benutzer `actorId` und eine optionale `policy`) als Methodenargumente, wenden Sie `withPolicy()` innerhalb einer Transaktion an und werfen Sie von HTTP entkoppelte Domänenfehler:

```ts
import type { DatabaseManager, RepositoryPolicy } from '@nocobase/db';

export class OrderServiceError extends Error {
  constructor(
    readonly code: 'ORDER_NOT_FOUND' | 'ORDER_ALREADY_CONFIRMED',
    message: string,
  ) {
    super(message);
    this.name = 'OrderServiceError';
  }
}

export class OrderService {
  constructor(private readonly db: DatabaseManager) {}

  async confirmOrder(
    orderId: string,
    actorId: string,
    policy?: RepositoryPolicy,
  ) {
    return this.db.transaction(async (tx) => {
      const repo = tx.repository('orders');
      const orders = policy ? repo.withPolicy(policy) : repo;
      const order = await orders.findOne({ filter: { id: orderId } });
      if (!order) {
        throw new OrderServiceError(
          'ORDER_NOT_FOUND',
          'Auftrag nicht gefunden.',
        );
      }
      if (order.status !== 'draft') {
        throw new OrderServiceError(
          'ORDER_ALREADY_CONFIRMED',
          'Nur Aufträge im Entwurfsstatus können bestätigt werden.',
        );
      }
      return orders.updateOne({
        filter: { id: orderId },
        values: { status: 'confirmed', confirmedBy: actorId },
      });
    });
  }
}
```

Lösen Sie in HTTP-Routen `authenticationToken` (`auth`) und `authorizationToken` (`authz`) auf, berechnen Sie die `policy` des aktuellen Requests zur Übergabe an den Service und bilden Sie Domänenfehler konsistent auf `ApiError` aus `@nocobase/app-server/router` ab (zu Transaktionen und Post-Commit-Hooks siehe [Transaktionen](../database/transactions.md) und [Datenänderungsereignisse](../database/events.md)):

```ts
// auth / authz über authenticationToken / authorizationToken aus dem Container auflösen
// ApiError aus @nocobase/app-server/router importieren
router.post('/orders/:id/confirm', auth.required(), authz.guard(ORDERS_CONFIRM), async (c) => {
  const { user } = c.get('auth')!;
  const policy = await c.var.authz.policy(ORDERS_CONFIRM);

  try {
    const result = await orders.confirmOrder(c.req.param('id'), user.id, policy);
    return c.json({ data: result });
  } catch (error) {
    if (error instanceof OrderServiceError) {
      throw new ApiError({
        status: error.code === 'ORDER_NOT_FOUND' ? 'NOT_FOUND' : 'FAILED_PRECONDITION',
        reason: error.code,
        domain: 'orders',
        message: error.message,
      });
    }
    throw error;
  }
});
```

### Services in CLI-Befehlen und Hintergrundjobs wiederverwenden

- **App-CLI-Befehle** (siehe [App-Befehle schreiben](../cli/app-commands.md)): Erzeugen Sie bei Bedarf eine Anwendung mit `this.withApp(async ({ app }) => ...)`, damit die Bereinigung automatisch läuft, sobald der Callback endet oder einen Fehler wirft. Rufen Sie `app.registerProviders()` auf, wenn Sie nur leichtgewichtige Services oder statische Konfiguration benötigen, oder `await app.start()`, sobald Datenbankzugriff und vollständige Laufzeitservices erforderlich sind:

```ts
await this.withApp(async ({ app }) => {
  await app.start();
  const orders = app.container.resolve(orderServiceToken);
  // Wartungsbefehle auf Systemebene können policy weglassen; erstellen und übergeben Sie explizit eine RepositoryPolicy, wenn im Kontext der Berechtigungen eines bestimmten Benutzers gehandelt wird
  await orders.confirmOrder(orderId, 'cli-operator');
});
```

- **Hintergrundjobs** (siehe [Hintergrundjobs](jobs.md)): Hintergrundjobs besitzen keinen HTTP-Request-Kontext. Üblicherweise lösen Sie `jobExecutorServiceToken` im `boot()` eines Providers auf, um Job-Handler zu registrieren, und starten den Executor in `start()`. Wenn ein Job die Berechtigungen eines bestimmten Benutzers durchsetzen muss, rufen Sie explizit `authz.for(identity)` auf und übergeben `subjects` (siehe [Autorisierung](authorization.md)).

## Weiterführende Dokumentation

- Container-State-Machine, Token-Identität und Test-Doubles auf Framework-Ebene: [Dependency-Injection-Container](../../framework/dependency-injection.md)
- `ServiceProvider`-Phasenbarrieren und Start-/Shutdown-Reihenfolge der drei Laufzeiten: [Start-Lebenszyklus](../../framework/startup-lifecycle.md)
- Vollständiger Index aller Framework- und offiziellen Plugin-Tokens: [Service-Tokens](../../reference/service-tokens.md)
- Clientseitige Service-Registrierung und Zustandsabonnements: [Client › Services und Container](../client/services-and-container.md)
- HTTP-Routendefinitionen, Validierung und Autorisierungs-Guards: [Routen](routes.md), [Autorisierung](authorization.md)
