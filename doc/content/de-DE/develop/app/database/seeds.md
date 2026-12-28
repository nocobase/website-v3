---
title: Seeds und Beispieldaten
metaDescription: "Erforderliche Basis-Seeds, Datenbank-Beispiel-Seeds und anwendungsweite Beispieldaten über sampleDataToken in NocoBase 3 schreiben, automatische Ausführung konfigurieren, db apply und db sample ausführen sowie Idempotenztests erstellen."
---

Anfangsdaten befüllen neu installierte Anwendungen mit Standard-Wertelisten, integrierten Rollen und Systemkonfigurationen oder laden bei Bedarf Beispieldatensätze in Entwicklungs- und Demo-Umgebungen. Sie sind nicht dafür zuständig, Tabellen anzulegen, Tabellen zu ändern oder das Schema bei Upgrades weiterzuentwickeln; diese Aufgaben gehören in [Datenbankmigrationen](migrations.md).

## Wahl zwischen Basis-Seeds und Beispieldaten

NocoBase 3 bietet drei Initialisierungsmechanismen, die sich nach dem Zweck der Daten und danach richten, ob Fach-Services erforderlich sind:

| Mechanismus | Ablageort | Ausführungszeitpunkt | Geeignete Anwendungsfälle |
| --- | --- | --- | --- |
| **Erforderlicher Basis-Seed** | `database/<conn>/seeds/`, `defineSeed({ name, run })` | Läuft automatisch bei `db apply` oder beim Anwendungsstart sowohl in Produktion als auch in der Entwicklung | Standarddatensätze, die für den regulären Systembetrieb unverzichtbar sind, etwa Status-Wertelisten, integrierte Berechtigungssätze und systemweite Standardeinstellungen |
| **Datenbank-Beispiel-Seed** | `database/<conn>/seeds/`, `defineSeed({ name, sample: true, run })` | Standardmäßig übersprungen; läuft nur bei aktiviertem `app.sampleData` oder beim Ausführen von `pnpm nocobase db sample` | Reine Demo-Datensätze auf Datenebene (fiktive Kunden, Bestellungen, Bestellpositionen) ohne Abhängigkeiten zu Fach-Services |
| **Beispieldaten auf Anwendungsebene** | Registriert über `sampleDataToken` in `register()` oder `boot()` eines Providers | Läuft, nachdem alle Provider bereit sind; ebenfalls ausgelöst durch `app.sampleData` oder `pnpm nocobase db sample` | Demo-Daten, die Aufrufe an Fach-Services erfordern, wie Benutzerverwaltung, Authentifizierung, Freigaben oder Dateien |

> **Schreiben Sie keine Demo-Daten mit Abhängigkeiten zu Fach-Services in `defineSeed()`**
>
> `defineSeed()` läuft in der frühen Startphase der Datenbank, wenn übergeordnete Fach-Provider noch nicht bereit sind, und `SeedContext.container` stellt nur zwei Infrastruktur-Tokens bereit (`idGeneratorToken` und `secretsServiceToken`); das Auflösen eines beliebigen Fach-Services wirft sofort einen Fehler. Registrieren Sie Demo-Konten mit Passwort-Hashes, Rollen-Scope-Zuweisungen oder Daten, die fachliche Orchestrierung erfordern, immer über `sampleDataToken`, und befüllen Sie interne Authentifizierungstabellen niemals manuell innerhalb von `defineSeed()`, um Services zu umgehen.

## Basis-Anfangsdaten schreiben (`defineSeed`)

### Verzeichnisstruktur und Kernkonventionen

Legen Sie Datenbank-Seeds im Verzeichnis `database/<connection>/seeds/` der jeweiligen verwalteten Verbindung ab, mit `main` als Standardverbindung:

```text
database/
├── tsconfig.json
└── main/
    ├── migrations/
    ├── seeds/
    │   ├── 202612010002_default_order_statuses.ts
    │   └── 202612040001_sample_orders.ts
    └── collections/
```

Beachten Sie vor dem Schreiben von Seeds vier Kernkonventionen:

- **Default-Export und exakte Namensübereinstimmung**: Jede Datei muss `export default defineSeed({ ... })` verwenden, `name` muss exakt mit dem Dateinamen ohne Dateiendung übereinstimmen, und `name`-Werte müssen über die Anwendung und alle Plugins auf derselben Verbindung global eindeutig sein. Legen Sie keine Hilfsmodule direkt auf der obersten Ebene von `seeds/` ab.
- **Erst Migrationen, dann nach Namen sortiert**: Auf derselben Verbindung laufen immer zuerst alle ausstehenden Migrationen; anschließend werden Seeds aus der Anwendung und den Plugins zusammengeführt und lexikografisch nach `name` ausgeführt – unabhängig von der Registrierungsreihenfolge der Plugins.
- **Nur anfügend, kein Rollback**: Veröffentlichte Seeds sollten weder vor Ort bearbeitet noch außer der Reihe eingefügt werden, und es existiert kein Rollback- oder `down()`-Mechanismus. Um Standarddaten zu ergänzen oder zu korrigieren, legen Sie eine neue Seed-Datei mit einem späteren Zeitstempel an.
- **Isolierte Transaktion pro Seed**: `transaction` steht standardmäßig auf `'auto'` und führt jeden Seed in einer eigenen Transaktion aus, sodass Schreibvorgänge und Verlaufseintrag gemeinsam committet oder zurückgerollt werden. Ein fehlschlagender Seed bricht nachfolgende Seeds sofort ab, und ein erneuter Lauf nach der Korrektur setzt an der Fehlerstelle fort. Setzen Sie `transaction: false` nur in Sonderfällen explizit (etwa bei sehr großen blockweisen Masseneinfügungen; in diesem Fall müssen Sie die Wiederholungssicherheit selbst gewährleisten).

### Wiederholbare, idempotente Daten schreiben

Verwechseln Sie „das System überspringt bereits ausgeführte Dateien anhand von `__nocobase_seeds`“ nicht mit idempotenter Schreiblogik. Selbst wenn die Verlaufstabelle zurückgesetzt wird oder Skripte erneut abgespielt werden, muss Seed-Code bei wiederholter Ausführung sicher bleiben.

Legen Sie zunächst in einer Migration einen Unique-Constraint auf dem natürlichen fachlichen Schlüssel jeder Tabelle an und wählen Sie dann die Schreibstrategie danach, ob Administratoren die Datensätze später in der Oberfläche bearbeiten dürfen:

- **Standarddatensätze, die Administratoren später bearbeiten dürfen** (etwa Statustitel oder Standardkategorien): Prüfen Sie vor dem Einfügen anhand des fachlichen Schlüssels und überspringen Sie vorhandene Einträge, um produktive Anpassungen nicht zu überschreiben.
- **Systemseitig vorgegebene integrierte Metadaten oder verknüpfte Berechtigungen**: Synchronisieren Sie anhand des eindeutigen fachlichen Schlüssels per `repository.upsertOne()`.

Beispiel für „Einfügen, falls nicht vorhanden“ (überspringt bestehende Datensätze):

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612010002_default_order_statuses',
  async run({ repository }) {
    const statuses = repository('orderStatuses');
    for (const values of [
      { code: 'draft', title: 'Entwurf' },
      { code: 'paid', title: 'Bezahlt' },
      { code: 'cancelled', title: 'Storniert' },
    ]) {
      if (await statuses.findOne({ filter: { code: values.code } })) continue;
      await statuses.createOne({ values });
    }
  },
});
```

Integrierte Datensätze synchronisieren und Relationen direkt mit `upsertOne()` schreiben, ohne Verknüpfungstabellen manuell zu pflegen:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612030001_default_roles',
  async run({ repository }) {
    await repository('roles').upsertOne({
      filter: { key: 'member' },
      create: {
        key: 'member',
        title: 'Mitglied',
        permissions: {
          connect: [{ key: 'orders:read' }, { key: 'orders:comment' }],
        },
      },
      update: { title: 'Mitglied' },
    });
  },
});
```

Daten, die über `context.repository()` geschrieben werden, lösen keine [Datenänderungsereignisse](events.md) aus – so bleibt das Ergebnis der Initialisierung frei von Seiteneffekten nicht gestarteter oder optionaler Fach-Listener.

### Fähigkeiten und Grenzen von `SeedContext`

