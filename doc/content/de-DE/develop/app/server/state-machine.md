---
title: State Machines
metaDescription: "Entwickeln Sie Code-first-Server-State-Machines in NocoBase 3 Schritt für Schritt mit @nocobase/lifecycle und der Pro-Koordination mehrerer Workflows: minimale State Machine in drei Schritten starten, asynchrone Effekte und Zeitauslöser ergänzen, Versionierung und Parameter-Snapshots verwalten, Admin-Eingriffe umsetzen und Unit-Tests mit virtueller Uhr schreiben."
---

Wenn ein Geschäftsdatensatz mehrere Anfragen umspannt und durch menschliche Aktionen, externe Callbacks sowie Timeout-Bedingungen fortschreitet (etwa Auftragszahlung und -abwicklung, Spesenabrechnungen oder Support-Tickets), nutzen Sie die Code-first-State-Machine-Engine `@nocobase/lifecycle` von NocoBase 3. Während der Wartezeit muss lediglich die Zustandsspalte in der Geschäftstabelle persistiert werden – es ist kein dauerhaft laufender Hintergrundprozess erforderlich.

> [!TIP]
> Für visuelle formularbasierte Freigaben mit Gegenzeichnung und nachträglich hinzugefügten Prüfern für Geschäftsadministratoren verwenden Sie das Freigaben-Plugin (`@nocobase/app-plugin-approvals`, siehe [Überblick](../../../manual/foundation/approvals/overview.md)). Um Workflow-Diagramme und laufende Datensätze in der Admin-Oberfläche einzusehen, siehe [Datensatz-Lebenszyklen](../../../manual/foundation/lifecycles.md).

`@nocobase/lifecycle` liefert kein integriertes Kern-`ServiceToken` mit; Anwendungen und Plugins setzen es bei Bedarf über vier Einstiegspunkte zusammen:

- `@nocobase/lifecycle`: Definitionen von State Machines, Laufzeit, Speicheradapter für `@nocobase/db`, Standard-Fehlerabbildung und Parameterspeicher;
- `@nocobase/lifecycle/jobs`: `createLifecycleJobs` zur Integration asynchroner Effekte und periodischer Durchläufe mit [Hintergrundjobs](jobs.md);
- `@nocobase/lifecycle/react`: `createLifecycleClient`, `useLifecycle` und `createLifecycleHook`;
- `@nocobase/lifecycle/testing`: `createLifecycleTestKit`, `MemoryLifecycleStore` und `InProcessDispatcher`.

Deklarieren Sie beim Entwickeln eines Plugins `@nocobase/lifecycle` immer in `peerDependencies`, damit keine doppelten Kopien seiner Klassen paketübergreifend geladen werden und Prüfungen wie `instanceof LifecycleError` oder `instanceof EffectFailure` zuverlässig funktionieren.

## Schnellstart: Erste State Machine in drei Schritten erstellen

Beginnen Sie mit einem minimalen synchronen Auftragsablauf, um den kompletten Zyklus abzuschließen: **State Machine deklarieren → Datenbank und Laufzeit verdrahten → Datensätze in einem Endpoint anlegen und Zustände fortschalten**.

### Schritt 1: Minimale State Machine deklarieren (`defineLifecycle`)

Verwenden Sie `defineLifecycle()`, um die Geschäfts-Collection, das Zustands-Array und die Übergangsregeln zu deklarieren. Das Framework führt beim Laden der Definition sofort eine statische Graph-Validierung durch (jeder Zustand muss von `initial` aus erreichbar sein, Zustände mit `final: true` dürfen keine ausgehenden Kanten besitzen, nicht-finale Zustände müssen mindestens eine ausgehende Kante haben, und Bezeichner müssen `/^[A-Za-z][A-Za-z0-9_.:-]*$/` entsprechen):

