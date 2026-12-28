---
title: Collections und Felder
metaDescription: "Referenz zu CollectionBuilder in NocoBase 3: Zweischichtmodell und automatische Namensregeln, Tabellen erstellen und ändern, 19 Feldtypen mit datenbankübergreifender physischer Typzuordnung, Modifikatoren, Constraints und Indizes, vier Relationstypen, Views und Materialized Views, datenbankübergreifende Fähigkeitsmatrix sowie lokale Cache-Befehle."
---

In NocoBase 3 ist eine **Collection** das logische Modell einer Geschäftsdatentabelle, und `CollectionBuilder` ist der einheitliche Builder zum Deklarieren und Weiterentwickeln von Tabellen, Feldern, Constraints, Indizes, Relationen und Views. Persistente Schemaänderungen sollten in [Datenbankmigrationen](migrations.md) abgelegt und über den `builder` ausgeführt werden, den der Migrationskontext bereitstellt.

Wenn Sie den Schema Builder von Knex.js kennen, beachten Sie vor der Arbeit mit `CollectionBuilder` drei wesentliche Unterschiede:

1. **Durchgängig logische Namen**: Übergeben Sie für alle Tabellennamen, Feldnamen, Constraint-Ziele, Relationsschlüssel und strukturierten Views logische Namen (wie `orderItems` und `customerId`); die Namensregeln leiten daraus deterministisch die physischen Tabellen- und Spaltennamen ab.
2. **Zweischichtmodell (physisches Schema + ergänzende Metadaten)**: Bei physischen Tabellen, Spalten, Primärschlüsseln, Unique-Constraints, Fremdschlüsseln und Indizes bildet die Datenbank die maßgebliche Quelle (Source of Truth); Informationen, die eine Datenbank nicht vollständig abbilden kann – etwa logische Feldtypen (`enum`, `datetimeTz`, `json`), Relationsdefinitionen, Optimistic Locking, `title` und `description` –, werden in ergänzenden Metadaten gespeichert und vom Builder automatisch synchronisiert.
3. **Datenbankübergreifende Fähigkeitsprüfung und Vorschauen**: Jede ändernde Methode gibt ein `BuilderResult` zurück und unterstützt von Haus aus `dryRun`, `previewSql`, `warnings` (Hinweise auf Funktionsherabstufungen oder übersprungene Schritte), `impact` (Schweregrade der Auswirkung) und den `strict`-Modus.

## Kernmodell und Namenskonventionen

### Zweischichtmodell und Namensregeln

Wenn NocoBase zur Laufzeit eine Collection auflöst, werden die zugrunde liegende physische Tabellenstruktur, ergänzende Metadaten sowie Namensregeln auf Verbindungs- oder Collection-Ebene zu einer vollständigen logischen Definition zusammengeführt:

- **Die physische Tabelle ist die alleinige Quelle der Wahrheit für ihre Existenz**: Existiert die physische Tabelle nicht, gibt `collections.get(name)` weiterhin `undefined` zurück – selbst wenn noch verwaiste Einträge in den Metadaten vorhanden sind.
- **Automatische Namenszuordnung** (Standardwerte: `underscored: true`, `tablePrefix: ''`):
  - Logische Tabellen- und Feldnamen werden automatisch in `snake_case` umgewandelt, und Tabellennamen erhalten automatisch das `tablePrefix` der Verbindung oder der Collection als Präfix.
  - Automatisch generierte Indexnamen (`idx_...`) und Fremdschlüsselnamen (`fk_...`) mit mehr als 63 Zeichen werden automatisch gekürzt und mit einem stabilen Hash-Suffix versehen. Für wichtige Indizes und Constraints in Produktivmigrationen empfiehlt es sich dennoch, `name` explizit anzugeben.
- **Keine Überschreibung physischer Namen**: Das Übergeben von `tableName`, `columnName` oder einer eigenen `namingStrategy` in einer Definition wird nicht unterstützt und löst sofort einen Fehler aus. Fremdschlüssel, Relationen und strukturierte Views lösen physische Namen anhand der **effektiven Namensgebung der Zieltabelle** auf (beachten Sie, dass [Low-Level-Abfragen mit Query](query.md) ausschließlich die Namensgebung auf Verbindungsebene anwenden und keine `naming`-Überschreibungen auf Collection-Ebene lesen).

### `builder` abrufen und drei Deklarationsstile

In Migrationen destrukturieren Sie `up({ builder })` direkt; in Hilfsskripten oder Integrationstests nutzen Sie `db.connection('main').builder` (oder `db.builder('main')`). `CollectionBuilder` unterstützt drei Deklarationsstile:

| Stil | Einstiegspunkt | Am besten geeignet für |
| --- | --- | --- |
| **Fluent-DSL** | `builder.createCollection('orders', (c) => { ... })` | Handgeschriebene TypeScript-Migrationen und Tests (Standardstil in dieser Anleitung) |
| **Object-DSL** | `builder.createCollection('orders', { fields: [...], indexes: [...] })` | Konfigurationsobjekte, API-Payloads oder dynamisch erzeugte Tabellendefinitionen |
| **Operation-DSL** | `builder.apply(operations, options)` | Änderungspläne, die Serialisierung, gesammelte `dryRun`-Vorschauen und Auditing erfordern |

## Tabellen erstellen, ändern und löschen

Alle ändernden Methoden auf `CollectionBuilder` sind asynchron, geben `Promise<BuilderResult>` zurück und akzeptieren optionale Ausführungsoptionen als letzten Parameter:

| Methode | Beschreibung |
| --- | --- |
| `createCollection(name, input, options?)` | Erstellt eine einzelne Tabelle und synchronisiert die Metadaten; übergeben Sie `{ ifNotExists: true }`, um den Vorgang zu überspringen, falls die Tabelle bereits existiert (gleicht eine vorhandene Tabelle nicht an die neue Definition an) |
| `createCollections(items, options?)` | Erstellt mehrere Tabellen in einem Aufruf in Array-Reihenfolge; **führt keine automatische topologische Sortierung durch**, daher müssen übergeordnete Tabellen, auf die Fremdschlüssel verweisen, zuerst aufgeführt werden |
| `alterCollection(name, input, options?)` | Wendet mehrere Änderungen in einem Aufruf auf eine bestehende Tabelle an: Spalten hinzufügen, ändern oder löschen, Indizes und Constraints hinzufügen oder entfernen sowie Optimistic Locking anpassen |
| `dropCollection(name, options?)` | Löscht die physische Tabelle und entfernt ihre Metadaten (`impact` wird als `destructive` markiert); akzeptiert `{ ifExists: true }` |
| `renameCollection(oldName, newName, options?)` | Benennt eine reguläre Tabelle um; unterstützt keine Views und verweigert die Ausführung, wenn externe Referenzen bestehen oder ergänzende Metadaten nicht atomar migriert werden können |
| `hasCollection(name)` / `getCollection(name)` | Prüft, ob eine Collection existiert, oder liest einen Snapshot ihrer aktuellen vollständigen Definition (sparsam einsetzen, etwa beim Überbrücken historischer automatisch generierter Indexnamen) |
| Kurzmethoden für Einzeländerungen | Rufen Sie `addField`, `alterField`, `dropField`, `addIndex`, `dropIndex`, `addConstraint` oder `dropConstraint` direkt auf, ohne sie in `alterCollection()` zu verpacken |
| `apply(operations, options?)` | Führt einen Stapel strukturierter `CollectionOperation[]` aus oder erstellt eine Vorschau; alle Top-Level-Methoden delegieren intern an `apply()` |

### Beispiel für Tabellenerstellung und Collection-Attribute

Der Callback-Builder unterstützt `naming({ underscored?, tablePrefix? })`, `dbSchema(schema)`, `title(text)`, `description(text)` und `optimisticLock(field)` (nur für reguläre Tabellen unterstützt; das angegebene Feld muss ein **nicht-null `integer` oder `bigInt`** sein):

```ts
await builder.createCollection('orders', (collection) => {
  collection.title('Bestellungen');
  collection.increments('id');
  collection.string('orderNo', { length: 64 }).notNull().unique({
    name: 'uk_orders_order_no',
  });
  collection.decimal('amount', { precision: 12, scale: 2 }).notNull().defaultTo(0);
  collection
    .enum('status', { values: ['draft', 'paid', 'cancelled'] })
    .notNull()
    .defaultTo('draft');
  collection.boolean('isUrgent').notNull().defaultTo(false);
  collection.json('metadata').nullable();
  collection.integer('version').notNull().defaultTo(1);
  collection.optimisticLock('version');
  collection.datetimeTz('createdAt').notNull();

  collection.index(['status', 'createdAt'], {
    name: 'idx_orders_status_created_at',
  });
});
```

### Spezifische Methoden für Änderungen

Innerhalb eines `alterCollection()`-Callbacks **fügen** Feldmethoden, Relationsmethoden sowie `index()`, `unique()`, `foreignKey()` und `primary()` stets neue Elemente hinzu. Verwenden Sie die folgenden Methoden, um bestehende Elemente zu ändern oder zu entfernen:

```ts
await builder.alterCollection('orders', (collection) => {
  collection.datetimeTz('paidAt').nullable();
  collection.alterField('amount', { precision: 14, scale: 2 });
  collection.dropFields('legacyCode'); // Für ein einzelnes Feld funktioniert auch dropField('legacyCode')
  collection.index(['paidAt'], { name: 'idx_orders_paid_at' });
  collection.dropIndex('idx_orders_old');
  collection.dropConstraint('uk_orders_legacy');
  collection.clearOptimisticLock(); // Optimistic Locking bei Bedarf deaktivieren
});
```

