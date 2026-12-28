---
title: Datenänderungsereignisse
metaDescription: "Zeilenbezogene Repository-Änderungsereignisse in NocoBase 3 (einschließlich verschachtelter Relations-Schreibvorgänge) mit connection.onRepositoryMutation abonnieren: Lebenszyklusregistrierung, Semantik von inTransaction und afterCommit, Optimierung von Massenschreibvorgängen per keys: false, Weitergabe von meta und values sowie Grenzen im Multi-Node-Betrieb."
---

Ein einzelner Repository-Schreibvorgang kann gleichzeitig einen Stammdatensatz, verknüpfte Zieldatensätze und n:m-Verknüpfungstabellen ändern. Mit `connection.onRepositoryMutation()` können Module, die an bestimmten Collections interessiert sind, diese zeilenbezogenen Änderungen zentral abonnieren, ohne an jeder Schreibstelle manuell Benachrichtigungen auszulösen. Wenn Sie lediglich eine Bereinigung nach dem Commit für eine einzelne bekannte Schreibstelle benötigen, bevorzugen Sie das leichtgewichtigere [Transaktions-`afterCommit`](transactions.md).

## Abonnieren und Ereignisstruktur

### Registrierung, Optionen und Lebenszyklusverwaltung

In einer Anwendung oder einem Plugin lösen Sie typischerweise `databaseManagerToken` im Hook `boot()` oder `ready()` eines [ServiceProvider](../server/services-and-container.md) auf, um Abonnements zu registrieren, und rufen in `shutdown()` die zurückgegebene Abmeldefunktion auf, um Listener freizugeben:

```ts
import type { Application } from '@nocobase/app-server/application';
import { databaseManagerToken } from '@nocobase/db';
import { ServiceProvider } from '@nocobase/service-provider';

export default class OrderEventsProvider extends ServiceProvider<Application> {
  readonly name = 'app/order-events';
  private off?: () => void;

  override async boot(): Promise<void> {
    if (!this.app.container.has(databaseManagerToken)) return;
    const db = this.app.container.resolve(databaseManagerToken);

    this.off = db.connection('main').onRepositoryMutation(
      {
        id: 'order-change-watcher',
        collections: ['orders', 'orderItems'],
      },
      {
        afterCommit: async (events) => {
          for (const event of events) {
            if (event.granularity !== 'rows') continue;
            for (const change of event.changes) {
              console.log(change.collection, change.kind, change.key);
            }
          }
        },
      },
    );
  }

  override async shutdown(): Promise<void> {
    this.off?.();
    this.off = undefined;
  }
}
```

Abonnement-Optionen:

| Option | Standardwert | Beschreibung |
| --- | --- | --- |
| `collections` | Erforderlich | Nicht-leeres Array logischer Collection-Namen; wird ausgelöst, sobald eine der aufgeführten Collections berührt wird |
| `id` | Keine | Diagnosekennung, die in Fehler-Callback-Kontexten und in der Ausgabe von `explainRepositoryEvents()` angezeigt wird |
| `keys` | `true` | Ob Massenschreibvorgänge Schlüssel auf Zeilenebene sammeln müssen; setzen Sie `false`, wenn Sie lediglich wissen müssen, dass sich eine Tabelle geändert hat, um Zeilensperren zu vermeiden |
| `values` | `false` | Ob `created`-/`updated`-Änderungen die normalisierten logischen geschriebenen Werte enthalten (achten Sie auf die Offenlegung sensibler Felder und aktivieren Sie diese Option nur bei Bedarf) |

Abonnements hängen an der Stammverbindung und werden über alle daraus abgeleiteten Transaktionsverbindungen und `withPolicies()`-Verbindungen geteilt, während verschiedene benannte Verbindungen voneinander unabhängig bleiben (eingeschränkte Handles aus `restrict()` stellen `onRepositoryMutation()` nicht bereit). Existiert auf einer Collection kein passendes Abonnement, verursachen Repository-Schreibvorgänge keinerlei Zusatzaufwand.

### Ereignis-Payload und Änderungen auf Zeilenebene

Das Ausführen einer Einzelzeilen-Aktualisierung auf `orders` (`updateOne({ filter: { id: 'order-1' }, values: { status: 'paid' } })`) liefert folgendes Ereignis-Array an `afterCommit`:

