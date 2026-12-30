---
title: Lesen und Schreiben mit Repository
metaDescription: "Geschäftsdatensätze mit dem @nocobase/db-Repository lesen und schreiben: Abfragefilterung und Cursor-Paginierung, asynchrone Streaming-Iteration, Aggregation und Gruppierung, CRUD und verschachtelte Relations-Schreibvorgänge, Optimistic Locking sowie Binden von Richtlinien."
---

**Repository** ist die primäre Datenzugriffsschicht für serverseitigen Anwendungscode. Auf Basis der Collection-Metadaten übernimmt es automatisch logische Feldnamen, Namenszuordnungen, alle vier Relationstypen, Optimistic Locking und Berechtigungsrichtlinien. Die folgenden Beispiele nutzen die Modelle `customers`, `orders`, `orderItems`, `tags` und `orderTags` aus [Collections und Felder](collections.md).

## Repository abrufen und die passende Schicht wählen

Lösen Sie in einer Server-Route oder einem Fach-Service `databaseManagerToken` aus dem Container auf und fordern Sie anschließend ein Repository über den logischen Collection-Namen an:

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const orders = db.repository('orders');
const analyticsOrders = db.connection('analytics').repository('orders');
```

Beziehen Sie Instanzen innerhalb eines Transaktions-Callbacks immer über den Callback-Parameter `tx.repository(...)` statt über das äußere `db.repository(...)` (siehe [Transaktionen](transactions.md)).

| Anwendungsfall | Empfohlener Einstiegspunkt |
| --- | --- |
| CRUD auf Geschäftsdatensätzen, Lesen von Relationen, verschachtelte Schreibvorgänge auf Relationen | **Repository** |
| Berechtigungsrichtlinien auf Zeilen- und Feldebene (`withPolicy`), Optimistic Locking, Änderungsereignisse | **Repository** |
| Komplexe Reporting-Joins ohne deklarierte Relationen, Unterabfragen oder Massen-Backfills in Migrationen | [Low-Level-Abfragen mit Query](query.md) |
| Tabellen erstellen oder ändern, Indizes und Fremdschlüssel anlegen | [CollectionBuilder](collections.md) in Migrationen |

## Datensätze abfragen

### Häufige Abfragemethoden

| Methode | Beschreibung und Hinweise |
| --- | --- |
| `findOne(options)` | Gibt den ersten passenden Datensatz oder `null` zurück; erfordert `filter` oder ein nicht-leeres `sort` |
| `findMany(options)` | Gibt ein `RepositoryQuery<T>` zurück, das direkt per `await` als Array aufgelöst oder mit `for await` gestreamt werden kann |
| `count(options?)` | Zählt passende Datensätze; Listenabfragen und Gesamtzählungen sollten exakt dasselbe `withPolicy` und denselben `filter` teilen |
| `exists(options?)` | Gibt ein `boolean` zurück, das angibt, ob mindestens ein passender Datensatz existiert |

### Filtern, Feldauswahl und Lesen von Relationen

Für einfache Gleichheitsbedingungen übergeben Sie direkt ein einfaches Objekt (zum Beispiel `orders.findOne({ filter: { orderNo: 'SO-2026-001' } })`). Für komplexe Bedingungen, Feldprojektionen und das Lesen von Relationen verwenden Sie die typsichere Callback-Form:

```ts
const keyword = 'SO-2026';