Die einzigen optionalen Eigenschaften von `defineSeed()` sind `sample` (Standard `false`) und `transaction` (Standard `'auto'`, akzeptiert `true`, `false` oder `'auto'`). Der an `run(context)` übergebene `SeedContext` bietet folgende Fähigkeiten:

| Eigenschaft | Beschreibung |
| --- | --- |
| `repository(name)` | Empfohlener Standard. An die aktuelle Verbindung oder Transaktion gebunden; übernimmt automatisch Feldkodierung/-dekodierung, Zeitstempel und Relations-Schreibvorgänge, ohne Datenänderungsereignisse auszulösen |
| `query` | Low-Level-Abfragen und -Schreibvorgänge auf Zeilenebene; nur verwenden, wenn physische Tabellen ohne registrierte Collection bearbeitet werden |
| `connection` | Eingeschränkte Verbindungsinformationen (`name`, `driver`, `dialect`, `capabilities`, `client()`, `notifySchemaChange()`); stellt `collections` nicht bereit |
| `config` | Schreibgeschützter Snapshot der Anwendungskonfiguration, abrufbar über `config.get(key)` |
| `container` | Erlaubt ausschließlich `idGeneratorToken` (zum expliziten Erzeugen von Snowflake-Primärschlüsseln) und `secretsServiceToken`; das Auflösen von `databaseManagerToken` oder beliebigen Fach-Services wirft sofort einen Fehler |

`SeedContext` lässt `builder` bewusst aus. Wenn Zieltabellen, Spalten oder Unique-Constraints noch nicht existieren, erstellen Sie zuerst entsprechende [Datenbankmigrationen](migrations.md).

## Optionale Beispieldaten schreiben

### Datenbank-Beispiel-Seeds (`sample: true`)

Legen Sie fiktive Datensätze, die keine Fach-Services benötigen (Bestellungen, Kunden, Tickets usw.), im selben Verzeichnis `database/<connection>/seeds/` ab und setzen Sie `sample: true`:

```ts
import { defineSeed } from '@nocobase/db';

export default defineSeed({
  name: '202612040001_sample_orders',
  sample: true,
  async run({ repository }) {
    const orders = repository('orders');
    if (await orders.findOne({ filter: { orderNo: 'SO-DEMO-001' } })) return;

    await orders.createOne({
      values: {
        orderNo: 'SO-DEMO-001',
        amount: '199.00',
        currency: 'USD',
        status: 'draft',
        paid: false,
        createdAt: new Date(),
      },
    });
  },
});
```

### Beispieldaten auf Anwendungsebene (`sampleDataToken`)

Wenn Sie Demo-Konten anlegen, Rollen-Scopes zuweisen oder Fach-Services anderer Plugins aufrufen müssen, lösen Sie `sampleDataToken` aus `@nocobase/app-server/sample-data` auf und registrieren Aufgaben in der `register()`- oder `boot()`-Phase eines `ServiceProvider`:

```ts
import type { Application } from '@nocobase/app-server/application';
import { sampleDataToken } from '@nocobase/app-server/sample-data';
import { userManagementServiceToken } from '@nocobase/app-plugin-users/server';
import { ServiceProvider } from '@nocobase/service-provider';

export class SalesSampleDataProvider extends ServiceProvider<Application> {
  public override readonly name = 'sales-sample-data';

  public override async boot(): Promise<void> {
    const { container } = this.app;
    const sampleData = container.resolve(sampleDataToken);

    sampleData.register({
      name: 'sales/demo-users',
      packageName: 'my-app',
      run: async () => {
        const users = container.resolve(userManagementServiceToken);
        const existing = await users.list({ search: 'alice@example.com' });
        if (existing.items.some((u) => u.email === 'alice@example.com')) {
          return;
        }

        await users.create({
          name: 'Alice Chen',
          username: 'alice',
          email: 'alice@example.com',
          password: 'demo12345',
          roleScopes: { app: ['sales-engineer'] },
        });
      },
    });
  }
}
```

> `sampleData.register()` verbietet doppelte Namen innerhalb der Anwendung; versehen Sie `name` mit einem Modul- oder Paketpräfix (wie `sales/demo-users`).

### Wichtige Verhaltensweisen und Hinweise zu Beispieldaten