```json
[
  {
    "operationId": "8f2b8a34-4a62-4e7d-9b30-1f8e7a5a1c20",
    "connection": "main",
    "collection": "orders",
    "operation": "updateOne",
    "scope": "connection",
    "meta": {},
    "granularity": "rows",
    "changes": [
      {
        "collection": "orders",
        "kind": "updated",
        "key": { "id": "order-1" },
        "fields": ["status"]
      }
    ]
  }
]
```

- **Allgemeine Felder**: `operationId` identifiziert den Aufruf eindeutig (verkettete Schreibvorgänge, die innerhalb eines Listeners ausgelöst werden, enthalten zusätzlich `parentOperationId`); `collection` ist die Einstiegs-Stamm-Collection; `operation` ist der Name der Repository-Schreibmethode; `scope` gibt an, ob der Schreibvorgang innerhalb einer expliziten Transaktion (`'transaction'`) oder als einzelner impliziter Aufruf (`'connection'`) lief.
- **Zwei Granularitäten**: `granularity === 'rows'` enthält `changes: RowChange[]`; `granularity === 'count'` enthält lediglich die Anzahl betroffener Zeilen `count`. Prüfen Sie stets `event.granularity === 'rows'`, bevor Sie auf `event.changes` zugreifen.
- **`key` und `fields`**: `key` stammt aus dem Primärschlüssel der Tabelle oder dem ersten vollständig nicht-null Unique-Constraint; `fields` listet die logischen Feldnamen auf, die im Aufruf beschrieben wurden (einschließlich des Versionsfelds bei aktiviertem Optimistic Locking); `deleted`-Änderungen lassen `fields` und `values` weg.

### Ereigniszuordnung für verschachtelte Relations-Schreibvorgänge

Wenn ein Einzelzeilen-Schreibvorgang mehrere Relationen zugleich verändert, werden alle betroffenen Stamm-, Kind- und Verknüpfungstabellenzeilen im `changes`-Array desselben Ereignisses zusammengefasst:

| Relationstyp | Relationsaktion | `RowChange` im Ereignis |
| --- | --- | --- |
| `belongsTo` | `connect` / `disconnect` | Fremdschlüsselfeld der Quelltabelle wird als `updated` erfasst (Zieltabelle unberührt) |
| `belongsTo` | `create` / `delete` | Zieltabelle wird als `created` / `deleted` erfasst; Fremdschlüsselfeld der Quelltabelle wird als `updated` erfasst |
| `hasOne` / `hasMany` | `create` / `delete` | Zieltabelle wird als `created` / `deleted` erfasst |
| `hasOne` / `hasMany` | `connect` / `disconnect` / `set` | Fremdschlüsselfeld der Zieltabelle wird als `updated` erfasst |
| `belongsToMany` | `connect` / `create` | Zeile der Verknüpfungstabelle wird als `created` erfasst (Aktualisieren von Zusatzfeldern auf einer bestehenden Verknüpfung ist `updated`); `create` erfasst zusätzlich das Ziel als `created` |
| `belongsToMany` | `disconnect` / Entfernungen durch `set` | Zeile der Verknüpfungstabelle wird als `deleted` erfasst |
| `belongsToMany` | `delete` | Zielzeile sowie alle darauf verweisenden Zeilen der Verknüpfungstabelle werden als `deleted` erfasst |

> [!NOTE]
> - **`key`-Regel für n:m-Verknüpfungstabellen**: Der `key` einer Verknüpfungstabelle setzt sich immer aus beiden Fremdschlüsseln zusammen (etwa `{ orderId, tagId }`), unabhängig davon, ob die Verknüpfungstabelle einen eigenen Primärschlüssel definiert.
> - **Zuordnung und Filterung von Abonnements**: Die Zuordnung prüft die Stamm-Collection sowie jede tatsächlich in `changes` beschriebene Collection. So ändert `customer: { connect }` ausschließlich `orders.customerId`, ohne in `customers` zu schreiben, und löst daher keinen Listener aus, der nur `customers` abonniert hat. Um Änderungen an Bestell-Tag-Verknüpfungen zu beobachten, abonnieren Sie die Verknüpfungstabelle `orderTags` und filtern `event.changes` innerhalb Ihres Listeners nach `change.collection`.

