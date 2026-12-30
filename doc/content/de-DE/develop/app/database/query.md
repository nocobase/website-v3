---
title: Low-Level-Abfragen mit Query
metaDescription: "Portable datenbankübergreifende SQL-Abfragen und -Schreibvorgänge mit dem @nocobase/db QueryAdapter schreiben: selectFrom, where-Ausdrücke, Joins, Aggregate und Gruppierung, Schutzmechanismen gegen Voll-Tabellen-Schreibvorgänge, unveränderliche Wiederverwendung und Compile-Prüfung sowie Präzisionsregeln für BIGINT und DECIMAL."
---

**Query** (`QueryAdapter`) ist der datenbanknahe Query-Builder in `@nocobase/db` mit einer an Kysely angelehnten API für SQL-Abfragen und -Schreibvorgänge, die über mehrere Datenbanken hinweg portabel bleiben. Bevorzugen Sie für reguläre Collection-Datensätze und Relationen [Repository](repositories.md); greifen Sie zu Query, wenn Sie komplexe mehrtabellige Berichte ohne deklarierte Relationen, paginierte gruppierte Ergebnisse, Unterabfragen oder Massen-Backfills in Migrationen benötigen.

## Einstiegspunkte und Schichtgrenzen

```ts
import { databaseManagerToken } from '@nocobase/db';

const db = container.resolve(databaseManagerToken);
const query = db.query(); // Standardverbindung; nutzen Sie db.query('analytics') für eine benannte Verbindung

await db.transaction(async (tx) => {
  // Hinweis: db.query() ist außerhalb von Transaktionen eine Methode, während tx.query innerhalb von Transaktionen eine Eigenschaft ist
  await tx.query.selectFrom('orders').selectAll().limit(10).execute();
});
```

Halten Sie vor dem Einsatz von Query die Grenzen gegenüber Repository klar im Blick:

- **Liest keine Collection-Metadaten**: Ignoriert deklarierte Relationen, Namensüberschreibungen auf Collection-Ebene (`collection.naming(...)`) sowie Optimistic-Lock-Felder.
- **Wendet Berechtigungsrichtlinien nicht automatisch an**: Besitzt kein `withPolicy()`; der Aufrufer muss jegliche Mandantenisolation, Sichtbarkeitsfilter und Feldprojektionen explizit in `where` und `select` formulieren.
- **Löst keine Datenänderungsereignisse aus**: Schreibvorgänge über `query` feuern keine [Datenänderungsereignisse](events.md).
- **Kein Einstiegspunkt für rohes SQL**: Nur wenn dialektspezifische Syntax unvermeidbar ist (etwa die parallele Indexerstellung in PostgreSQL), rufen Sie den zugrunde liegenden Treiber-Client über `await connection.client()` ab – ohne Garantie auf datenbankübergreifende Portabilität.

## Daten abfragen

### Feldauswahl und Abschlussmethoden

`selectFrom(table)` unterstützt Arrays von Spaltennamen, Ausdrucks-Callbacks sowie `selectAll()`, ergänzt um `distinct()` zur Deduplizierung:

```ts
const rows = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount', 'createdAt'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc')
  .limit(20)
  .execute();
```

Häufige Abschlussmethoden:

| Abschlussmethode | Rückgabewert |
| --- | --- |
| `execute()` | Array aller passenden Zeilen |
| `executeTakeFirst()` | Erste passende Zeile oder `undefined` |
| `executeTakeFirstOrThrow()` | Erste passende Zeile; wirft einen Fehler, wenn nichts passt |
| `value(column)` | Einzelwert der angegebenen Spalte aus der ersten Zeile |
| `pluck(column)` | Array der Werte der angegebenen Spalte über alle passenden Zeilen |
| `exists()` | `boolean` |

### Bedingungen und Ausdrücke erstellen