- **Standardmäßig deaktiviert ohne Verlaufseintrag**: `app.sampleData` ist standardmäßig ausgeschaltet, sodass sowohl `sample: true`-Seeds als auch `sampleDataToken`-Aufgaben übersprungen werden, ohne Einträge in `__nocobase_seeds` zu schreiben. Wenn Sie den Schalter später aktivieren oder `pnpm nocobase db sample` ausführen, laufen sie automatisch.
- **Ausführungszeitpunkt und Deduplizierung**: Beispieldaten-Aufgaben auf Anwendungsebene laufen, nachdem alle Provider `ready()` abgeschlossen haben – zu diesem Zeitpunkt stehen alle erforderlichen Basis-Seeds (einschließlich Rollen und Berechtigungssätzen) sowie alle Fach-Services bereit. Nach erfolgreicher Ausführung wird jeder Eintrag in der Tabelle `__nocobase_seeds` der Standardverbindung als `sample-data:<name>` protokolliert und bei künftigen Starts automatisch übersprungen.
- **Isolierte Fehler pro Eintrag**: Aufgaben auf Anwendungsebene laufen isoliert nacheinander; wirft ein Eintrag einen Fehler, wird lediglich ein Fehler protokolliert und kein Verlaufseintrag geschrieben, ohne den Anwendungsstart abzubrechen oder andere Aufgaben zu blockieren. Führen Sie nach der Behebung einfach `pnpm nocobase db sample` erneut aus.
- **Voraussetzung `seeds.autoRun` auf der Standardverbindung beachten**: Das System bindet das Verlaufsregister für `sampleDataToken` nur dann, wenn die Standardverbindung die automatische Seed-Ausführung zulässt (`seeds.autoRun: true`, der Standardwert). Das Setzen von `database.connections.main.seeds.autoRun` auf `false` verhindert die Ausführung von Beispieldaten auf Anwendungsebene sowohl beim Start als auch bei `db sample`.

## CLI-Befehle und Konfiguration

### Häufige CLI-Befehle

```bash
# Vorschau und Ausführung von Migrationen sowie erforderlichen Seeds (Beispieldaten laufen standardmäßig nicht mit)
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main

# Entwicklungsserver starten und alle ausstehenden Beispieldaten gemeinsam laden (sowohl sample: true als auch sampleDataToken)
APP_SAMPLE_DATA=true pnpm dev

# Alle ausstehenden Beispieldaten nachträglich in einer bestehenden Entwicklungsdatenbank ausführen (nur Quell-Entwicklungsumgebung)
pnpm nocobase db sample
pnpm nocobase db sample --all

# Verlaufsprüfsummen angleichen, wenn Abweichungen nur auf Formatierung oder Kommentaren beruhen (ohne Code erneut auszuführen)
pnpm nocobase db repair --dry-run
pnpm nocobase db repair
```

So gehen die einzelnen Datenbankbefehle mit Seeds und Beispieldaten um:

| Befehl | Verhalten bei erforderlichen Seeds und Beispieldaten |
| --- | --- |
| `pnpm nocobase db apply` | Führt auf jeder ausgewählten Verbindung nach den Migrationen alle ausstehenden erforderlichen Seeds aus (unterstützt `--dry-run`). Überspringt `sample: true` standardmäßig; mit `APP_SAMPLE_DATA=true` laufen auch `sample: true`-Datenbank-Seeds, jedoch startet der Befehl nicht die Anwendung und führt `sampleDataToken` nicht aus |
| `pnpm nocobase db sample` | **Nur in der Quell-Entwicklungsumgebung** (die Ausführung in einem gebauten `dist/`-Deployment-Verzeichnis schlägt mit `DEVELOPMENT_ONLY` fehl). Ignoriert `app.sampleData`, überspringt reguläre erforderliche Seeds, führt ausstehende `sample: true`-Datenbank-Seeds auf den gewählten Verbindungen aus und initialisiert anschließend die Anwendung im Hintergrund (ohne auf einem HTTP-Port zu lauschen), um `sampleDataToken`-Aufgaben auszuführen; unterstützt `--connection <name>` und `--all` |
| `pnpm nocobase db rollback` / `redo` | `rollback` rollt Seeds weder zurück noch führt es sie erneut aus; `redo` führt Migrationen erneut aus und anschließend noch nicht protokollierte ausstehende Seeds |
| `pnpm nocobase db repair` | Gleicht die Verlaufsprüfsummen ausgeführter Datei-Seeds an die aktuellen Quelldateien an, ohne Code erneut auszuführen; betrifft keine Verlaufseinträge von `sampleDataToken` |
| `pnpm nocobase db reset` | Löscht verwaltete Tabellenstrukturen (einschließlich `__nocobase_seeds`) und führt alle Migrationen sowie erforderlichen Seeds neu aus; führt zusätzlich `sample: true`-Seeds aus, sofern `app.sampleData` aktiviert ist |
| `pnpm nocobase db unlock` | Prüft und löst sowohl Migrationssperren als auch Seed-Sperren auf den gewählten Verbindungen (erfordert `--force` für aktive Sperren) |

