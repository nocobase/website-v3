---
title: Datenbankmigrationen
metaDescription: "Datenbankmigrationen in NocoBase 3 schreiben und ausführen: Verzeichnisstruktur und defineMigration, sichere Schemaänderungen und Backfills historischer Daten, CLI-Betrieb und Konfiguration, Prüfsummen und Nebenläufigkeitssperren sowie geschlossene Up/Down-Tests."
---

In NocoBase 3 steuern **Migrationen** die persistente Weiterentwicklung von Schemas sowie Backfills historischer Daten im Rahmen von Upgrades. Jede Schemaänderung entspricht einer unveränderlichen Migrationsdatei, die nach Namen sortiert ausgeführt und in einer Verlaufstabelle protokolliert wird.

Bevor Sie beginnen, prüfen Sie die verwandten Anleitungen nach Zuständigkeit:

- Vollständige Deklarationssyntax für Felder, Indizes, Constraints, Relationen und Views: [Collections und Felder](collections.md).
- Standarddatensätze bei der Installation sowie Demo-Daten für die Entwicklung: [Seeds und Beispieldaten](seeds.md).
- Low-Level-Query-Builder für stapelweise Daten-Backfills in Migrationen: [Low-Level-Abfragen mit Query](query.md).
- Multi-Verbindungs-Setups und externe schreibgeschützte Datenbanken: [Externe Datenbanken anbinden](external-databases.md).

## Ihre erste Migration schreiben

### Verzeichnisstruktur und Kernkonventionen

Anwendungsmigrationen sind in verbindungsspezifischen Verzeichnissen für verwaltete Datenbankverbindungen organisiert, mit `main` als Standardverbindung:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    │   ├── 202612010001_create_order_statuses.ts
    │   └── 202612050001_add_order_status_description.ts
    ├── seeds/
    └── collections/  # Collection-Cache, nach Migrationen automatisch generiert (bereits in .gitignore)
```

> Verzeichnisnamen müssen mit verwalteten Verbindungsnamen aus `server/config/database.ts` übereinstimmen; das bloße Anlegen eines Verzeichnisses registriert noch keine Verbindung. Externe Verbindungen mit `schemaManagement: 'external'` erlauben keine Migrationen (`--all` überspringt sie automatisch). Behalten Sie `database/tsconfig.json` aus der Vorlage bei, damit Migrationsdateien weiterhin im Typechecking erfasst werden.

Beachten Sie beim Verfassen von Migrationen vier Kernkonventionen:

- **Default-Export und exakte Namensübereinstimmung**: Jede Datei muss `export default defineMigration({ ... })` verwenden. `name` muss exakt mit dem Dateinamen ohne Dateiendung übereinstimmen, und `name`-Werte müssen über die Anwendung und alle Plugins auf derselben Verbindung global eindeutig sein. Legen Sie keine Hilfsmodule direkt auf der obersten Ebene von `migrations/` ab.
- **Globale Sortierung nach Namen**: Migrationen aus der Anwendung und allen aktivierten Plugins auf derselben Verbindung werden zusammengeführt und lexikografisch nach `name` ausgeführt – **unabhängig von der Registrierungsreihenfolge der Plugins**. Verwenden Sie ein Zeitstempel-Präfix fester Länge (wie `202612010001_<slug>`), um eine deterministische Reihenfolge sicherzustellen.
- **Genau eines von `down` oder `irreversible: true`**: Jede Migration muss entweder eine Rollback-Funktion `down(context)` bereitstellen oder explizit `irreversible: true` deklarieren; Sie dürfen weder beides weglassen noch beides gleichzeitig setzen.
- **Ausgeführte Dateien sind unveränderlich**: Sobald eine Migration in den Hauptbranch gemerged oder in einer gemeinsamen Umgebung ausgeführt wurde, ändern Sie ihre Logik nicht nachträglich vor Ort und fügen Sie keinen früheren Zeitstempel außer der Reihe ein; legen Sie für nachfolgende Änderungen stets eine neue Migration mit späterem Zeitstempel an.

### `defineMigration()` und Optionen

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612010001_create_order_statuses',
  async up({ builder }) {
    await builder.createCollection('orderStatuses', (collection) => {
      collection.string('code', { length: 32 }).primary().notNull();
      collection.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('orderStatuses');
  },
});
```