- Beim Entfernen einer Relation ohne eigene physische Spalte (`hasOne`, `hasMany`, `belongsToMany` oder ein `belongsTo`, das eine bereits vorhandene skalare Spalte wiederverwendet) entfernt `dropField` ausschließlich die Metadaten und erzeugt kein `DROP COLUMN`.
- `CollectionBuilder` **besitzt keine eigenständige Methode `renameField`**. Das dreistufige Migrationsmuster zum Umbenennen eines Felds oder zum Hinzufügen einer nicht-null Spalte zu einer bereits befüllten Tabelle finden Sie unter [Datenbankmigrationen](migrations.md).

### Ausführungsoptionen, Vorschauen und Grenzen

```ts
// SQL, datenbankübergreifende Warnungen und destruktive Auswirkungen per dryRun prüfen, ohne die Datenbank zu verändern
const preview = await builder.apply(operations, {
  dryRun: true,
  previewSql: true,
  strict: true,
});
console.log(preview.sql, preview.warnings, preview.impact);

// Nach Prüfung tatsächlich ausführen; strict: true wirft bei jeder datenbankübergreifenden Funktionsherabstufung sofort einen Fehler
await builder.apply(operations, { strict: true });
```

- **Häufige Optionen**: `dryRun` (kompiliert und plant ohne Änderungen an der Datenbank; wirft auch bei `strict: true` keinen Fehler), `previewSql` (gibt ein Array der generierten DDL-Anweisungen zurück), `strict` (wirft bei jeder Funktionsherabstufung oder jedem übersprungenen Element während der realen Ausführung einen `UnsupportedCapabilityError`; dies ist kein Löschbestätigungsschalter – prüfen Sie für destruktive Änderungen stets `result.impact`) sowie `ifNotExists` / `ifExists`.
- **Transaktionsgrenzen**: `builder` startet selbst keine Transaktion. Wenn Sie DDL außerhalb einer Migration in eine Transaktion einbetten möchten, verwenden Sie `db.transaction(async (tx) => { await tx.builder.createCollection(...); })`.
- **Einschränkung bei externen Verbindungen**: Das Ausführen realer DDL-Befehle auf einer Verbindung mit `schemaManagement: 'external'` wirft `SchemaManagementNotAllowedError`. Wie Sie bestehende externe Datenbanken anbinden, erfahren Sie unter [Externe Datenbanken anbinden](external-databases.md).

## Feldtypen und Modifikatoren

Wählen Sie portable Feldtypen anhand der fachlichen Semantik, statt nicht existierende Kurzmethoden aus anderen ORMs zu vermuten.

### Nicht unterstützte Kurzformen (nicht raten)

| Nicht unterstützte Syntax | Korrekte Syntax in NocoBase 3 |
| --- | --- |
| `collection.timestamp()` | Verwenden Sie `datetimeTz()` für exakte Zeitpunkte oder `datetime()` für lokale Kalenderdatum-und-Uhrzeit-Angaben |
| `collection.timestamps()` | Deklarieren Sie `createdAt` und `updatedAt` explizit |
| `collection.bigIncrements()` | Verwenden Sie `collection.bigInt('id').primary().autoIncrement()` |
| `collection.binary()` | Verwenden Sie `collection.blob()` |
| `collection.jsonb()` | Verwenden Sie `collection.json()` oder `collection.native('col', 'jsonb')`, wenn die Anwendung ausschließlich an PostgreSQL gebunden ist |

### Kurzübersicht aller 19 skalaren Feldtypen

Zusätzlich zu den folgenden Kurzmethoden können Sie `collection.field({ name, type, ... })` verwenden und weitere Modifikatoren verketten:

| Gruppe | Methode und Signatur | Zweck und Hinweise |
| --- | --- | --- |
| **Auto-Increment und Ganzzahlen** | `increments(name)` | Automatisch hochzählender Ganzzahl-Primärschlüssel; **`name` ist erforderlich** (kein Standardwert `id`) und setzt stets Primärschlüssel sowie Auto-Increment |
| | `integer(name)` | Vorzeichenbehaftete 32-Bit-Ganzzahl, geeignet für Zähler, Sortierreihenfolgen oder reguläre Fremdschlüssel |
| | `bigInt(name)` | 64-Bit-Ganzzahl, geeignet für Snowflake-IDs; kombinieren Sie sie mit `.primary().autoIncrement()` für einen automatisch hochzählenden 64-Bit-Primärschlüssel |
| **Dezimalzahlen** | `decimal(name, { precision?, scale? })` | Exakte Festkomma-Dezimalzahl; **verwenden Sie diesen Typ immer für Währungsbeträge und Steuersätze** und geben Sie `precision` sowie `scale` explizit an |
| | `float(name)` / `double(name)` | Näherungsweise Gleitkommazahlen einfacher oder doppelter Genauigkeit, ausschließlich für Koordinaten, Gewichte oder Werte, bei denen Rundungsfehler akzeptabel sind |
| **Text und Enum** | `string(name, { length? })` | Kurze Zeichenkette variabler Länge; Standardlänge ist `255` |
| | `char(name, { length })` | Zeichenkette fester Länge; **`length` ist eine erforderliche positive Ganzzahl**. Der Umgang mit nachgestellten Leerzeichen unterscheidet sich je nach Datenbank, daher sollten Sie für allgemeinen Text `string()` bevorzugen |
| | `text(name)` | Langer Fließtext; OceanBase unterstützt keine Standardwerte auf `TEXT`-Spalten, vermeiden Sie für datenbankübergreifende Portabilität daher `defaultTo()` bei `text()` |
| | `enum(name, { values, length? })` | Logisches Enum über eine feste Menge von Zeichenketten; wird physisch als Zeichenkettenspalte gespeichert und in der Repository-Schicht strikt validiert |
| **Boolean** | `boolean(name)` | Wahrheitswert; `.notNull().defaultTo(false)` wird empfohlen. Repository akzeptiert strikt `true` oder `false` ohne implizite Umwandlung von `1`/`0` |
| **Datum und Uhrzeit** | `date(name)` | Reines Kalenderdatum (ohne Uhrzeit und Zeitzone), liefert `YYYY-MM-DD` |
| | `time(name)` | Reine Tageszeit (ohne Datum und Zeitzone), liefert `HH:mm:ss.SSS` |
| | `datetime(name)` | Lokales Kalenderdatum mit Uhrzeit (ohne Zeitzone), liefert `YYYY-MM-DDTHH:mm:ss.SSS` |
| | `datetimeTz(name)` | Exakter Zeitpunkt (auf UTC normalisiert), liefert `YYYY-MM-DDTHH:mm:ss.SSSZ`, geeignet für `createdAt` und ähnliche Zeitstempel |
| **Strukturiert und Sonstiges** | `json(name)` | Strukturiertes JSON-Dokument; akzeptiert Objekte oder Arrays in `defaultTo()` (OceanBase unterstützt keine JSON-Standardwerte, daher werden Standardwerte dort mit einer Warnung übersprungen) |
| | `blob(name, { length? })` | Kleine Binärdaten; verwenden Sie für größere Dateien wie Bilder und Anhänge den [Dateispeicher](../server/file-storage.md) |
| | `uuid(name)` | UUID-Kennung, geeignet für verteilte Primärschlüssel oder Idempotenzschlüssel |
| | `native(name, nativeType, options?)` | Deklariert einen datenbankspezifischen SQL-Typ (wie `inet` oder `jsonb` in PostgreSQL); nicht unterstützende Dialekte (wie SQLite) geben eine Warnung aus und stufen auf einen portablen Typ herab (Standard `text`) |

Beachten Sie bei Feldtypen mit besonderen Anforderungen unbedingt diese drei Regeln:

- **`enum`-Regeln**: `values` muss 1 bis 256 eindeutige, nicht-leere Zeichenketten enthalten, und `defaultTo()` muss ein gültiges Element daraus sein. Die aktuelle Version **untersagt `enum` als Primärschlüssel, Spalte eines Unique-Constraints, Auto-Increment-Spalte oder Relations-Verknüpfungsschlüssel** und unterstützt im Repository weder direkte Sortierung noch `min`/`max`. Beim Weiterentwickeln eines Enums über `alterField` dürfen lediglich neue Werte hinzugefügt oder bestehende neu angeordnet werden; bestehende Werte lassen sich nicht direkt löschen oder umbenennen.
- **Datums- und Zeitregeln**: Zeitliche Spalten nutzen einheitlich 3-stellige Millisekundenpräzision und akzeptieren die Jahre `1000–9999`. Die aktuelle Version **erlaubt keinen der vier zeitlichen Feldtypen als Relations-Verknüpfungsschlüssel**, und Oracle erlaubt `datetimeTz` nicht als Primärschlüssel oder Spalte eines Unique-Constraints.
- **Datenbankübergreifende Fremdschlüssel-Übereinstimmung**: Unter MySQL und OceanBase erzeugt `increments()` den Typ `int unsigned`. Verketten Sie auf ganzzahligen Fremdschlüsselspalten, die darauf verweisen, immer `.unsigned()`, da die Anlage des Fremdschlüssels sonst mit einem Typinkompatibilitätsfehler scheitert.

### Häufige verkettbare Modifikatoren

Jede Einstiegsmethode für skalare Felder unterstützt die folgenden verkettbaren Modifikatoren:

| Gruppe | Modifikatoren | Beschreibung |
| --- | --- | --- |
| **Primärschlüssel und Numerik** | `primary(options?)`, `autoIncrement()`, `unsigned()` | Deklariert einen einspaltigen Primärschlüssel, eine Auto-Increment-Spalte oder eine vorzeichenlose Zahlenspalte (verwenden Sie für zusammengesetzte Primärschlüssel `collection.primary([...])` auf Tabellenebene) |
| **Nullbarkeit und Standardwerte** | `notNull()`, `nullable()`, `defaultTo(value)` | Konfiguriert Nullbarkeit und physische Standardwerte; nutzen Sie das dreistufige Migrationsmuster, wenn Sie einer befüllten Tabelle eine nicht-null Spalte hinzufügen |
| **Eindeutigkeit und Indizes** | `unique(options?)`, `index(options?)` | Erstellt einen einspaltigen Unique-Constraint oder Abfrageindex und unterstützt Optionen wie `name` und `predicate` |
| **Rein physischer Fremdschlüssel** | `references({ collection, field \| fields })` | **Erstellt ausschließlich einen physischen Datenbank-Fremdschlüssel, ohne eine Repository-Relation zu registrieren**; der Aufruf auf einem Relationsfeld wirft einen Fehler |
| **Metadaten und Dialektoptionen** | `title(text)`, `description(text)`, `dbComment(text)`, `db(options)` | Die ersten beiden schreiben Metadaten auf Anwendungsebene; die letzten beiden schreiben physische Spaltenkommentare oder dialektspezifische Erweiterungsoptionen |

### Datenbankübergreifende Zuordnung physischer Typen

Die folgende Tabelle zeigt die physischen Spaltentypen, die der Builder für alle Open-Source- und kommerziellen Datenbanken kompiliert (KingbaseES richtet sich nach PostgreSQL, OceanBase nach MySQL):