### Anwendungskonfiguration

Konfigurieren Sie Seeds pro Verbindung unter `database.connections.<name>.seeds` in `config.yml` (oder `server/config/database.ts`) und steuern Sie den Schalter für Beispieldaten über `app.sampleData` oder die Umgebungsvariable `APP_SAMPLE_DATA=true` (in Produktivumgebungen immer deaktiviert lassen):

```yaml
# config.yml
app:
  # Nur in Entwicklungs- oder Demo-Umgebungen aktivieren; in Produktion deaktiviert lassen
  sampleData: false

database:
  connections:
    main:
      seeds:
        autoRun: true
        onChecksumMismatch: error
    analytics:
      seeds:
        autoRun: false
        tableName: __analytics_seeds
        lockTableName: __analytics_seed_lock
```

Häufige Konfigurationsoptionen:

| Option | Standardwert | Beschreibung |
| --- | --- | --- |
| `autoRun` | `true` für die Standardverbindung, `false` für andere | Ob Seeds für diese Verbindung beim Anwendungsstart automatisch laufen sollen |
| `directory` | `database/<connection>/seeds` | Benutzerdefinierter Seed-Pfad (relativ zum Anwendungsstammverzeichnis); schließt sich mit `sources` aus |
| `sources` | Nicht gesetzt | Deklariert mehrere Seed-Quellen explizit; schließt sich mit `directory` aus |
| `onChecksumMismatch` | `'warn'` | Richtlinie bei geänderter Quell-Prüfsumme eines ausgeführten Seeds (`'warn'` oder `'error'`) |
| `tableName` | `'__nocobase_seeds'` | Benutzerdefinierter Name der Seed-Verlaufstabelle |
| `lockTableName` | `'__nocobase_seed_lock'` | Benutzerdefinierter Name der Tabelle für Seed-Sperren |
| `packageName` | `name` aus der `package.json` der Anwendung | Quellpaketname, der in der Verlaufstabelle protokolliert wird |
| `extensions` | `['.js', '.mjs', '.cjs', '.ts']` | Zulässige Dateiendungen beim Laden |

> Anders als bei Migrationen dürfen Verlaufseinträge derzeit deaktivierter Plugins in der Seed-Verlaufstabelle verbleiben (was das Ein- und Ausschalten von Plugins erleichtert); daher gibt es keine Option `onMissingSource`. Ist jedoch `directory` oder `sources` explizit konfiguriert und das Zielverzeichnis existiert nicht, schlägt die Startplanung sofort fehl.

## Ausführungsdetails und Tests

### Verlaufstabelle, Prüfsummen und Nebenläufigkeitssperren

- **Eigene Verlaufstabelle**: Seeds protokollieren standardmäßig Quellpaketname, Name, Prüfsumme und Ausführungszeitpunkt in `__nocobase_seeds`; Datei-Seeds speichern ihren Dateinamen ohne Endung, während Beispieldaten-Aufgaben auf Anwendungsebene `sample-data:<name>` protokollieren. Da Seeds keine Batch-Rollbacks unterstützen, gibt es kein `batch`-Konzept wie bei Migrationen.
- **Prüfsummen und Nebenläufigkeitssperren**: Die Artefaktprüfung per `.manifest.json` für Datei-Seeds, die Behandlung über `onChecksumMismatch`, `db repair` sowie der Schutz vor paralleler Ausführung über `__nocobase_seed_lock` funktionieren identisch zu [Datenbankmigrationen](migrations.md).
- **Programmatische API**: In eigenen Skripten oder Tests können Sie über `database.createSeeder(options)` (oder `createSeeder()`) die Methoden `run()`, `runSamples()`, `history()`, `repair()`, `lock()` und `unlock()` aufrufen oder per `validateSeeds()` Seed-Exporte und Namensgebung ohne Datenbankverbindung statisch validieren.