Alle von `defineMigration()` unterstützten Optionen:

| Option | Erforderlich | Beschreibung |
| --- | --- | --- |
| `name` | Ja | Eindeutige Migrationskennung; muss exakt mit dem Dateinamen ohne Dateiendung übereinstimmen |
| `up` | Ja | Vorwärts-Upgrade-Logik mit Signatur `(ctx: MigrationContext) => Promise<void>` |
| `down` | Entweder `down` oder `irreversible` | Rollback-Logik; wenn `down` deklariert ist, darf `irreversible: true` nicht gesetzt werden |
| `irreversible` | Entweder `down` oder `irreversible` | Auf `true` setzen und `down` weglassen bei unumkehrbaren Datenlöschungen oder Umstrukturierungen; das Zurückrollen eines Batches mit dieser Migration schlägt fehl und blockiert die Ausführung |
| `transaction` | Nein (Standard `'auto'`) | Akzeptiert `true`, `false` oder `'auto'`; explizit auf `false` setzen, wenn DDL-Anweisungen ausgeführt werden, die die Datenbank innerhalb von Transaktionen verbietet |
| `shouldRun` | Nein | Schreibgeschützte Vorbedingungsprüfung für ausstehende Migrationen; gibt sie `false` zurück, wird die Ausführung übersprungen, ohne einen Eintrag in die Verlaufstabelle zu schreiben |

### Fähigkeiten und Grenzen von `MigrationContext`

Der an `up()`, `down()` und `shouldRun()` übergebene `MigrationContext` stellt die folgenden eingeschränkten Fähigkeiten bereit:

| Eigenschaft | Beschreibung |
| --- | --- |
| `builder` | Einziger Einstiegspunkt für alle Tabellenerstellungen, Änderungen, Spaltenlöschungen, Indizes, Constraints, Relationen und Views |
| `query` | Standard-Einstiegspunkt für Backfills historischer Daten und Stapeltransformationen; folgt den Namensregeln der Verbindung ohne Kopplung an künftige Collection-Änderungen |
| `repository(name)` | An die aktuelle Migrationsverbindung gebundenes Repository; löst keine Datenänderungsereignisse aus. In `up()` nur sparsam einsetzen, wenn `query` den Schreibvorgang nicht ausdrücken kann, und in `down()` nicht darauf stützen |
| `connection` | Eingeschränktes Verbindungsobjekt (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); stellt `collections` nicht bereit |
| `config` | Schreibgeschützter Snapshot der Anwendungskonfiguration, abrufbar über `config.get(key)` |
| `container` | Eingeschränkter Service-Resolver, der **nur zwei Infrastruktur-Tokens erlaubt**: `idGeneratorToken` (Erzeugung verteilter Primärschlüssel) und `secretsServiceToken` (erneutes Verschlüsseln von Geheimtexten); das Auflösen von `databaseManagerToken` oder beliebigen Fach-Services wirft sofort einen Fehler |

## Typische Muster für Schemaänderungen und Daten-Backfills

### Spalten und Indizes hinzufügen, ändern und entfernen