const list = await orders.findMany({
  filter: (f) => {
    const conditions = [f.string('status').eq('paid')];
    if (keyword) {
      conditions.push(f.string('orderNo').includes(keyword));
    }
    return f.and(conditions);
  },
  select: (s) =>
    s
      .fields('id', 'orderNo', 'amount', 'createdAt')
      .include('customer', (c) => c.fields('id', 'name'))
      .include('items', (items) =>
        items
          .fields('id', 'productId', 'quantity')
          .sort((sort) => sort.field('id').asc())
          .limit(20),
      ),
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  limit: 20,
  offset: 0,
});
```

- `select` listet die zurückzugebenden Felder explizit auf; `include()`-Klauseln für Relationen unterliegen gleichermaßen den Berechtigungsrichtlinien und legen niemals unbefugte Felder auf Ziel-Collections offen.
- Wenn Sie eine repräsentative Zeile dedupliziert nach bestimmten Feldern benötigen, übergeben Sie `distinct` und kombinieren es mit Paginierung.

### Sortierung, Paginierung und Streaming-Iteration

- **Offset-Paginierung (`limit` + `offset`)**: geeignet für klassische Seitennummern-Navigation in Administrationsoberflächen; setzen Sie den Primärschlüssel in `sort` immer ans Ende, um eine stabile Seitenreihenfolge sicherzustellen.
- **Cursor-Paginierung (`cursor` + `direction`)**: geeignet für tiefe Paginierung sowie parallele Einfüge- und Löschvorgänge, da ab einer exklusiven Grenze auf den Sortierwerten fortgesetzt wird (schließt sich mit `offset` aus):

```ts
const nextPage = await orders.findMany({
  sort: (s) => [s.field('createdAt').desc(), s.field('id').desc()],
  cursor: { createdAt: lastRow.createdAt, id: lastRow.id },
  direction: 'forward', // 'backward' übergeben, um unter Beibehaltung der ursprünglichen Sortierung rückwärts zu blättern
  limit: 20,
});
```

Die Cursor-Paginierung erfordert ein explizites, nicht-leeres `sort`, das ausschließlich aus nicht-null skalaren Feldern der aktuellen Tabelle besteht und einen vollständigen Primär- oder eindeutigen Schlüssel enthält. Die Schlüssel in `cursor` müssen exakt mit den Sortierfeldern übereinstimmen.

- **Streaming-Iteration**: `findMany()` hat keine separate Methode `stream()`; iterieren Sie direkt mit `for await (const row of orders.findMany(...))`, um Datensätze bedarfsweise zu verarbeiten, ohne große Ergebnismengen komplett in den Arbeitsspeicher zu laden. Beachten Sie, dass eine `RepositoryQuery`-Instanz nur einmal konsumiert werden kann (eine Wiederverwendung wirft `QUERY_ALREADY_CONSUMED`), und dass innerhalb einer Transaktion erzeugte Abfragen vor dem Ende der Transaktion vollständig konsumiert sein müssen.

### Aggregation und Gruppierung

Für gängige Auswertungen nutzen Sie `aggregate()` und `groupBy()` direkt, ohne auf rohes SQL zurückgreifen zu müssen:

```ts
const summary = await orders.aggregate({
  filter: { status: 'paid' },
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
    avgAmount: a.avg('amount'),
    maxAmount: a.max('amount'),
  }),
});

const byStatus = await orders.groupBy({
  by: ['status'],
  aggregate: (a) => ({
    orderCount: a.count(),
    totalAmount: a.sum('amount'),
  }),
  having: (f) => f.number('orderCount').gte(2),
  sort: (s) => s.field('orderCount').desc(),
});
```

- `count()` liefert eine sichere Ganzzahl (`number`); `sum()` und `avg()` liefern für Ganzzahl- und `decimal`-Spalten Zeichenketten zur Wahrung der Genauigkeit und für `float`- sowie `double`-Spalten `number`. Bei einem leeren Bereich ist `count` gleich `0` und alle übrigen Aggregate sind `null`.
- In `groupBy()` beziehen sich `having` und `sort` ausschließlich auf `by`-Felder und Aggregat-Aliase; `limit`, `offset` und `cursor` werden nicht unterstützt (verwenden Sie [Low-Level-Abfragen mit Query](query.md), wenn Sie gruppierte Ergebnisse paginieren müssen).

## Datensätze und verschachtelte Relationen schreiben

### Häufige Schreibmethoden

| Methode | Kernoptionen | Rückgabewert und Schutzmechanismen |
| --- | --- | --- |
| `createOne` | `values`, `select?`, `meta?` | Gibt `{ record, createdTargets, version? }` zurück |
| `createMany` | `values: [...]`, `select?`, `meta?` | Gibt `{ createdCount, records? }` zurück; unterstützt keine verschachtelten Relations-Schreibvorgänge |
| `updateOne` | `filter`, `values`, `ifVersion?`, `select?`, `meta?` | Muss exakt 1 Zeile im Scope treffen; gibt `{ record, createdTargets, version? }` zurück |
| `updateMany` | `filter`, `values`, `all?`, `select?`, `meta?` | Gibt `{ updatedCount, records? }` zurück; lehnt ungefilterte Updates über die gesamte Tabelle standardmäßig ab, sofern nicht explizit `all: true` übergeben wird |
| `upsertOne` | `filter`, `create`, `update`, `ifVersion?` | `filter` muss eine Gleichheitsbedingung auf einem vollständigen Primär- oder eindeutigen Schlüssel sein, `create` muss diese Schlüsselwerte enthalten, und `ifVersion` schränkt nur den Update-Zweig ein; ein `upsertMany` existiert nicht |
| `deleteOne` | `filter`, `select?`, `meta?` | Muss exakt 1 Zeile treffen; gibt `{ deleted: true, record? }` zurück |
| `deleteMany` | `filter`, `all?`, `select?`, `meta?` | Gibt `{ deletedCount, records? }` zurück; lehnt ungefilterte Löschungen über die gesamte Tabelle standardmäßig ab |

Typische Beispiele für das Erstellen eines einzelnen Datensatzes, das Aktualisieren mit Optimistic Locking und das Löschen:

```ts
// 1. Datensatz erstellen und nur die benötigten Felder zurückgeben
const created = await orders.createOne({
  values: { orderNo: 'SO-2026-001', status: 'draft', amount: '199.00' },
  select: (s) => s.fields('id', 'orderNo', 'status', 'version'),
});