```ts
// server/lifecycles/order.ts
import {
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  cancelReason?: string;
  cancelledBy?: string;
}

export interface OrderLifecycleTypes extends LifecycleTypes {
  state: OrderRecord['status'];
  record: OrderRecord;
}

export const orderLifecycleV1 = defineLifecycle<OrderLifecycleTypes>({
  name: 'order_v1',
  key: 'order',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  states: [
    { name: 'pending', title: 'Zahlung ausstehend' },
    { name: 'paid', title: 'Bezahlt' },
    { name: 'shipped', title: 'Versendet', final: true },
    { name: 'cancelled', title: 'Storniert', final: true },
  ],
  transitions: {
    pay: {
      from: 'pending',
      to: 'paid',
      guard: ({ record }) =>
        record.amountCents > 0
          ? true
          : {
              code: 'ZERO_AMOUNT',
              message: 'Auftragsbetrag muss größer als 0 sein',
              kind: 'precondition',
            },
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: {
      from: ['pending', 'paid'],
      to: 'cancelled',
      accept: ['cancelReason'], // Feldnamen, die direkt aus input in den Datensatz übernommen werden dürfen
      validate: (input) =>
        typeof input.cancelReason === 'string' && input.cancelReason.length > 200
          ? [{ field: 'cancelReason', message: 'Stornierungsgrund darf 200 Zeichen nicht überschreiten' }]
          : null,
      set: ({ actor }) => ({ cancelledBy: actor.id }), // Serverseitig abgeleitete Felder, die atomar geschrieben werden
    },
  },
});
```

- **Aufgaben von `accept`, `validate` und `set`**: `accept` listet ausschließlich die Zeichenketten-Feldnamen auf, die direkt aus `input` kopiert werden dürfen; die Eingabevalidierung gehört in `validate(input)`; serverseitig abgeleitete Felder gehören in `set()` (taucht ein Feldname in beiden auf, überschreibt `set` den Wert aus `accept`). Keine dieser drei Stellen – und auch keine an `create` übergebenen Startwerte – darf vom Lebenszyklus verwaltete Felder (`stateField`, `changedAtField`, `versionField`, `definitionField`, `dueAtField` usw.) ändern.
- Um ein Ablaufdiagramm zu exportieren, rufen Sie `toMermaid(describeLifecycle(orderLifecycleV1))` auf.

### Schritt 2: Datenbank anbinden und Laufzeit registrieren

`@nocobase/lifecycle` liefert keine Datenbank-Migrationsdateien mit. Ihre Anwendung muss `stateField`, `changedAtField` und `versionField` (sowie bei Bedarf `definitionField` und `dueAtField`) in Migrationen zur Geschäftstabelle hinzufügen und die Begleittabellen anlegen:

- Zwei Kerntabellen, exportiert in `LIFECYCLE_COLLECTIONS`: `lifecycleTransitions` (Übergangshistorie) und `lifecycleEffectRuns` (Ausführungen asynchroner Effekte);
- Wenn Sie `runtime.create(..., { requestId })` für idempotentes Erstellen verwenden, legen Sie außerdem `lifecycleCreationRequests` an (anpassbar über `new LifecycleRuntime({ creationRequestsCollection })`).

Bauen Sie `LifecycleRuntime` in einem `ServiceProvider` zusammen und registrieren Sie ihn im Container:

```ts
// server/providers/order-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import { ServiceProvider, createServiceToken } from '@nocobase/service-provider';
import { orderLifecycleV1 } from '../lifecycles/order.js';

export const orderLifecycleRuntimeToken = createServiceToken<LifecycleRuntime>(
  'app/order-lifecycle-runtime',
);

export default class OrderLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-lifecycle';

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const store = createRepositoryLifecycleStore(database);
    const runtime = new LifecycleRuntime({ store });

    runtime.register(orderLifecycleV1);
    this.app.container.instance(orderLifecycleRuntimeToken, runtime);
  }
}
```

- **Hinweis zu SQLite-Deadlocks**: Wenn Guards oder transaktionale Hooks über `services` auf die Datenbank zugreifen, übergeben Sie bei der Registrierung stets eine Factory-Funktion `services: (txHandle) => ({ ... })`, damit Abfragen die aktive Transaktionsverbindung wiederverwenden. Ein erneuter Zugriff über die äußere `database`-Verbindung innerhalb einer SQLite-Transaktion verursacht einen Deadlock.