### Tests schreiben

Nutzen Sie `createDatabaseTest()` aus `@nocobase/app-testing/server`, um vier Kerneigenschaften abzusichern: statische Dateigültigkeit, standardmäßiges Überspringen von `sample: true`, echte Schreib-Idempotenz ohne Überschreiben von Benutzeranpassungen beim erneuten Lauf gegen eine leere Verlaufstabelle sowie bedarfsweise Ausführung von `runSamples()`:

```ts
import path from 'node:path';
import { createDatabaseTest } from '@nocobase/app-testing/server';
import { validateSeeds } from '@nocobase/db';
import { describe, expect } from 'vitest';

const migrationsDir = path.resolve('database/main/migrations');
const seedsDir = path.resolve('database/main/seeds');

const test = createDatabaseTest({
  migrations: [{ packageName: 'my-app', directory: migrationsDir }],
});

describe('Bestell-Seeds', () => {
  test('validiert Seed-Dateien statisch', async () => {
    const loaded = await validateSeeds({
      directory: seedsDir,
      packageName: 'my-app',
    });
    expect(loaded.length).toBeGreaterThan(0);
  });

  test('schreibt Standardwerte einmalig und bleibt ohne Verlauf idempotent', async ({
    database,
    connection,
  }) => {
    const seeder = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      sample: { enabled: false },
    });

    // 1. Erster Lauf: führt nur erforderliche Seeds aus und überspringt sample: true
    const first = await seeder.run();
    expect(first.executed).toContain('202612010002_default_order_statuses');
    expect(first.skippedSamples).toContain('202612040001_sample_orders');

    // Simuliert, dass ein Administrator den Statustitel in der Oberfläche anpasst
    await connection
      .repository('orderStatuses')
      .updateOne({ filter: { code: 'draft' }, values: { title: 'Im Entwurf' } });

    // 2. Erneuter Lauf mit frischer Verlaufstabelle: bestätigt idempotente Schreiblogik und Erhalt eigener Anpassungen
    const replay = database.createSeeder({
      directory: seedsDir,
      packageName: 'my-app',
      tableName: '__seed_replay_check',
      sample: { enabled: false },
    });
    await replay.run();

    const draft = await connection
      .repository('orderStatuses')
      .findOne({ filter: { code: 'draft' } });
    expect(draft?.title).toBe('Im Entwurf');

    // 3. Beispiel-Seeds gezielt ausführen
    const samples = await seeder.runSamples();
    expect(samples.executed).toContain('202612040001_sample_orders');
  });
});
```

Um `sampleDataToken`-Aufgaben mit Abhängigkeiten zu Fach-Services End-to-End zu testen, starten Sie über `createAppTest({ createServer, config: { app: { sampleData: true } } })` aus `@nocobase/app-testing/server` eine isolierte Testanwendung und prüfen anschließend sowohl die Fachdatensätze über den Service als auch den Verlaufseintrag `sample-data:<name>` über `seeder.history()`.

Führen Sie dieselbe Testsuite gegen verschiedene Datenbanken aus, indem Sie `NOCOBASE_TEST_DB_DIALECT=postgres pnpm test ...` setzen. Weitere Test-Hilfsmittel finden Sie unter [Testen](../testing.md).

## Weiterführende Dokumentation

- Schema-Änderungen, Prüfsummen und Migrations-Locks verwalten: [Datenbankmigrationen](migrations.md)
- Logische Collections, Felder und Relationen für Seed-Skripte definieren: [Collections und Felder](collections.md)
- Idempotente Lese- und Schreibvorgänge über die Repository-API: [Lesen und Schreiben mit Repository](repositories.md)
- Isolierte Testumgebungen und Aufbau von Anwendungstests: [Testen](../testing.md)