Um in späteren Iterationen Felder oder Indizes hinzuzufügen, erstellen Sie eine neue Migration und rufen `builder.alterCollection()` auf:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612050001_add_order_status_description',
  async up({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.text('description').nullable();
      collection.integer('sortOrder').notNull().defaultTo(0);
      collection.index(['sortOrder'], { name: 'idx_order_statuses_sort' });
    });
  },
  async down({ builder }) {
    await builder.alterCollection('orderStatuses', (collection) => {
      collection.dropIndex('idx_order_statuses_sort');
      collection.dropFields('description', 'sortOrder');
    });
  },
});
```

### Nicht-null Spalten hinzufügen, Daten nachbefüllen und Felder umbenennen

Wenn Sie einer bereits befüllten Tabelle eine Pflichtspalte (`notNull()`) hinzufügen, fügen Sie niemals direkt eine nicht-null Spalte ohne Standardwert hinzu, und rufen Sie nach dem Backfill **nicht** erneut `collection.string(...)` auf (das erzeugt ein weiteres `ADD COLUMN` und scheitert an einer doppelten Spalte).

Folgen Sie dem standardisierten dreistufigen Muster: **Spalte zuerst als nullable anlegen, vorhandene Zeilen per `query` nachbefüllen und anschließend mit `builder.alterField()` auf nicht-null mit Standardwert verschärfen**:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612060001_add_order_currency',
  async up({ builder, query }) {
    // 1. Feld zuerst als nullable Spalte hinzufügen
    await builder.alterCollection('orders', (collection) => {
      collection.string('currency', { length: 16 }).nullable();
    });

    // 2. Standardwert für bestehende Zeilen nachbefüllen
    await query
      .updateTable('orders')
      .set({ currency: 'USD' })
      .where('currency', 'is', null)
      .execute();

    // 3. Mit alterField auf nicht-null umstellen und Standardwert setzen (collection.string nicht erneut aufrufen)
    await builder.alterField('orders', 'currency', {
      type: 'string',
      length: 16,
      nullable: false,
      defaultValue: 'USD',
    });
  },
  async down({ builder }) {
    await builder.dropField('orders', 'currency');
  },
});
```

- **Umbenennen von Feldern**: `CollectionBuilder` besitzt keine eigenständige Methode `renameField`. Um eine Spalte unter Erhalt historischer Daten umzubenennen, folgen Sie demselben Muster: neue Zielspalte als nullable anlegen, Werte aus der alten in die neue Spalte kopieren, bei Bedarf mit `alterField()` auf nicht-null verschärfen und die alte Spalte mit `dropField()` entfernen (Aktualisierungen über die gesamte Tabelle ohne `where`-Klausel müssen auf `query.updateTable()` explizit `.allowAllRows()` verketten). Setzen Sie bei unumkehrbaren Datenzusammenführungen oder Spaltenlöschungen `irreversible: true` und lassen Sie `down()` weg.
- **Verteilte Primärschlüssel erzeugen**: Benötigt ein Backfill Snowflake-IDs, beziehen Sie den Generator über `container.resolve(idGeneratorToken)` (importiert aus `@nocobase/app-server/id-generator`).

### Wahl zwischen `query` und `repository()`

| Kriterium | `query` (empfohlener Standard) | `repository(name)` (bei Bedarf einsetzen) |
| --- | --- | --- |
| Langfristige Stabilität | Hängt nur von den Namensregeln der Verbindung ab, nicht von künftigen Collection-Definitionen – hält Upgrade-Pfade robust | Löst Felder und Relationen aus den Laufzeit-Collection-Definitionen auf; spätere Schemaänderungen können von alten Migrationsannahmen abweichen |
| Am besten geeignet für | Backfills historischer Daten, Umstellungen von Statuswerten, Stapelbereinigungen und tabellenübergreifende Updates | Datenbankübergreifende Wertkodierung/-dekodierung (wie `json`, `boolean` sowie Datum/Uhrzeit) oder Schreibvorgänge auf Relationen |
| Einsatz in `down()` | Zulässig | **Nicht empfohlen** (beim Rollback entsprechen aktuelle Collection-Definitionen häufig nicht mehr dem historischen Zustand) |
| Datenänderungsereignisse | Werden nicht ausgelöst | **Werden ebenfalls nicht ausgelöst** (fachliche Listener sind während Migrationen möglicherweise nicht gestartet; siehe [Datenänderungsereignisse](events.md)) |