### Schritt 3: Datensätze anlegen und Übergänge in Endpoints fortschalten

Rufen Sie `runtime.create()` und `runtime.fire()` in Geschäftsrouten oder Services auf und kombinieren Sie sie mit `lifecycleErrorFields(error)`, um fachliche Ablehnungen in standardisierte `ApiError`-Antworten zu überführen (siehe [Routen](routes.md)):

```ts
import { ApiError } from '@nocobase/app-server/router';
import {
  LifecycleError,
  lifecycleErrorFields,
  type LifecycleRuntime,
} from '@nocobase/lifecycle';

export async function createAndPayOrder(
  runtime: LifecycleRuntime,
  userId: string,
  createKey: string,
  payKey: string,
) {
  try {
    // 1. Datensatz im Anfangszustand anlegen (requestId für idempotentes Erstellen übergeben)
    const { record } = await runtime.create(
      'order_v1',
      { amountCents: 19_900 },
      { actor: { id: userId }, requestId: createKey },
    );

    // 2. Übergang fortschalten (manual: true weist reine Systemübergänge mit manual: false ab)
    const moved = await runtime.fire('order_v1', record.id, 'pay', {
      actor: { id: userId },
      manual: true,
      requestId: payKey,
    });
    return moved.record;
  } catch (error) {
    if (error instanceof LifecycleError) {
      // Serverseitige Fehler (z. B. ungültige Definitionen oder unzulässige set-Schreibvorgänge) liefern undefined; für 500 erneut werfen
      const fields = lifecycleErrorFields(error);
      if (fields) {
        throw new ApiError({ ...fields, domain: 'orders' });
      }
    }
    throw error;
  }
}
```

- **Fehlercode-Zuordnung**: `GUARD_REJECTED` wird standardmäßig auf `PERMISSION_DENIED` (`403`) abgebildet; wenn jeder Blocker `kind: 'precondition'` besitzt, wird es auf `FAILED_PRECONDITION` (`400`) abgebildet.
- **Regeln für idempotente `requestId`**: Werte dürfen nicht mit `'$'` beginnen (reserviert für interne Versionsschlüssel). Wird dieselbe `requestId` mit einer anderen Payload wiederholt, wirft `create()` / `fire()` `REQUEST_REUSED` (`400`) und `management.manage()` `CONFLICT` (`409`).

## Kernfunktionen bei Bedarf ergänzen

### Verzweigungen mit mehreren Zielen, übergreifende Guards und transaktionale Hooks

- **Verzweigungen mit mehreren Zielen und Systemübergänge**: Wenn `to` ein Array aus Zielzuständen ist (etwa `to: ['paid', 'cancelled']`), stellen Sie `route({ record, input })` bereit, um das Ziel dynamisch zu bestimmen. Übergänge, die ausschließlich von Servercode oder Effekt-Callbacks ausgelöst werden, können `manual: false` setzen, um direkte manuelle Auslösungen zu sperren. Andere Plugins können zur Laufzeit über `runtime.addGuard(lifecycle, transitions, guard)` übergreifende Guards anhängen.
- **Ausführungsreihenfolge transaktionaler Hooks**: Nutzen Sie Zustands- oder Übergangs-Hooks, um zugehörige Tabellen in derselben Transaktion zu beschreiben (wirft ein Hook einen Fehler, wird der Übergang zurückgerollt; führen Sie in transaktionalen Hooks niemals externe Netzwerkanfragen aus):
  1. `onLeaveState` (zuerst der eigene Hook des Zustands, danach der Lebenszyklus-Hook);
  2. `onEnterState` (zuerst der eigene Hook des Zustands, danach der Lebenszyklus-Hook; darf `afterEntry()` registrieren);
  3. `onTransition` (Hook auf dem aktuellen Übergang);
  4. Persistieren der Datensätze für asynchrone Effektläufe aus dem `onEnter` des Zielzustands;
  5. Ausführen der in Schritt 2 registrierten `afterEntry()`-Callbacks.