## `inTransaction` und `afterCommit`

Geben Sie beim Registrieren eines Abonnements mindestens `inTransaction` oder `afterCommit` an. Mehrere Abonnements derselben Phase werden nacheinander in Registrierungsreihenfolge abgewartet:

| Phase | Zeitpunkt und Argumente | Fehlerfolge | Typische Anwendungsfälle |
| --- | --- | --- | --- |
| `inTransaction(event, tx)` | Nach Abschluss des Schreibvorgangs dieses Aufrufs, vor Ende der Transaktion; erhält ein einzelnes Ereignis und die **aktuelle Transaktionsverbindung** | Bricht nachfolgende Listener ab, verwirft das `afterCommit` dieses Aufrufs und rollt die Transaktion zurück | Audit-Zeilen in derselben Transaktion, abgeleitete Tabellen, Outbox-Datensätze oder Invariantenprüfung nach dem Schreiben |
| `afterCommit(events, rootConn)` | Nach dem Commit der äußersten Transaktion; erhält ein Array aller passenden Ereignisse dieser Transaktion und die **Stammverbindung** | Rollt committete Daten nicht zurück und beeinflusst keine anderen Abonnements; wird an `onRepositoryEventError` weitergeleitet | Invalidierung gemeinsamer Caches, Auslösen von Hintergrundjobs, Echtzeit-Push-Benachrichtigungen |

### Validierung nach dem Schreiben, Auditing in derselben Transaktion und Versand nach dem Commit

Nutzen Sie `inTransaction`, um den Zustand nach dem Schreiben zu prüfen und bei Bedarf per Fehler zurückzurollen, oder um Audit-Logs atomar zusammen mit der fachlichen Änderung zu schreiben:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-audit-and-guard', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      if (event.granularity !== 'rows') return;

      for (const change of event.changes) {
        if (change.collection !== 'orders') continue;

        // Validierung nach dem Schreiben: Löschen einer Bestellung verhindern, solange noch offene Positionen bestehen
        if (change.kind === 'deleted') {
          const hasPendingItems = await tx.repository('orderItems').exists({
            filter: { orderId: String(change.key.id), status: 'pending' },
          });
          if (hasPendingItems) {
            throw new Error(`Bestellung ${String(change.key.id)} enthält noch ausstehende Positionen.`);
          }
        }
      }

      // Audit-Zeilen in derselben Transaktion wie die fachliche Schreiboperation erfassen
      await tx.repository('auditLogs').createMany({
        values: event.changes.map((change) => ({
          operationId: event.operationId,
          collection: change.collection,
          kind: change.kind,
          recordKey: change.key,
          fields: change.fields ?? [],
        })),
      });
    },
  },
);
```

`@nocobase/db` bietet bewusst keine `before`-Phase und keine Ereignis-Hooks, die `values` verändern: Standardwerte, Codecs und Schreib-Allowlists gehören in Collection-Definitionen und [Richtlinien](repositories.md#richtlinien-und-schreib-allowlists-binden). Wenn Sie einen Schreibvorgang ablehnen müssen, prüfen Sie den Zustand nach dem Schreiben in `inTransaction` und werfen einen Fehler; weder Einzelzeilen-Löschungen noch Massen-`deleteMany` oder verschachtelte Löschungen aus einer übergeordneten Tabelle können diese Prüfung umgehen.

Nutzen Sie `afterCommit` für asynchrone Benachrichtigungen nach dem Commit oder zum Einreihen von Jobs; mehrere Schreibvorgänge innerhalb einer äußeren Transaktion werden in ein einzelnes geordnetes `events`-Array zusammengeführt:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-search-sync', collections: ['orders', 'orderItems'] },
  {
    afterCommit: async (events) => {
      const ids = new Set<string>();
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders') ids.add(String(change.key.id));
        }
      }
      for (const orderId of ids) {
        await jobExecutor.addJob(new ReindexOrderJob({ orderId }));
      }
    },
  },
);
```

### Transaktionen, Richtlinien und Rekursionsregeln