### Nicht-transaktionale DDL und bedingtes Überspringen (`shouldRun`)

Manche Datenbanken erlegen DDL innerhalb von Transaktionen besondere Beschränkungen auf:

- **Anweisungen, die PostgreSQL in Transaktionen verbietet**: Beispielsweise müssen `CREATE INDEX CONCURRENTLY` und `ALTER TYPE ... ADD VALUE` explizit `transaction: false` deklarieren.
- **Implizite Commits in MySQL und Oracle**: Beide Datenbanken committen die aktive Transaktion bei den meisten DDL-Anweisungen implizit; selbst bei aktivierten Transaktionen lassen sich vorhergehende DDL-Schritte bei einem späteren Fehler nicht zurückrollen.

Kombinieren Sie bei einer Migration mit `transaction: false` oder mehreren DDL-Schritten `IF NOT EXISTS` bzw. Zustandsprüfungen über `builder.getCollection()`, damit eine erneute Ausführung nach einer Unterbrechung sicher bleibt:

```ts
import { defineMigration } from '@nocobase/db';

export default defineMigration({
  name: '202612090001_create_orders_status_index_concurrently',
  transaction: false,
  async up({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_orders_status_created ON orders (status, created_at)',
    );
  },
  async down({ connection }) {
    if (connection.dialect !== 'postgres') return;
    const knex = await connection.client<import('knex').Knex>();
    await knex.raw(
      'DROP INDEX CONCURRENTLY IF EXISTS idx_orders_status_created',
    );
  },
});
```

Wenn eine Migration nur unter einer bestimmten Bedingung laufen soll, deklarieren Sie `shouldRun(context)`:

- Wird nur für ausstehende Migrationen vor Beginn der `up`-Transaktion ausgewertet; sie muss strikt ein `boolean` zurückgeben und darf ausschließlich schreibgeschützte Prüfungen ausführen (keine Tabellen schreiben, kein Schema ändern).
- Gibt sie `false` zurück, wird die Migration übersprungen, **ohne in die Verlaufstabelle zu schreiben oder die Batch-Nummer zu erhöhen**, sodass sie beim nächsten Lauf erneut geprüft wird.
- `--dry-run` führt `shouldRun()` nicht aus (die Migration erscheint daher weiterhin in der Liste ausstehender Aufgaben), und auch `rollback` ignoriert `shouldRun()`.

## CLI-Befehle und Konfiguration

### Häufige CLI-Befehle

```bash
# 1. Konfiguration validieren und ausstehende Aufgaben vor einem Release prüfen (--dry-run ist strikt schreibgeschützt: keine Sperre, keine Tabellenerstellung)
pnpm nocobase config check
pnpm nocobase db apply --connection main --dry-run

# 2. Ausstehende Migrationen und erforderliche Seeds auf der Standardverbindung oder allen verwalteten Verbindungen anwenden
pnpm nocobase db apply
pnpm nocobase db apply --all

# 3. Prüfen, ob der lokal generierte Collection-Cache mit der Datenbank übereinstimmt
pnpm nocobase collections generate --connection main --check
pnpm nocobase collections doctor --connection main
```

Alle Datenbank-Betriebsbefehle (`--connection <name>` und `--all` schließen sich gegenseitig aus):