// 2. Aktualisieren mit Optimistic-Lock-Version (wirft bei parallelen Änderungen VERSION_CONFLICT / HTTP 409)
await orders.updateOne({
  filter: { id: created.record.id },
  ifVersion: created.version,
  values: { status: 'paid' },
});

// 3. Einzelnen Datensatz löschen
await orders.deleteOne({
  filter: { id: created.record.id },
});
```

### Verschachtelte Schreibvorgänge auf Relationen

Innerhalb von `values` in `createOne`, `updateOne` und `upsertOne` können Sie deklarierte Relationen direkt verändern; der gesamte Aufruf wird atomar in einer Transaktion abgeschlossen:

```ts
await orders.updateOne({
  filter: { id: orderId },
  values: {
    customer: { connect: { id: customerId } },
    items: {
      create: [{ productId: 101, quantity: 2 }],
      delete: [{ id: removedItemId }],
    },
    tags: {
      connect: [{ id: tagId, through: { note: 'VIP' } }],
    },
  },
  select: (s) => s.fields('id', 'status'),
});
```

Zu den unterstützten Relationsaktionen zählen `connect`, `disconnect`, `create`, `update`, `upsert`, `delete` und `set` (ersetzt die gesamte Zielmenge). Beschränken Sie bei externen Anfragen die zulässigen Aktionen und verschachtelten Felder stets eng über die `relations`-Allowlist in Ihrer Berechtigungsrichtlinie.

### Optimistic Locking, Ereignis-Metadaten und Vorabvalidierung

- **Optimistic Locking (`ifVersion`)**: Übergeben Sie bei Collections mit deklariertem `optimisticLock('version')` die aktuelle Version als `ifVersion` beim Aktualisieren; hat ein anderer Schreibvorgang den Datensatz zwischenzeitlich verändert, wirft Repository `VERSION_CONFLICT` (HTTP `409`).
- **Ereignis-Metadaten (`meta`)**: Alle Schreibmethoden akzeptieren `meta`, das zusammen mit `defineRepositoryEventMeta()` Akteur- oder Anfrageherkunft an Listener für [Datenänderungsereignisse](events.md) weitergibt.
- **Erweiterte Fähigkeiten (generische API-Wrapper)**: Beim Bau generischer Formular- oder Endpunktschichten nutzen Sie `describeMutation()`, um Relationskardinalitäten und erlaubte Aktionen abzufragen, und `validateMutation()`, um die Eingabestruktur vor dem Schreiben in die Datenbank zu prüfen (ersetzt weder Datenbank-Constraints noch Autorisierungsprüfungen).

## Richtlinien und Schreib-Allowlists binden

Standardmäßig **leitet Repository weder den aktuellen Benutzer noch Berechtigungen automatisch ab**. Beschaffen Sie bei der Verarbeitung externer Anfragen zuerst eine `RepositoryPolicy` und binden Sie Zeilen-Scopes sowie Feld-Allowlists per `withPolicy()`.

### Zusammenspiel mit der Autorisierungsschicht (empfohlen)

Übergeben Sie in Server-Routen die vom Autorisierungs-Guard erzeugte Richtlinie direkt an `withPolicy()`, statt Regelobjekte manuell zusammenzusetzen (siehe [Autorisierung](../server/authorization.md)):

```ts
const policy = await c.var.authz.policy(ORDERS_VIEW);
const scopedOrders = db.repository('orders').withPolicy(policy);