- **Rollbacks und Savepoints**: Wird eine äußere Transaktion zurückgerollt, läuft `afterCommit` nicht; wird ein verschachtelter `tx.transaction()`-Savepoint zurückgerollt, werden ausschließlich die Ereignisse dieses Savepoints verworfen. Fangen Sie innerhalb einer expliziten Transaktion niemals eine Ausnahme aus `inTransaction` mit `try / catch` ab, um danach weiter zu committen (bereits ausgeführtes SQL würde committet, während `afterCommit` bereits verworfen wurde); kapseln Sie optionale Schritte stattdessen in einem verschachtelten `tx.transaction()`-Savepoint.
- **Erbt keine Aufrufer-Richtlinien**: Schreibvorgänge über `withPolicies()` oder `restrict()` lösen weiterhin Ereignisse aus, jedoch tragen die an Listener übergebenen `tx` und `rootConn` **nicht** die Richtlinieneinschränkungen des Aufrufers; rufen Sie explizit `tx.withPolicies(...)` oder `tx.restrict(...)` auf, wenn Schreibvorgänge im Listener eine Richtliniendurchsetzung erfordern.
- **Rückkopplungsschleifen verhindern**: Schreiben Listener zweier Collections rekursiv gegenseitig ineinander und überschreiten dabei die Tiefengrenze (Standard `8`), wird der nächste Schreibvorgang noch vor der Ausführung mit `REPOSITORY_EVENT_RECURSION` abgewiesen.
- **Fehler-Callback und Tiefengrenze**: `db.transaction()` wartet auf den Abschluss aller `afterCommit`-Listener, bevor es auflöst – lagern Sie langsame Arbeit daher in [Hintergrundjobs](../server/jobs.md) aus. Konfigurieren Sie das Rekursionslimit und den Fehler-Callback für `afterCommit` unter der Zielverbindung in `server/config/database.ts`:

```ts
// server/config/database.ts -> connections.main
repositoryEventMaxDepth: 8,
onRepositoryEventError(error, { subscriptionId, operationIds }) {
  console.error('Repository-Ereignis-Listener fehlgeschlagen:', subscriptionId, operationIds, error);
},
```

> [!TIP]
> Wenn Sie innerhalb eines Listeners erneut in die Datenbank schreiben, verwenden Sie stets das an den Callback übergebene Argument `tx` oder `rootConn`, statt es mit einem äußeren `db.repository(...)` zu umgehen – andernfalls gehen die `parentOperationId`-Nachverfolgung und der Schutz vor Rekursionstiefe verloren. Denken Sie außerdem daran, dass die ursprüngliche Transaktion beim Ausführen von `afterCommit` bereits beendet ist, und verwenden Sie die ursprüngliche Transaktionsverbindung dort niemals weiter.

## Optimierung von Massenschreibvorgängen (`keys: false`) und Diagnose

Einzelzeilen-Schreibvorgänge kennen ihre Zeilenschlüssel von Natur aus, weshalb ihre Granularität immer `rows` ist. Bei Massenschreibvorgängen (`updateMany`, `deleteMany`, `createMany`) erfordert die Standardeinstellung `keys: true` das Ermitteln jedes betroffenen Primärschlüssels: `updateMany` und `deleteMany` sperren Zeilen zunächst, um Schlüssel zu sammeln, bevor sie stapelweise schreiben, und auch `createMany` mit datenbankgenerierten Primärschlüsseln verursacht zusätzlichen Aufwand für das Auslesen der Schlüssel.