| Befehl | Zweck | Häufige Flags |
| --- | --- | --- |
| `pnpm nocobase db apply` | Führt ausstehende Migrationen und erforderliche Seeds der Reihe nach aus; prüft zuvor die Treiberabhängigkeiten der konfigurierten Verbindungen | `--connection <name>`, `--all`, `--dry-run`, `--no-collections` |
| `pnpm nocobase db rollback` | Rollt alle Migrationen des **letzten Batches** zurück und führt `down()` in umgekehrter Reihenfolge aus (es gibt kein `--steps`-Flag) | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db redo` | Rollt den letzten Migrations-Batch zurück und führt anschließend ausstehende Migrationen und Seeds erneut aus | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db repair` | Gleicht abgewichene Prüfsummen im Migrations- und Seed-Verlauf an die aktuellen Quelldateien an, **ohne Migrationscode auszuführen oder das Schema zu ändern** | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db reset` | Löscht alle verwalteten Schemaobjekte (einschließlich Verlaufstabellen) auf den ausgewählten verwalteten Verbindungen und führt danach alle Migrationen und Seeds auf einer leeren Datenbank neu aus | `--connection <name>`, `--all`, `--dry-run`, `--force` |
| `pnpm nocobase db unlock` | Prüft und löst Migrations- sowie Seed-Sperren; löst standardmäßig abgelaufene Sperren, während `--force` aktive Sperren zwangsweise freigibt | `--connection <name>`, `--all`, `--force` |

> In interaktiven Terminals zeigen `rollback`, `redo`, `repair` und `reset` die betroffenen Verbindungen und Migrationslisten an und bitten um Bestätigung; in nicht-interaktiven Umgebungen wie CI lehnt das Weglassen von `--force` die Ausführung sofort ab, um versehentliche Änderungen zu verhindern.

### Umgang mit Prüfsummenabweichungen und Rollback-Grenzen

Ändert sich die Quelldatei einer bereits ausgeführten Migration, meldet der nächste Migrationslauf eine Prüfsummenabweichung. Wählen Sie je nach Situation den passenden Befehl:

| Szenario | Empfohlene Maßnahme | Tatsächliche Auswirkung |
| --- | --- | --- |
| Nur Codeformatierung, Kommentare oder Typ-Imports geändert, mit **null Änderung an Schema- oder Datensemantik** | `pnpm nocobase db repair` | Liste zuerst mit `--dry-run` prüfen, anschließend Verlaufsprüfsummen ohne Ausführung von `up()` oder `down()` an die aktuellen Quell-Hashes angleichen |
| Logik des letzten Migrations-Batches auf einem **noch nicht gemergten Entwicklungsbranch** überarbeitet und erneute Ausführung gewünscht | `pnpm nocobase db redo` | Rollt zuerst den letzten Batch zurück und führt dann Migrationen und ausstehende Seeds erneut aus (bereits protokollierte Seeds laufen nicht erneut) |
| Migration wurde **bereits in den Hauptbranch gemerged oder in einer gemeinsamen bzw. produktiven Umgebung ausgeführt**, und weitere Änderungen sind nötig | Neue Migrationsdatei anlegen + `pnpm nocobase db apply` | Hält historische Migrationen unveränderlich und entwickelt das Schema über eine neue Migration vorwärts |

Beachten Sie bei Rollback- und Reset-Befehlen zwei Grenzen:

- **`db rollback` rollt immer einen gesamten Batch gemeinsam zurück**: Alle Migrationen, die in einem einzelnen `apply`-Lauf ausgeführt wurden (einschließlich Anwendungs- und Plugin-Migrationen dieses Batches), teilen eine `batch`-Nummer und führen `down()` gemeinsam in umgekehrter Reihenfolge aus. Fehlt bei einer Migration im Batch die Quelldatei, ist `irreversible: true` gesetzt oder fehlt `down()`, bricht das gesamte Rollback ab, noch bevor irgendein `down()` ausgeführt wird. Ein Rollback führt Seeds nicht erneut aus.
- **`db reset` ist ausschließlich für Entwicklung und Tests gedacht**: Es löscht verwaltete Schemaobjekte direkt, ohne `down()` aufzurufen. Schlägt bei `--all` eine spätere Verbindung fehl, werden bereits zurückgesetzte Verbindungen nicht wiederhergestellt.

### Anwendungskonfiguration und Release-Praktiken für Entwicklung und Produktion

Konfigurieren Sie Migrationen pro Verbindung unter `database.connections.<name>.migrations` in `config.yml` (oder `server/config/database.ts`):

```yaml
# config.yml
database:
  connections:
    main:
      migrations:
        # Auto-Run beim Start deaktivieren, wenn Multi-Replica-Produktivreleases db apply explizit in einer Pipeline ausführen
        autoRun: false
        onChecksumMismatch: error
        onMissingSource: warn
    analytics:
      migrations:
        # Nicht-Standard-Verbindungen mit managed stehen standardmäßig auf false; bei Bedarf aktivieren
        autoRun: true
        tableName: __analytics_migrations
        lockTableName: __analytics_migration_lock