### Asynchrone Effekte, Zeitauslöser und Hintergrundplanung

Für externe Zahlungs-Gateways oder E-Mails deklarieren Sie asynchrone Effekte mit `defineEffect()` und binden sie über `onEnter` auf oberster Ebene (oder über `effects` am Übergang) in `defineLifecycle` ein. Deklarieren Sie zeitgesteuerte automatische Fortschaltungen über die Top-Level-**Objekt-Map** `triggers`:

```ts
// server/lifecycles/order-payment.ts
import {
  EffectFailure,
  defineEffect,
  defineLifecycle,
  type LifecycleRecord,
  type LifecycleTypes,
} from '@nocobase/lifecycle';

export interface OrderPaymentRecord extends LifecycleRecord {
  id: string;
  status: 'pending' | 'paying' | 'paid' | 'shipped' | 'cancelled';
  statusChangedAt: string;
  lifecycleVersion: number;
  amountCents: number;
  paidAmountCents?: number;
}

export interface OrderPaymentTypes extends LifecycleTypes {
  state: OrderPaymentRecord['status'];
  record: OrderPaymentRecord;
  services: {
    paymentGateway: {
      createCharge(orderId: string, amountCents: number): Promise<{ chargeId: string }>;
    };
  };
  parameters: { paymentTimeoutMinutes: number };
}

export const createPaymentCharge = defineEffect<OrderPaymentTypes>({
  name: 'createPaymentCharge',
  timeoutMs: 30_000, // Timeout pro Versuch; das Concurrency-leaseMs wird in LifecycleRuntimeOptions konfiguriert (Standard 5 Minuten)
  retry: { attempts: 3, backoffMs: 2_000, factor: 2 },
  onSuccess: 'confirmPayment',
  onFailure: 'cancel',
  async run({ record, services }) {
    if (record.amountCents > 50_000_000) {
      // EffectFailure hat standardmäßig retry: false, beendet Wiederholungen sofort und fällt in onFailure
      throw new EffectFailure('AMOUNT_LIMIT_EXCEEDED', 'Einzelzahlungslimit überschritten');
    }
    const charge = await services.paymentGateway.createCharge(
      record.id,
      record.amountCents,
    );
    return { paidAmountCents: record.amountCents, chargeId: charge.chargeId };
  },
});

export const orderPaymentV1 = defineLifecycle<OrderPaymentTypes>({
  name: 'order_payment_v1',
  key: 'order_payment',
  version: 1,
  collection: 'orders',
  initial: 'pending',
  stateField: 'status',
  changedAtField: 'statusChangedAt',
  versionField: 'lifecycleVersion',
  parameters: { paymentTimeoutMinutes: 30 },
  states: [
    { name: 'pending', title: 'Zahlung ausstehend' },
    { name: 'paying', title: 'Zahlung läuft' },
    { name: 'paid', title: 'Bezahlt' },
    { name: 'shipped', title: 'Versendet', final: true },
    { name: 'cancelled', title: 'Storniert', final: true },
  ],
  onEnter: {
    paying: [createPaymentCharge],
  },
  transitions: {
    startPayment: { from: 'pending', to: 'paying' },
    confirmPayment: {
      from: 'paying',
      to: ['paid', 'cancelled'],
      manual: false,
      route: ({ record, input }) =>
        Number(input.paidAmountCents) >= record.amountCents ? 'paid' : 'cancelled',
      set: ({ input }) => ({ paidAmountCents: Number(input.paidAmountCents) }),
    },
    ship: { from: 'paid', to: 'shipped' },
    cancel: { from: ['pending', 'paying'], to: 'cancelled' },
  },
  triggers: {
    expireUnpaidOrder: {
      when: 'pending',
      after: (parameters) => parameters.paymentTimeoutMinutes * 60_000,
      transition: 'cancel',
    },
  },
});
```