- **`keys` für Benachrichtigungen auf Tabellenebene deaktivieren**: Wenn ein Listener lediglich erfahren muss, dass sich eine Tabelle geändert hat, um einen vollständigen Cache-Eintrag zu invalidieren, setzen Sie explizit `keys: false`, damit der Vorgang auf dem Einzelanweisungs-Pfad bleibt (`granularity: 'count'`) und Zeilensperren vermeidet:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'tags-cache-invalidator', collections: ['tags', 'orderTags'], keys: false },
  {
    afterCommit: async () => {
      await cache.delete('tags:all');
    },
  },
);
```

- **Regel für geteilte Tabellen**: Behält **irgendein** passendes Abonnement auf derselben Collection die Standardeinstellung `keys: true` bei (oder übergibt der Aufruf `select`, um Datensätze zurückzugeben), wählt der Massenschreibvorgang den schlüsselbasierten Pfad und jedes passende Abonnement erhält `granularity: 'rows'`.
- **Ausführungspfade analysieren**: Rufen Sie zur Leistungsdiagnose bei Massenschreibvorgängen `await db.connection('main').explainRepositoryEvents({ collection: 'orderItems', operation: 'updateMany' })` auf, um aktive Abonnements, Ausführungs-`strategy`, Granularität und das eventuelle Öffnen einer impliziten Transaktion einzusehen.

## Kontext (`meta`) und geschriebene Werte (`values`) weitergeben

### Fachlichen Kontext mit `meta` weitergeben

Ereignisse enthalten standardmäßig nicht, wer einen Schreibvorgang ausgelöst hat oder warum. Um Audit-Akteure, Anfragequellen oder anderen fachlichen Kontext weiterzugeben, deklarieren Sie mit `defineRepositoryEventMeta<T>(namespace)` ein typisiertes Namespace-Handle, übergeben es im `meta`-Array des Schreibaufrufs und lesen es innerhalb von Listenern mit `.read(event)` aus:

```ts
import { defineRepositoryEventMeta } from '@nocobase/db';

// In einem gemeinsamen Modul definieren; eindeutige Namespaces verhindern Kollisionen zwischen Plugins
export const auditMeta = defineRepositoryEventMeta<{
  actorId: string;
  reason?: string;
}>('audit');

// An der Schreibstelle übergeben
await db.repository('orders').updateOne({
  filter: { id: 'order-1' },
  values: { status: 'cancelled' },
  meta: [auditMeta({ actorId: currentUser.id, reason: 'Kundenwunsch' })],
});