Einfache Bedingungen verwenden das **dreiargumentige** `where(lhs, op, rhs)` mit den portablen Operatoren `=`, `!=`, `<>`, `>`, `>=`, `<`, `<=`, `in`, `not in`, `is`, `is not`, `like` und `not like`. Query ist kein Knex; verwenden Sie **nicht** das zweiargumentige `where(col, val)` oder Helfer wie `orWhere`, `whereIn` oder `whereNull`.

Erstellen Sie komplexe boolesche Logik, maskierte `LIKE`-Muster und Unterabfragen über die Callback-Form `where((eb) => ...)`:

```ts
const matched = await db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where((eb) =>
    eb.and([
      eb('status', 'in', ['paid', 'shipped']),
      eb.or([
        eb('amount', '>=', '500.00'),
        // escapedLike nutzt ! als Escape-Zeichen und sucht nach einem wörtlichen Präfix vip_ statt nach einem Einzelzeichen-Platzhalter
        eb.fn.escapedLike(eb.fn.lower('orderNo'), eb.val('vip!_%')),
      ]),
      eb.exists(
        eb
          .selectFrom('orderItems')
          .select('id')
          .whereRef('orderItems.orderId', '=', 'orders.id'),
      ),
    ]),
  )
  .execute();
```

`eb.between(col, start, end)`, `eb.not(...)`, `eb.parens(...)` und `whereRef(lhs, op, rhs)` sind ebenfalls über alle Datenbanken hinweg portabel.

### Tabellenübergreifende Joins

Query unterstützt `innerJoin`, `leftJoin`, `rightJoin` und `crossJoin` und akzeptiert entweder ein Paar von Join-Spalten oder einen Callback für zusammengesetzte Join-Bedingungen:

```ts
const report = await db
  .query()
  .selectFrom('orders')
  .innerJoin('customers', 'customers.id', 'orders.customerId')
  .select([
    'orders.id',
    'orders.orderNo',
    'orders.amount',
    'customers.name',
  ])
  .where('orders.paid', '=', true)
  .execute();
```

### Aggregation, Gruppierung, Sortierung und Paginierung

Kombinieren Sie `select((eb) => [...])` und `eb.fn` (`count`, `countAll`, `sum`, `avg`, `min`, `max`, jeweils mit Unterstützung für `.as(alias)` und `.distinct()`) mit `groupBy`, `having`, `orderBy`, `limit` und `offset` für komplexe analytische Auswertungen:

```ts
const stats = await db
  .query()
  .selectFrom('orders')
  .select((eb) => [
    'status',
    eb.fn.countAll().as('orderCount'),
    eb.fn.sum('amount').as('totalAmount'),
  ])
  .groupBy('status')
  .having((eb) => eb(eb.fn.countAll(), '>=', 5))
  .orderBy('orderCount', 'desc')
  .limit(10)
  .offset(0)
  .execute();
```

## Daten schreiben und Schutzmechanismen

```ts
// insertInto().values() akzeptiert sowohl ein einzelnes Objekt als auch ein Array von Objekten
await db
  .query()
  .insertInto('orders')
  .values({ orderNo: 'SO-1001', amount: '99.50', status: 'draft', paid: false })
  .execute();

await db
  .query()
  .updateTable('orders')
  .set({ status: 'paid', paid: true })
  .where('orderNo', '=', 'SO-1001')
  .execute();

await db
  .query()
  .deleteFrom('orders')
  .where('status', '=', 'cancelled')
  .execute();
```