Verbinden Sie den Versand asynchroner Effekte und die 60-sekündigen periodischen Durchläufe (Lease-Rückgewinnung `reclaim` → Zeitauslöser `runTriggers` → Bereinigung `onSweep`) mithilfe von `createLifecycleJobs` aus `@nocobase/lifecycle/jobs` in einem `ServiceProvider` mit [Hintergrundjobs](jobs.md):

```ts
// server/providers/order-payment-lifecycle.ts
import type { Application } from '@nocobase/app-server/application';
import { jobExecutorServiceToken } from '@nocobase/app-server/jobs';
import { databaseManagerToken } from '@nocobase/db';
import {
  LifecycleRuntime,
  createRepositoryLifecycleStore,
} from '@nocobase/lifecycle';
import {
  createLifecycleJobs,
  type LifecycleJobs,
} from '@nocobase/lifecycle/jobs';
import { ServiceProvider } from '@nocobase/service-provider';
import { orderPaymentV1 } from '../lifecycles/order-payment.js';

export default class OrderPaymentLifecycleProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-payment-lifecycle';
  private runtime?: LifecycleRuntime;
  private lifecycleJobs?: LifecycleJobs;

  override boot(): void {
    const database = this.app.container.resolve(databaseManagerToken);
    const jobsService = this.app.container.resolve(jobExecutorServiceToken);
    const store = createRepositoryLifecycleStore(database);

    this.lifecycleJobs = createLifecycleJobs({
      jobs: jobsService.getJobExecutor('@my-app/orders-lifecycle'),
      schedule: jobsService.getScheduleExecutor('@my-app/orders-lifecycle'),
      jobName: 'orders/lifecycle-effect',
      sweepEveryMs: 60_000,
      onSweep: async () => {
        const cutoff = new Date(Date.now() - 30 * 86_400_000);
        await this.runtime?.prune({ olderThan: cutoff });
      },
    });

    this.runtime = new LifecycleRuntime({
      store,
      dispatcher: this.lifecycleJobs,
    });
    this.runtime.register(orderPaymentV1, {
      services: (txHandle) => ({
        paymentGateway: createPaymentGateway(txHandle),
      }),
    });
  }

  override async start(): Promise<void> {
    if (this.runtime && this.lifecycleJobs) {
      await this.lifecycleJobs.start(this.runtime);
    }
  }

  override async shutdown(): Promise<void> {
    await this.lifecycleJobs?.shutdown();
  }
}
```

- **Gewöhnlicher `Error` vs. `EffectFailure`**: Normale Ausnahmen werden gemäß `retry` mit Backoff wiederholt; `EffectFailure` verwendet standardmäßig `retry: false`, bricht Wiederholungen sofort ab und löst `onFailure` aus (übergeben Sie explizit `{ retry: true }`, wenn Wiederholungen gewünscht sind).
- **Kompensation ausstehender Fortsetzungen**: Schlägt das Auslösen von `onSuccess` oder `onFailure` nach Abschluss eines Effekts wegen eines Lock-Konflikts fehl, persistiert die Engine eine ausstehende Fortsetzung und wiederholt sie automatisch mit Backoff (standardmäßig bis zu 10 Versuche; nach Erreichen des Limits können Betreiber sie weiterhin manuell über `runtime.continueRun()` fortsetzen). `runtime.prune()` bereinigt standardmäßig nur Läufe im Zustand `succeeded` und `cancelled` und löscht niemals Datensätze mit ausstehender Fortsetzung.

## Erweitert: Versionierung, Eingriffe in laufende Vorgänge und Multi-Workflow-Koordination

### Mehrere Definitionsversionen und Parameter-Snapshots

Wenn Regeln inkompatibel geändert werden, verändern Sie die bestehende Definition niemals direkt. Fügen Sie eine neue Definition mit demselben `key` und einer erhöhten `version` hinzu (etwa `order_payment_v2`), die dieselbe Geschäftstabelle und dasselbe `definitionField` nutzt. Neue Datensätze binden sich an die neueste Version, während laufende Datensätze unter ihrer ursprünglichen Version abgeschlossen werden.