| Logischer Typ | SQLite | PostgreSQL / KingbaseES<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | MySQL / OceanBase<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- |
| `increments` | `integer primary key autoincrement` | `serial primary key` | `int unsigned auto_increment primary key` | `int identity(1,1) primary key` | `integer generated by default as identity` | `integer identity(1,1) primary key` |
| `bigInt` + `autoIncrement` | `integer primary key autoincrement` | `bigserial` | `bigint unsigned auto_increment` | `bigint identity(1,1)` | `number(20, 0) generated by default as identity` | `bigint identity(1,1)` |
| `integer` | `integer` | `integer` | `int` | `int` | `number(10, 0)` | `integer` |
| `bigInt` | `bigint` | `bigint` | `bigint` | `bigint` | `number(18, 0)` | `bigint` |
| `decimal(p, s)` | `float` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` | `decimal(p, s)` |
| `float` | `float` | `real` | `float(8, 2)` | `float` | `binary_float` | `binary_float` |
| `double` | `float` | `double precision` | `double` | `float` | `binary_double` | `binary_double` |
| `string(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n)` | `varchar(n)` |
| `char(n)` | `char(n)` | `char(n)` | `char(n)` | `nchar(n)` | `char(n char)` | `char(n)` |
| `text` | `text` | `text` | `text` | `nvarchar(max)` | `clob` | `clob` |
| `enum(n)` | `varchar(n)` | `varchar(n)` | `varchar(n)` | `nvarchar(n)` | `varchar2(n char)` | `varchar(n)` |
| `boolean` | `boolean` | `boolean` | `boolean` (`tinyint(1)`) | `bit` | `number(1, 0)` (mit `0`/`1`-Check) | `number(1, 0)` |
| `date` | `text` | `date` | `date` | `date` | `date` | `date` |
| `time` | `text` | `time(3)` | `time(3)` | `time(3)` | `varchar2(18)` | `time(3)` |
| `datetime` | `text` | `timestamp(3) without time zone` | `datetime(3)` | `datetime2(3)` | `timestamp(3)` | `timestamp(3)` |
| `datetimeTz` | `text` | `timestamp(3) with time zone` | `datetime(3)` | `datetimeoffset(3)` | `timestamp(3) with time zone` | `timestamp(3) with time zone` |
| `json` | `json` | `json` | `json` | `nvarchar(max)` | `varchar2(4000)` (mit `is json`-Check) | `clob` |
| `blob` | `blob` | `bytea` | `blob` | `varbinary(max)` | `blob` | `blob` |
| `uuid` | `char(36)` | `uuid` | `char(36)` | `uniqueidentifier` | `char(36)` | `char(36)` |

## Constraints und Indizes auf Tabellenebene

Verwenden Sie **Constraints** (`primary`, `unique`, `foreignKey`) für Datenintegrität und **Indizes** (`index`) für Abfrageleistung. Geben Sie bei wichtigen Constraints und Indizes in Produktivmigrationen einen expliziten `name` an, damit Rollbacks und Löschungen zuverlässig planbar bleiben:

```ts
await builder.createCollection('orderItems', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('lineNo').notNull();
  collection.string('sku', { length: 64 }).notNull();
  collection.datetimeTz('deletedAt').nullable();

  // Zusammengesetzter Primärschlüssel
  collection.primary(['orderId', 'lineNo'], { name: 'pk_order_items' });

  // Physischer Fremdschlüssel
  collection.foreignKey('orderId', {
    references: { collection: 'orders', fields: ['id'] },
    name: 'fk_order_items_order',
    onDelete: 'cascade',
  });

  // Partieller Unique-Index: erzwingt eine eindeutige SKU pro Bestellung nur für nicht gelöschte Zeilen
  collection.unique(['orderId', 'sku'], {
    name: 'uk_order_items_active_sku',
    predicate: { deletedAt: { $is: null } },
  });

  // Zusammengesetzter Abfrageindex
  collection.index(['sku', 'deletedAt'], { name: 'idx_order_items_sku' });
});
```

Wichtige datenbankübergreifende Grenzen:

- **Partielle Unique-Indizes vs. reguläre partielle Indizes**: `predicate` unterstützt Gleichheitsbedingungen sowie `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$notNull` und `$is`. Auf Datenbanken ohne Unterstützung für partielle Indizes (wie MySQL, Oracle, Dameng und OceanBase) wird **`predicate` bei einem regulären `index` auf einen vollständigen Tabellenindex herabgestuft** (`warning`), während **ein partieller `unique`-Constraint vollständig übersprungen wird** (`unsafe`-Warnung). Berücksichtigen Sie dies in datenbankübergreifenden Projekten sorgfältig.
- **Unterschiede bei physischen Fremdschlüsseln**: `references.fields` ist erforderlich und muss dieselbe Anzahl Felder enthalten wie die lokale `fields`-Liste. Oracle unterstützt kein `ON UPDATE` und erzeugt für `ON DELETE` ausschließlich `'cascade'` sowie `'set null'`; SQL Server und Dameng bilden `'restrict'` automatisch auf `'NO ACTION'` ab.
- **Verzögerbare Constraints (`deferrable`)**: Nur unter PostgreSQL, KingbaseES und Oracle unterstützt; andere Datenbanken stufen sie auf reguläre Constraints herab.
- **Check-Constraints (`CHECK`)**: Werden in der aktuellen Version nicht in physisches SQL kompiliert (bei der Ausführung mit einer `unsafe`-Warnung übersprungen). Legen Sie fachliche Wertebereichsprüfungen in Zod-Schemas der Serviceschicht oder in `enum()` ab; ist ein physischer `CHECK`-Constraint zwingend erforderlich, fügen Sie ihn per rohem SQL in einer auf die Zieldatenbank beschränkten Migration hinzu.

## Relationsfelder

Relationsfelder registrieren fachliche Beziehungen zwischen Collections in den ergänzenden Metadaten, sodass [Lesen und Schreiben mit Repository](repositories.md) `include`, relationale Filterung und verschachtelte Relations-Schreibvorgänge unterstützt. **Kein Relationsschlüssel hat Standardwerte oder wird aus Feldnamen abgeleitet; jeder erforderliche Schlüssel muss explizit deklariert werden.**

### Erforderliche Schlüssel und Verhalten aller vier Relationstypen

| Relationstyp | Erforderliche Schlüssel (alle logische Namen) | Erstellt lokale Spalte | Erstellt standardmäßig Index | Erstellt standardmäßig physischen FK |
| --- | --- | --- | --- | --- |
| `belongsTo` | `foreignKey` (aktuelle Tabelle), `targetKey` (Zieltabelle) | Ja, falls zuvor keine skalare Spalte gleichen Namens deklariert wurde | Ja (mit `.index(false)` deaktivierbar) | Nein (mit `.constraints(true)` aktivierbar) |
| `hasOne` | `sourceKey` (aktuelle Tabelle), `foreignKey` (Zieltabelle) | Nein | Nein | Nein |
| `hasMany` | `sourceKey` (aktuelle Tabelle), `foreignKey` (Zieltabelle) | Nein | Nein | Nein |
| `belongsToMany` | `sourceKey` (aktuelle Tabelle), `targetKey` (Zieltabelle), `through` (Verknüpfungstabelle), `foreignKey` (Verknüpfungstabelle → aktuelle Tabelle), `otherKey` (Verknüpfungstabelle → Zieltabelle) | Nein | Nein | Nein |

### Deklarationsbeispiele

- **`belongsTo`**: Deklarieren Sie zuerst explizit die skalare Fremdschlüsselspalte und binden Sie anschließend die Relation, damit Sie volle Kontrolle über Spaltentyp, Nullbarkeit und `unsigned` behalten. Wenn `belongsTo` die Spalte automatisch erstellen soll, müssen Sie `.foreignKeyType(...)` explizit aufrufen:

```ts
await builder.createCollection('orders', (collection) => {
  collection.increments('id');
  collection.integer('customerId').unsigned().notNull();

  collection
    .belongsTo('customer', 'customers')
    .foreignKey('customerId')
    .targetKey('id')
    .constraints(true)
    .onDelete('restrict');
});
```

- **`hasOne` und `hasMany`**: Schreiben ausschließlich Relationsmetadaten, ohne Spalten in der aktuellen Tabelle anzulegen; `foreignKey` verweist auf das Feld in der Zieltabelle:

```ts
await builder.createCollection('customers', (collection) => {
  collection.increments('id');
  collection.string('name', { length: 120 }).notNull();

  collection.hasOne('profile', 'customerProfiles').sourceKey('id').foreignKey('customerId');
  collection.hasMany('orders', 'orders').sourceKey('id').foreignKey('customerId');
});
```

- **`belongsToMany`**: Erstellt die Verknüpfungstabelle nicht automatisch. Erstellen Sie zuerst explizit die Verknüpfungstabelle (ein Unique-Constraint auf dem Schlüsselpaar wird empfohlen) und deklarieren Sie anschließend die n:m-Relation:

```ts
await builder.createCollection('orderTags', (collection) => {
  collection.integer('orderId').unsigned().notNull();
  collection.integer('tagId').unsigned().notNull();
  collection.string('note', { length: 120 }).nullable();
  collection.unique(['orderId', 'tagId'], { name: 'uk_order_tags_pair' });
});