```

Häufige Konfigurationsoptionen:

| Option | Standardwert | Beschreibung |
| --- | --- | --- |
| `autoRun` | `true` für die Standardverbindung, `false` für andere | Ob Migrationen für diese Verbindung beim Anwendungsstart automatisch laufen sollen |
| `directory` | `database/<connection>/migrations` | Benutzerdefinierter Migrationspfad (relativ zum Anwendungsstammverzeichnis); schließt sich mit `sources` aus |
| `sources` | Nicht gesetzt | Deklariert mehrere Migrationsquellen explizit; schließt sich mit `directory` aus |
| `onChecksumMismatch` | `'warn'` | Richtlinie bei geänderter Quell-Prüfsumme einer ausgeführten Migration (`'warn'` oder `'error'`) |
| `onMissingSource` | `'warn'` | Richtlinie bei fehlender Quelldatei einer ausgeführten Migration eines beteiligten Pakets (`'warn'` oder `'error'`) |
| `tableName` | `'__nocobase_migrations'` | Benutzerdefinierter Name der Migrationsverlaufstabelle |
| `lockTableName` | `'__nocobase_migration_lock'` | Benutzerdefinierter Name der Tabelle für Migrationssperren |
| `packageName` | `name` aus der `package.json` der Anwendung | Quellpaketname, der in der Verlaufstabelle protokolliert wird |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Zulässige Dateiendungen beim Laden |

Startverhalten und Release-Praktiken:

- **Ausführungsreihenfolge und Plugin-Zusammenführung**: Beim Start läuft zuerst die Standardverbindung, gefolgt von den übrigen verwalteten Verbindungen in alphabetischer Reihenfolge des Verbindungsnamens. Innerhalb jeder Verbindung laufen alle ausstehenden Migrationen vor ausstehenden Seeds, und Migrationen der Anwendung und der Plugins werden automatisch zusammengeführt.
- **Entwicklungsmodus und `collections/`-Cache**: Lokal funktioniert `autoRun: true` auf der Standardverbindung sofort out of the box. Nachdem `pnpm dev` oder Ausführungen von `db apply`, `rollback`, `redo` oder `reset` im Quellverzeichnis das Schema geändert haben, aktualisiert NocoBase automatisch `database/<connection>/collections/` (mit `--no-collections` überspringbar).
- **Produktivreleases**: Setzen Sie in Multi-Replica-Deployments oder streng kontrollierten Produktivumgebungen `autoRun` auf `false` und führen Sie `pnpm nocobase db apply --dry-run` sowie `pnpm nocobase db apply` explizit in einer Pre-Release-Pipeline-Stufe aus. Gebaute Deployment-Verzeichnisse (`dist/`) schreiben niemals `collections/`-Cache-Dateien.

## Ausführungsdetails und Nebenläufigkeitssicherheit

### Verlaufstabelle und Transaktionen pro Migration

- **Verlaufstabelle**: Nach jeder erfolgreichen Migration fügt die Engine in derselben Transaktion eine Zeile in die Standard-Verlaufstabelle `__nocobase_migrations` ein und protokolliert Quellpaketname, Migrationsname, `batch`-Nummer, 64-stellige SHA-256-Prüfsumme und Ausführungsdauer. `batch` wird immer um 1 erhöht, wenn mindestens eine neue Migration ausgeführt wurde.
- **Isolierte Transaktion pro Migration**: Bei `transaction: 'auto'` (Standard) oder `true` läuft jede Migration in einer eigenen isolierten Transaktion, sodass DDL und Verlaufseintrag gemeinsam committet oder zurückgerollt werden. Schlägt die zweite Migration eines Batches fehl, bleiben die committeten Änderungen und der Verlaufseintrag der ersten Migration erhalten, die Engine invalidiert den Schema-Cache automatisch, und ein erneuter Lauf nach der Korrektur setzt bei der zweiten Migration fort. Bei `transaction: false` werden Anweisungen vor einem Fehler nicht automatisch zurückgerollt.

### Prüfsummen, Build-Artefakte und Downgrade-Schutz

Im Quellmodus (`.ts`) wird SHA-256 direkt aus dem Inhalt der Migrationsdatei berechnet. Gebaute und veröffentlichte Plugin-Pakete erzeugen im Build-Ausgabeverzeichnis eine `.manifest.json`, um vor dem Laden die Integrität der kompilierten Artefakte zu prüfen und gleichzeitig den ursprünglichen Quell-Hash mit der Verlaufstabelle abzugleichen – so bleiben Prüfsummen zwischen Entwicklungs- und Produktivbuilds identisch.

| Ausnahmeszenario | `'warn'` (Standard) | `'error'` | Nicht umgehbare harte Sperren |
| --- | --- | --- | --- |
| Abweichung der Quell-Prüfsumme (`onChecksumMismatch`) | Protokolliert eine Warnung und fährt fort | Wirft einen Fehler, bricht ab und fordert zur Prüfung sowie zu `db repair` auf | Bei `'error'` blockiert `rollback` nur Abweichungen innerhalb des Ziel-Rollback-Batches |
| Fehlende Quelldatei einer ausgeführten Migration (`onMissingSource`) | Behält den Verlauf bei, protokolliert eine Warnung und fährt fort | Wirft einen Fehler und bricht ab | 1. Ist das Zeitstempel-Präfix eines Verlaufseintrags **neuer als die aktuellste Quelldatei des Pakets**, wird stets `The database is newer than the code` geworfen, um Downgrades zu verhindern. 2. `rollback` wirft immer einen Fehler, wenn im Ziel-Batch eine Quelldatei fehlt |

### Nebenläufigkeitssperren und Fehlerbehebung

Wenn mehrere Instanzen gleichzeitig starten oder sich Release-Pipelines überschneiden, stellt die Engine über die Standard-Sperrtabelle `__nocobase_migration_lock` sicher, dass pro Verbindung stets nur eine Migration gleichzeitig läuft: Der Sperrerwerb wartet standardmäßig bis zu 30 Sekunden und aktualisiert regelmäßig Heartbeats, solange die Sperre gehalten wird; wird der vorherige Prozess hart beendet und laufen die Heartbeats ab (nach etwa 30 Sekunden), übernimmt der nächste Lauf die verwaiste Sperre automatisch.

So prüfen Sie den Sperrstatus oder entfernen eine verbliebene Sperre manuell:

```bash
# Aktuellen Sperrstatus prüfen; gibt abgelaufene Sperren automatisch frei oder meldet aktive Inhaber
pnpm nocobase db unlock --connection main