// In Listenern auslesen
db.connection('main').onRepositoryMutation(
  { id: 'order-audit', collections: ['orders'] },
  {
    inTransaction: async (event, tx) => {
      const audit = auditMeta.read(event);
      await tx.repository('auditLogs').createOne({
        values: {
          operationId: event.operationId,
          actorId: audit?.actorId ?? 'system',
          reason: audit?.reason ?? null,
        },
      });
    },
  },
);
```

- **Deckt verschachtelte Schreibvorgänge ab, wird aber nicht über Listener vererbt**: `meta`, das an einen einzelnen Aufruf übergeben wird, begleitet alle verschachtelten Änderungen dieses Aufrufs; neue Schreibvorgänge, die innerhalb eines Listeners angestoßen werden, erben `meta` jedoch nicht automatisch – übergeben Sie es bei Bedarf erneut explizit.
- **Unterschied zu `context`**: Die Option `context` von Repository dient ausschließlich zur Auswertung von Filter- und Schreibvariablen und gelangt niemals in Ereignisse; `meta` ist strikt für Ereignis-Listener gedacht und beeinflusst keine Autorisierungsentscheidungen.

### `values` bei Bedarf aktivieren

Standardmäßig enthält `RowChange` nur die geschriebenen Feldnamen (`fields`), ohne konkrete Werte. Benötigt ein Listener die geschriebenen Werte wirklich, aktivieren Sie `values: true` in den Abonnement-Optionen:

```ts
db.connection('main').onRepositoryMutation(
  { id: 'order-paid-notifier', collections: ['orders'], values: true },
  {
    afterCommit: async (events) => {
      for (const event of events) {
        if (event.granularity !== 'rows') continue;
        for (const change of event.changes) {
          if (change.collection === 'orders' && change.values?.status === 'paid') {
            await notifyOrderPaid(String(change.key.id));
          }
        }
      }
    },
  },
);
```

Beachten Sie vor der Aktivierung drei Grenzen:

- **Pro Abonnement isoliert**: Andere Abonnements auf derselben Tabelle ohne `values: true` erhalten keine `values`.
- **Enthält nur die normalisierten geschriebenen Werte dieses Aufrufs**: `values` ist kein Snapshot vor dem Schreiben (ein direkter Alt-/Neu-Vergleich ist also nicht möglich) und enthält weder Datenbank-Standardwerte noch durch Trigger geänderte Werte oder hochgezählte Optimistic-Lock-Versionsnummern.
- **Risiko sensibler Felder**: `values: true` übernimmt geschriebene Passwort-Hashes, Tokens und andere sensible Felder unverändert in Ereignisse. Setzen Sie `values: true` sparsam ein; wenn Sie eine vollständige, kontrollierte Sicht nach dem Schreiben benötigen, lesen Sie gezielte Felder besser anhand von `change.key` innerhalb von `inTransaction` erneut aus.

## Grenzen und Multi-Node-Deployment

### Schreibvorgänge ohne Ereignisauslösung

| Schreibpfad | Ursache und Empfehlung |
| --- | --- |
| `query` oder Low-Level-`connection.client()` | Umgeht die Repository-Schreibschicht; nutzen Sie Repository-Schreibmethoden, wenn Ereignisse ausgelöst werden müssen |
| Kindzeilen, die durch Datenbank-Fremdschlüssel `ON DELETE CASCADE` / `SET NULL` geändert werden | Wird intern von der Datenbank-Engine ausgeführt und ist für die Anwendungsschicht unsichtbar; löschen Sie Kinddatensätze explizit über Repository, wenn Beobachtung erforderlich ist |
| Alle Schreibvorgänge in [Datenbankmigrationen](migrations.md) und [Seeds und Beispieldaten](seeds.md) | Fach-Services sind während der Ausführung möglicherweise noch nicht bereit, sodass Ereignisse zwingend stummgeschaltet sind; schreiben Sie abgeleitete Daten in Migrationen oder Seeds explizit |
| Aufrufe ohne Treffer (0 Zeilen) oder mit Fehler (wie `RECORD_NOT_FOUND`, `VERSION_CONFLICT`) | Es fand keine tatsächliche Zeilenänderung statt |
| Schreibvorgänge anderer Node.js-Prozesse oder externer Werkzeuge gegen dieselbe Datenbank | Ereignisse werden nur innerhalb des Prozesses zugestellt, der den Schreibvorgang ausgeführt hat; siehe Hinweise zum Multi-Node-Betrieb unten |

### Multi-Node-Deployment und Zuverlässigkeitsoptionen

Repository-Änderungsereignisse werden ausschließlich **innerhalb des aktuellen Prozesses zugestellt, der den Schreibvorgang ausgeführt hat**: Sie werden weder prozessübergreifend verteilt noch persistiert. Wählen Sie für Multi-Node-Deployments den passenden Ansatz je nach Aufgabe Ihres Listeners:

| Aufgabe des Listeners | Status im Multi-Node-Betrieb | Hinweise |
| --- | --- | --- |
| `inTransaction` schreibt Audit-, Summen- oder Outbox-Tabellen | Gültig | Wird atomar zusammen mit den Geschäftsdaten in derselben gemeinsamen Datenbank geschrieben |
| `afterCommit` löst [Hintergrundjobs](../server/jobs.md) aus | Gültig (Best Effort) | Wird einmalig aus der gemeinsamen Queue verarbeitet; bei Anforderung an absturzsichere Zustellung eine Outbox-Zeile in `inTransaction` schreiben und über Hintergrundjobs abgleichen |
| `afterCommit` invalidiert gemeinsamen [Cache](../server/cache.md) (wie Redis) | Gültig | Der Cache wird über alle Knoten geteilt, und in Kombination mit `keys: false` entfallen Zeilensperren |
| `afterCommit` versendet [Realtime](../server/realtime.md)-Nachrichten | Abhängig vom Deployment | Erreicht alle verbundenen Clients, sofern der Realtime-Dienst mit knotenübergreifender Verteilung konfiguriert ist |
| `afterCommit` leert einen prozessinternen Speicher-Cache | Ungültig | Wirkt nur auf dem Knoten, der den Schreibvorgang bearbeitet hat, während andere Knoten veraltete Einträge behalten; wechseln Sie auf einen gemeinsamen Cache |

## Weiterführende Dokumentation

- Transaktionsgrenzen sowie `afterCommit`- und `afterRollback`-Callbacks: [Transaktionen](transactions.md)
- Repository-Schreibmethoden, die Änderungsereignisse auslösen: [Lesen und Schreiben mit Repository](repositories.md)
- Nachgelagerte Aufgaben zuverlässig an Hintergrundjobs oder Message Broker übergeben: [Hintergrundjobs](../server/jobs.md), [Message Broker](../server/message-broker.md)
- Gemeinsamen Cache invalidieren und Echtzeit-Updates nach Commit pushen: [Cache](../server/cache.md), [Realtime](../server/realtime.md)