const rows = await scopedOrders.findMany({ limit: 20 });
```

### Manuelle Erstellung und Richtlinien auf Verbindungsebene

In eigenständigen Jobs, Tests oder Szenarien, die den Zugriff anhand fachlicher Bedingungen weiter einschränken, können Sie ein Richtlinienobjekt auch manuell übergeben:

```ts
const scopedOrders = db.repository('orders').withPolicy({
  read: { scope: { customerId }, fields: ['id', 'orderNo', 'status', 'amount', 'version'] },
  create: {
    scope: { customerId },
    defaults: { customerId },
    fields: ['orderNo', 'amount'],
  },
  update: { scope: { customerId }, fields: ['status', 'amount'] },
  delete: false,
});
```

Beachten Sie beim Binden von Richtlinien vier zentrale Sicherheitsregeln:

- **Alle vier Operationen explizit deklarieren**: `read`, `create`, `update` und `delete` müssen jeweils explizit deklariert werden (`true`, `false` oder ein Objekt mit `scope`); `fields` und `relations` sind Allowlists, sodass ein Weglassen den Zugriff verweigert.
- **Kein Rückschluss auf die Existenz**: Zeilen außerhalb von `scope` verhalten sich identisch zu nicht existierenden Zeilen (`findOne` liefert `null`, und `updateOne` / `deleteOne` werfen `RECORD_NOT_FOUND`, HTTP `404`).
- **Scope-Prüfung nach dem Schreiben und Feld-Durchsetzung**: Neu erstellte oder aktualisierte Datensätze müssen weiterhin `scope` erfüllen, sonst wird der Schreibvorgang zurückgerollt und wirft `SCOPE_VIOLATION`; der Zugriff auf nicht erlaubte Felder oder Relationen löst sofort einen `403`-Fehler (Forbidden) aus.
- **Nur engere Ableitungen zulässig**: Einmal gebunden, bietet ein `ScopedRepository` kein `withPolicy()` mehr, sondern erlaubt ausschließlich weitere Einschränkungen über `narrow(patch)`; für einmalige interne Schreibvorgänge mit zusätzlichen Feld- oder Relationsbeschränkungen übergeben Sie `writePolicy` in den Optionen der Schreibmethode.

Wenn eine einzelne Anfrage mehrere Tabellen berührt und innerhalb einer Transaktion auf mehreren Repositories arbeitet, binden Sie eine Richtlinien-Map direkt auf Verbindungsebene:

- **`connection.withPolicies(policies, principal)`**: Propagiert die gebundenen tabellenbezogenen Richtlinien automatisch in Transaktionen hinein und behält gleichzeitig Low-Level-Fähigkeiten der Verbindung bei.
- **`connection.restrict(policies, principal)`**: Gibt ein eingeschränktes Datenbank-Handle zurück, das ausschließlich den Zugriff auf die in der Richtlinien-Map aufgeführten Collections zulässt – geeignet für isolierte oder nicht vertrauenswürdige Module.

## Weiterführende Dokumentation

- Logische Collections, Feldtypen und Relationen definieren: [Collections und Felder](collections.md)
- Benutzerdefinierte Joins, CTEs und Aggregationsabfragen schreiben: [Low-Level-Abfragen mit Query](query.md)
- Atomare Transaktionen, optimistisches Locking und Datenänderungsereignisse: [Transaktionen](transactions.md), [Datenänderungsereignisse](events.md)
- Zeilen-Scopes und Feld-Allowlists aus Autorisierungs-Guards ableiten: [Autorisierung](../server/authorization.md)