# --force erst verwenden, nachdem sicher feststeht, dass der ursprüngliche Migrationsprozess vollständig beendet ist
pnpm nocobase db unlock --connection main --force
```

> Führen Sie `db unlock --force` niemals aus, solange ein anderer Migrationsprozess noch aktiv ist – andernfalls könnten zwei Prozesse dieselbe Datenbank gleichzeitig verändern.

Um Migrationen in eigenen Skripten oder Tests programmatisch zu steuern, verwenden Sie `database.createMigrator(options)` (oder `createMigrator()`), um `latest()`, `upTo()`, `rollback()`, `repair()`, `history()`, `lock()` und `unlock()` aufzurufen, oder rufen Sie `validateMigrations()` auf, um Migrationsdateien ohne Datenbankverbindung statisch zu prüfen.

## Migrationen testen

### Geschlossener Up/Down-Test mit `describeMigration()`

`describeMigration(name, options)` aus `@nocobase/app-testing/server` führt auf einer isolierten Testdatenbank automatisch eine 5-stufige geschlossene Verifikation aus:

1. Führt alle vorausgehenden Migrationen aus, die vor `name` einsortiert sind.
2. Erfasst einen logischen Schema-Snapshot aller aktuellen physischen Tabellen und führt `before()` aus, um vorab vorhandene Testdaten einzufügen.
3. Führt die Zielmigration `name` aus, prüft die Übereinstimmung zwischen Metadaten und physischen Tabellen und führt die `up()`-Assertions aus.
4. Rollt die Migration automatisch zurück, prüft, ob der physische Schema-Snapshot exakt Schritt 2 entspricht, und führt die `down()`-Assertions aus.
5. Führt die Zielmigration erneut aus und wiederholt die `up()`-Assertions, um die Wiederholbarkeit zu bestätigen.

```ts
import path from 'node:path';
import { describeMigration } from '@nocobase/app-testing/server';
import { expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');

describeMigration('202612060001_add_order_currency', {
  sources: [{ packageName: 'my-app', directory: migrationsDir }],

  async before({ connection }) {
    await connection.query
      .insertInto('orders')
      .values({ orderNo: 'SO-001', amount: '120.00' })
      .execute();
  },

  async up({ connection, expectCollection }) {
    await expectCollection('orders').toHaveField('currency', {
      type: 'string',
      nullable: false,
      length: 16,
    });

    const row = await connection.query
      .selectFrom('orders')
      .select(['orderNo', 'currency'])
      .where('orderNo', '=', 'SO-001')
      .executeTakeFirst();
    expect(row?.currency).toBe('USD');
  },

  async down({ expectCollection }) {
    await expectCollection('orders').not.toHaveField('currency');
  },
});
```

Für Migrationen mit `irreversible: true` übergeben Sie `reversible: false`, um Rollback und erneute Ausführung zu überspringen. Um dieselbe geschlossene Verifikation manuell in einem eigenen Testfall auszulösen, rufen Sie `await verifyMigration(name, options)` auf.

### Komplexe Szenarien und Prüfung über mehrere Datenbanken

- Zum Testen von Multi-Batch-Rollbacks, Prüfsummenreparaturen oder Sperrkonkurrenz kombinieren Sie `createDatabaseTest()` und `expectCollection()` aus `@nocobase/app-testing/server` mit `validateMigrations()` und `database.createMigrator()` aus `@nocobase/db`.
- `expectCollection(name)` prüft physische Tabellenstrukturen über das logische Modell, abstrahiert Groß-/Kleinschreibungs- und Namensunterschiede zwischen Datenbanken und unterstützt `toExist()`, `toHaveField()`, `toHaveIndex()`, `toHaveForeignKey()` sowie negierte Assertions mit `.not`.
- Migrationstests laufen standardmäßig auf SQLite ohne externen Dienst; über Umgebungsvariablen führen Sie exakt dieselben Tests gegen PostgreSQL, MySQL oder andere Zieldatenbanken aus:

```bash
# Mit Standard-SQLite ausführen
pnpm test tests/database/migrations.test.ts

# Auf eine Zieldatenbank umschalten
NOCOBASE_TEST_DB_DIALECT=postgres pnpm test tests/database/migrations.test.ts
```

Weitere Test-Fixtures und Isolationsmodi finden Sie unter [Testen](../testing.md).

## Weiterführende Dokumentation

- Logische Collections, Feldtypen, Indizes und Relationen definieren: [Collections und Felder](collections.md)
- Erforderliche Stammdaten und optionale Beispieldaten idempotent initialisieren: [Seeds und Beispieldaten](seeds.md)
- Transaktionsgrenzen, eindeutige Constraints und Concurrency-Locks: [Transaktionen](transactions.md)
- Isolierte Datenbank-Testumgebungen und Multi-Dialekt-Tests: [Testen](../testing.md)