await builder.alterCollection('orders', (collection) => {
  collection
    .belongsToMany('tags', 'tags')
    .sourceKey('id')
    .targetKey('id')
    .through('orderTags')
    .foreignKey('orderId')
    .otherKey('tagId');
});
```

Beide Seiten einer Relationsverknüpfung müssen zur selben Typfamilie gehören (beide numerisch oder beide Zeichenketten, ausgenommen `enum` und zeitliche Felder), und Sie dürfen niemals `references()` auf einem Relationsfeld aufrufen. Mit `db.connection('main').collections.validateRelations()` prüfen Sie die Integrität der Relationen über die gesamte Datenbank hinweg.

## Views und Materialized Views

`CollectionBuilder` unterstützt das Abbilden regulärer Views (`createViewCollection` / `replaceViewCollection`) sowie Materialized Views (`createMaterializedViewCollection` / `refreshMaterializedViewCollection`) auf auflösbare Collections:

```ts
// 1. Reguläre View: strukturiertes as() bevorzugen, damit physische Namen aus den Namensregeln der Quelltabelle kompiliert werden
await builder.createViewCollection('paidOrders', (view) => {
  view.title('Bezahlte Bestellungen');
  view.integer('id');
  view.string('orderNo');
  view.decimal('amount', { precision: 12, scale: 2 });

  view.as((query) =>
    query.from('orders').select('id', 'orderNo', 'amount').where('status', '=', 'paid'),
  );
});

// 2. Materialized View (asRaw nutzen, wenn der Zieldialekt feststeht und die strukturierte DSL Joins oder Aggregationen nicht abbilden kann)
await builder.createMaterializedViewCollection('dailySales', (view) => {
  view.date('saleDate');
  view.decimal('totalAmount', { precision: 14, scale: 2 });
  view.refresh({ strategy: 'manual' });
  view.asRaw('select sale_date, sum(amount) as total_amount from orders group by sale_date');
});