- **Rückgabewerte und Upsert**: `insertInto`, `updateTable` und `deleteFrom` geben Ergebnisobjekte mit der Anzahl betroffener Zeilen zurück (`insertedCount`, `updatedCount`, `deletedCount`). Query bietet kein datenbankübergreifendes Upsert; nutzen Sie `upsertOne()` auf [Repository](repositories.md), wenn Sie Upsert-Verhalten benötigen.
- **Schutzmechanismus gegen Voll-Tabellen-Schreibvorgänge**: `updateTable()` und `deleteFrom()` lehnen die Ausführung ab, wenn sie ohne `where`-Klausel aufgerufen werden, um versehentliche Updates oder Löschungen ganzer Tabellen zu verhindern; verketten Sie `.allowAllRows()` nur dann explizit, wenn Sie tatsächlich jede Zeile erfassen möchten.
- **Massen-Backfills in Migrationen**: Führen Sie bei [Datenbankmigrationen](migrations.md) mengenbasierte historische Backfills direkt über `up({ query })` aus, um Migrationen nicht an Collection-Definitionen zu koppeln, die sich später ändern können; ungefilterte Updates über die gesamte Tabelle erfordern weiterhin `.allowAllRows()`.

## Wiederverwendung von Abfragen, Compile-Debugging und numerische Genauigkeit

### Unveränderliche Wiederverwendung und Compile-Prüfung

Query-Builder sind unveränderlich (immutable), sodass Sie Detail- und Zählabfragen sicher von einer gemeinsamen Basis ableiten können (mit Unterstützung für `clearSelect()`, `clearWhere()`, `clearJoins()`, `clearOrderBy()`, `clearLimit()` und `clearOffset()`). Rufen Sie `.compile()` auf, um das erzeugte `{ sql, parameters }` zum Debuggen oder für Test-Assertions einzusehen:

```ts
const base = db
  .query()
  .selectFrom('orders')
  .select(['id', 'orderNo', 'amount'])
  .where('status', '=', 'paid')
  .orderBy('createdAt', 'desc');

const rows = await base.limit(20).offset(0).execute();

const countQuery = base
  .clearSelect()
  .clearOrderBy()
  .select((eb) => [eb.fn.countAll().as('total')]);

const { sql, parameters } = countQuery.compile();
const totalRow = await countQuery.executeTakeFirst();
```

### Namensnormalisierung sowie BIGINT- und DECIMAL-Genauigkeit

- **Namensnormalisierung auf Verbindungsebene**: Query akzeptiert logische Bezeichner relativ zur Verbindung (wie `orders` und `orderNo`) und wendet automatisch die Einstellungen `underscored` und `tablePrefix` der Verbindung an. Stellen Sie das Verbindungspräfix nicht manuell voran, und beachten Sie, dass Query keine lokalen `tablePrefix`-Überschreibungen auf Collection-Ebene ausliest.
- **`BIGINT` gibt Zeichenketten zurück**: Unter den Standardtreibern werden physische `BIGINT`-Spalten (einschließlich Aliase und gejointer Spalten) einheitlich als exakte Zeichenketten zurückgegeben, damit Werte jenseits von `Number.MAX_SAFE_INTEGER` keine Genauigkeit verlieren. Unter SQLite lassen sich automatisch hochzählende `INTEGER`-Spalten auf der Query-Ebene nicht als logisches `bigInt` unterscheiden; nutzen Sie Repository, wenn eine Dekodierung anhand logischer Collection-Typen erforderlich ist.
- **`DECIMAL` gibt Zeichenketten zurück**: `DECIMAL`-Spalten und Aggregatergebnisse werden einheitlich als Zeichenketten oder `null` zurückgegeben (ohne erzwungene Vereinheitlichung nachgestellter Nullen, sodass `'42.00'` und `'42'` numerisch identisch sind). Vermeiden Sie eine blinde Umwandlung von Geldbeträgen mit `Number()`.

## Weiterführende Dokumentation

- Standard-CRUD mit Relationen und Durchsetzung von Berechtigungsrichtlinien: [Lesen und Schreiben mit Repository](repositories.md)
- Mehrere Abfragen innerhalb von Datenbanktransaktionen bündeln: [Transaktionen](transactions.md)
- Dialektunterschiede, Verbindungstreiber und Abfragen auf externen Datenbanken: [Datenbankverbindungen und Dialekte](connections-and-dialects.md), [Externe Datenbanken anbinden](external-databases.md)