Wenn Betreiber Parameter dynamisch anpassen müssen, **ohne bereits laufende Datensätze zu beeinflussen**, deklarieren Sie `parameterConfiguration` in der Definition (sind zusätzlich `triggers` vorhanden, **muss `dueAtField` deklariert werden**, andernfalls wirft das Laden `INVALID_DEFINITION`, und der Scan nutzt den Index `(stateField, dueAtField)`; ohne `parameterConfiguration` liest `runTriggers()` ausschließlich synchrone Parameter und berechnet Fälligkeiten aus `changedAtField`). Nachdem Sie die 6 Parametertabellen aus `LIFECYCLE_PARAMETER_COLLECTIONS` in Migrationen angelegt haben, registrieren Sie die Definition mit `StoredLifecycleParameters`:

```ts
import { StoredLifecycleParameters } from '@nocobase/lifecycle';

const paramStore = new StoredLifecycleParameters(store);
runtime.register(orderPaymentV2, {
  parameterConfiguration: {
    store: paramStore,
    scope: (context) => String(context.record?.tenantId ?? 'default'),
  },
});
```

### Administratives Eingreifen in laufende Vorgänge und Realtime-Frontend-Integration

- **Steuerung laufender Vorgänge (`management`)**: Das Deklarieren einer `management`-Policy stellt berechtigungsgeschützte Aktionen für `suspend` / `resume` (der Aufruf von `tx.fire()` innerhalb von `onResume` ist verboten) sowie `reset` / `restartAt` (kombiniert mit `onReenter` für Bereinigung und Neuinitialisierung) bereit. `runtime.history()` filtert administrative `$manage`-Einträge automatisch heraus; Verwaltungsdetails und -verlauf lesen Sie über `await runtime.managementDetails(key, recordId, actor, authorize)`.
- **Hinweis zu No-op-Update-Ereignissen**: Beim Erwerb einer Zeilensperre innerhalb einer Transaktion führt die Engine ein No-op-`UPDATE` aus, das keine Fachfelder verändert, jedoch den `updated`-Callback der [Datenänderungsereignisse](../database/events.md) auslöst. Fachliche Listener sollten daher prüfen, ob sich relevante Felder tatsächlich geändert haben, bevor nachgelagerte Logik ausgeführt wird.
- **Realtime-Aktualisierung und Frontend-Integration**: Verknüpfen Sie `runtime.onChange(filter, listener)` mit einem [Realtime](realtime.md)-Topic, um das Frontend sofort zu aktualisieren. Im Frontend sprechen Sie die Standard-Endpoints über `@nocobase/lifecycle/react` (`createLifecycleClient`, `useLifecycle`, `createLifecycleHook`) an und verwenden die Komponente `#components/lifecycle-diagram` aus der Standardvorlage zum Darstellen von Zustandsdiagrammen.

### Pro-Koordination mehrerer Workflows

Wenn ein übergeordneter Datensatz in einem Wartezustand mehrere untergeordnete Workflows anstoßen muss (etwa wenn ein Auftrag beim Eintritt in `fulfilling` parallel Kommissionierung im Lager und Betrugsprüfung als Kinddatensätze startet) und automatisch fortschreiten soll, sobald die Ergebnisse der Kindprozesse eine Regel erfüllen, nutzen Sie das Pro-Plugin `@nocobase/app-plugin-lifecycle-coordination` (in Professional- und Enterprise-Vorlagen vorinstalliert, aber standardmäßig deaktiviert; vor der Nutzung explizit in `server/plugins.ts` registrieren):