// Unterstützt paralleles Aktualisieren unter PostgreSQL / KingbaseES, sofern ein Unique-Index existiert
await builder.refreshMaterializedViewCollection('dailySales', { concurrently: true });
```

Nutzungsgrenzen für Views:

- **Unterstützung für Materialized Views**: Nur PostgreSQL, KingbaseES und Oracle unterstützen Materialized Views und Aktualisierungsoperationen; andere Datenbanken überspringen sie und geben eine `unsafe`-Warnung aus.
- **Kein Umbenennen und kein `dropViewCollection`**: `renameCollection()` lehnt Views ab, und `dropCollection()` kompiliert zu `DROP TABLE`. Um eine View in einer Migration zu löschen, führen Sie `DROP VIEW` oder `DROP MATERIALIZED VIEW` über den zugrunde liegenden Client aus und bereinigen die zugehörigen Metadaten.
- **Einschränkung bei Raw-Views**: Sobald eine beliebige `asRaw`-View in der Datenbank existiert, verweigert `renameCollection()` aus Sicherheitsgründen auch das Umbenennen anderer Tabellen, da SQL-Abhängigkeiten nicht statisch analysiert werden können.

## Datenbankübergreifende Fähigkeiten und lokale Cache-Befehle

### Fähigkeitsmatrix der Datenbanken

Zur Laufzeit können Sie über `db.connection('main').capabilities` die 10 Schema-Fähigkeitsflags der aktuellen Verbindung auslesen:

| Fähigkeitsflag | SQLite | PostgreSQL | MySQL / MariaDB | SQL Server | Oracle | Dameng<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | KingbaseES<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | OceanBase<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `schemas` | Nein | Ja | Nein | Ja | Ja | Nein | Ja | Nein |
| `views` | Ja | Ja | Ja | Ja | Ja | Ja | Ja | Ja |
| `replaceView` | Ja | Ja | Ja | Ja | Ja | Ja | Ja | Ja |
| `materializedViews` | Nein | Ja | Nein | Nein | Ja | Nein | Ja | Nein |
| `refreshMaterializedViews` | Nein | Ja | Nein | Nein | Ja | Nein | Ja | Nein |
| `foreignKeys` | Ja | Ja | Ja | Ja | Ja | Ja | Ja | Ja |
| `deferrableConstraints` | Nein | Ja | Nein | Nein | Ja | Nein | Ja | Nein |
| `partialIndexes` | Ja | Ja | Nein | Ja | Nein | Nein | Ja | Nein |
| `nativeTypes` | Nein | Ja | Ja | Ja | Ja | Ja | Ja | Ja |
| `comments` | Nein | Ja | Ja | Ja | Ja | Ja | Ja | Ja |

Standardmäßig folgt der Builder einer **Warnung-zuerst-Strategie**: Stößt er auf eine Funktion, die von der Zieldatenbank nicht unterstützt wird, protokolliert er die Details der Herabstufung oder des Überspringens in `BuilderResult.warnings` (so werden etwa Kommentare, verzögerbare Constraints, reguläre partielle Indizes und `native`-Typen sicher mit dem Schweregrad `warning` herabgestuft, während Elemente ohne sichere Herabstufung – wie partielle Unique-Constraints, Check-Constraints und Materialized Views – mit dem Schweregrad `unsafe` übersprungen werden). Übergeben Sie in kritischen Migrationen oder in der CI `{ strict: true }`, um bei jeder Warnung `UnsupportedCapabilityError` auszulösen und die Ausführung abzubrechen.

### Lokale Cache-Befehle und Laufzeit-Handles

Nachdem `pnpm nocobase db apply` auf einer verwalteten Verbindung ausgeführt wurde, aktualisiert NocoBase automatisch die lokalen Cache-Dateien unter `database/<connection>/collections/` (generierte Artefakte – nicht manuell bearbeiten). Häufige Befehle zur Prüfung und Fehlerdiagnose:

```bash
# Prüfen, ob der lokale Collections-Cache mit der aktuellen Datenbank übereinstimmt
pnpm nocobase collections generate --connection main --check

# Lokalen Collections-Cache neu generieren
pnpm nocobase collections generate --connection main

# Collection-Auflösung, Namenskonflikte, verwaiste Metadaten und Relationsprobleme diagnostizieren
pnpm nocobase collections doctor --connection main
```

Wenn serverseitiger Code Metadaten programmatisch lesen oder pflegen muss (ohne DDL auszuführen), stellt eine Verbindung drei geschichtete Handles bereit (die eingeschränkte Verbindung in Migrationen und Seeds lässt die ersten beiden aus):

- **`connection.collections`**: Liest zusammengeführte vollständige Definitionen (physische Struktur + Metadaten) anhand des logischen Namens (`get()`, `list()`, `validateRelations()`, `diagnose()`). Rufen Sie `refresh()` auf, nachdem externe Werkzeuge die Datenbank direkt verändert haben.
- **`connection.collectionMetadata`**: Liest und schreibt ergänzende Metadaten (wie Titel, Beschreibungen, Relationen und logische Typ-Ergänzungen, inklusive optimistischer Nebenläufigkeitsprüfung per `expectedRevision`), ohne die physische Tabellenstruktur zu verändern.
- **`connection.schemaInspector`**: Liest die zugrunde liegende physische Datenbankstruktur direkt und schreibgeschützt anhand von physischem Tabellennamen und physischem Schema aus.

## Nächste Schritte

- [Datenbankmigrationen](migrations.md): Erstellung, Änderungen von Collections und Daten-Backfills in nachverfolgten Migrationsaufgaben organisieren
- [Lesen und Schreiben mit Repository](repositories.md): Fachliches CRUD und Berechtigungsfilterung mit definierten Collections, Enums, Zeitfeldern und Relationen ausführen
- [Datenbankverbindungen und Dialekte](connections-and-dialects.md): Datenbanktreiber, Verbindungsparameter und Versionsanforderungen konfigurieren
- [Externe Datenbanken anbinden](external-databases.md): Zusätzliche verwaltete Datenbanken einrichten oder Namenszuordnungen und Metadaten für bestehende externe Datenbanken verfassen