- **Wartezustand und Kind-Bindung**: Deklarieren Sie den übergeordneten Wartezustand über `LifecycleCoordinator.waitingState(resolveCoordinator, stateName, key, planner)`. Kindtabellen müssen eine JSON-Spalte namens `coordination` reservieren.
- **Abschlussübergänge schützen**: Übergeordnete Abschlussübergänge müssen `manual: false` deklarieren; rufen Sie nach der Registrierung `coordinator.protect(parentLifecycle, [...])` auf, damit externe Aufrufer den Koordinator nicht umgehen können.
- **Aggregation und verbleibende Zweige**: Unterstützt eine Erfolgs-Schwelle `required` oder eigene Strategien, die über `coordinator.registerStrategy(...)` registriert werden. Endzustände der Kindprozesse rufen `coordinator.complete()` auf, und noch laufende Geschwisterzweige folgen `remaining: 'retain' | 'cancel'`.
- **Wiedereintritt und Wiederherstellung**: Stellt der übergeordnete Prozess `reset` / `restartAt` bereit, müssen Sie `waitingState.onReenter` in `management.onReenter` einbinden. Rufen Sie `coordinator.recover()` beim Anwendungsstart sowie im `onSweep` von `createLifecycleJobs` auf und kapseln Sie Geschäftstransaktionen, die das Koordinations-Ledger berühren, mit `coordinator.transaction()`, um Nebenläufigkeitskonflikte automatisch erneut zu versuchen.

## Unit-Tests

`@nocobase/lifecycle/testing` enthält einen In-Memory-Store, eine virtuelle Uhr und einen prozessinternen synchronen Dispatcher, sodass Sie den Wiederholungs-Backoff der Effekte und die automatische Timeout-Stornierung von `orderPaymentV1` ohne echte Datenbank oder Hintergrund-Queue testen können:

```ts
import { createLifecycleTestKit } from '@nocobase/lifecycle/testing';
import { describe, expect, it } from 'vitest';
import { orderPaymentV1 } from '../server/lifecycles/order-payment.js';

describe('order payment lifecycle', () => {
  it('retries failed payment charge and expires unpaid orders', async () => {
    const kit = createLifecycleTestKit(orderPaymentV1, {
      now: '2026-06-01T00:00:00Z',
      services: {
        paymentGateway: {
          createCharge: async (orderId) => ({ chargeId: `chg_${orderId}` }),
        },
      },
      parameters: { paymentTimeoutMinutes: 15 },
    });

    const order = await kit.start({ amountCents: 12_000 }, { actor: 'customer-1' });

    // Einen fehlgeschlagenen externen Zahlungsversuch simulieren und Backoff-Wiederholung prüfen
    kit.failEffect('createPaymentCharge', { times: 1 });
    await kit.fire(order, 'startPayment', {}, { actor: 'customer-1' });

    kit.advance({ seconds: 5 });
    expect(await kit.runDue()).toBe(1);
    expect(kit.get(order).status).toBe('paid');

    // Automatische Timeout-Stornierung prüfen
    const unpaid = await kit.start({ amountCents: 8_000 }, { actor: 'customer-2' });
    kit.advance({ minutes: 16 });
    expect(await kit.runTriggers()).toBe(1);
    expect(kit.get(unpaid).status).toBe('cancelled');
  });
});
```

## Weiterführende Dokumentation

- [Hintergrundjobs](jobs.md): Nutzung von `jobExecutorServiceToken`, `JobExecutor` und `ScheduleExecutor`
- [Realtime](realtime.md): Weiterleiten von `runtime.onChange()` an Live-Abonnements im Frontend
- [Routen](routes.md): Standardisierte `ApiError`-Fehlerantworten und Konventionen für idempotente Schreib-Endpoints
- [Transaktionen](../database/transactions.md) und [Datenänderungsereignisse](../database/events.md): Grenzen von Datenbanktransaktionen und Besonderheiten bei Repository-Änderungs-Listenern
- [Datensatz-Lebenszyklen](../../../manual/foundation/lifecycles.md) und [Überblick](../../../manual/foundation/approvals/overview.md): Workflows in der Admin-Oberfläche einsehen und zwischen Lebenszyklen und dem Freigaben-Plugin wählen
- [Tests](../testing.md): Isolierte Anwendungstestumgebungen strukturieren
