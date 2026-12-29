---
title: Datenbank-Erweiterungen
metaDescription: "Deklarieren Sie Migrationen und Seeds für Standard- und benannte Verbindungen in NocoBase-3-Plugins über defineServerPlugin – mit globaler Namenssortierung, Unveränderlichkeit, describeMigration-Tests, Repository-Freigabe und nocobase-db-manifests-Paketierung."
---

Plugins steuern Datenbank-Migrationen und Seeds über `defineServerPlugin({ baseDir, database })` bei; die Host-Anwendung wendet sie beim Start oder über `pnpm nocobase db apply` an. Grundlegende APIs zu Datenmodellierung, Queries, Migrationen und Seeding sind unter [Collections und Felder](../../app/database/collections.md), [Datenbank-Migrationen](../../app/database/migrations.md), [Seeds und Beispieldaten](../../app/database/seeds.md) sowie [Repositories](../../app/database/repositories.md) beschrieben. Diese Anleitung konzentriert sich auf **plugin-spezifische Deklarationen, Multi-Verbindungs-Zielsteuerung, Prüfsummen-Manifeste sowie Upgrade- und Deinstallationsgrenzen**.

## Datenbankressourcen über `defineServerPlugin` deklarieren

### Standardverbindung und benannte `connections`

Das Erstellen des Grundgerüsts mit `--with database` erzeugt `database/migrations/`, `database/seeds/` (inaktive `.ts.example`-Entwürfe bis zur Umbenennung in `.ts`) sowie das Manifest-Build-Skript. Plugin-Verzeichnisse lassen den `main/`-Unterordner der Anwendung weg und deklarieren die Pfade in `server/plugin.ts`:

```ts
// server/plugin.ts
import path from 'node:path';
import {
  defineServerPlugin,
  type AppServerPlugin,
} from '@nocobase/app-server/plugins';

const plugin: AppServerPlugin = defineServerPlugin({
  packageName: '@nocobase/app-plugin-notice-data',
  baseDir: path.resolve(import.meta.dirname, '..'),
  database: {
    // Top-Level-Migrationen/-Seeds zielen auf die Standardverbindung der Anwendung (database.default, nicht zwingend "main")
    migrations: './database/migrations',
    seeds: './database/seeds',
    // Benannte App-Verbindungen adressieren, wenn ein Plugin an sekundären Verbindungen teilnimmt:
    // connections: { analytics: { migrations: './database/analytics/migrations' } },
  },
});

export default plugin;
```

- Top-Level-`migrations` und -`seeds` zielen stets auf `database.default`; lassen Sie `seeds` weg, wenn keine initialen Datensätze benötigt werden.
- Verwenden Sie `database.connections`, um benannte Verbindungen der Anwendung anzusprechen (leere Einträge verweisen standardmäßig auf `database/<connection>/{migrations,seeds}` relativ zu `baseDir`).

### `baseDir`-Auflösung zwischen Quellcode und Build

`baseDir` muss ein absoluter Pfad sein, und Ressourcenpfade müssen mit `./` beginnen, ohne übergeordnete Verzeichnisse zu durchlaufen:
- Im Quellcode (`server/plugin.ts`) löst `baseDir` zum Plugin-Stammverzeichnis (`database/migrations/`, `database/seeds/`) auf.
- In der kompilierten Ausgabe (`dist/server/plugin.js`) löst `baseDir` zu `dist/` (`dist/database/migrations/`, `dist/database/seeds/`) auf – **ohne Fallback** zwischen Quell- und kompilierten Kopien.

Das Vorhandensein von Verzeichnissen, die Plugin-Deklaration, die Anwendungsregistrierung (`server/plugins.ts`) und die Ausführung der Tasks (`db apply`) sind getrennte Schritte; das Deklarieren von Datenbankressourcen öffnet niemals automatisch CRUD-Routen oder Menüs.

## Unveränderliche Migrationen und deterministische Seeds schreiben

### Plugin-übergreifende Reihenfolge und Unveränderlichkeit

```ts
// database/migrations/202611040020_notice_data_create_categories.ts
import { defineMigration, type MigrationDefinition } from '@nocobase/db';

const migration: MigrationDefinition = defineMigration({
  name: '202611040020_notice_data_create_categories',
  async up({ builder }) {
    await builder.createCollection('noticeCategories', (c) => {
      c.string('code', { length: 32 }).primary().notNull();
      c.string('title', { length: 100 }).notNull();
    });
  },
  async down({ builder }) {
    await builder.dropCollection('noticeCategories');
  },
});

export default migration;
```

Befolgen Sie drei strikte Regeln für Plugin-Migrationen:

- **Global eindeutige Namen und globale Sortierung**: Tasks aus der Anwendung und aus jedem Plugin derselben Verbindung werden zusammengeführt und **global nach `name` sortiert** (`packageName` dient nur der Herkunftsangabe und beeinflusst weder Reihenfolge noch Identität). Stimmen Sie Dateinamen und exportierten `name` exakt aufeinander ab, mit Zeitstempel und Plugin-Kennung als Präfix.
- **Gemergte oder veröffentlichte Migrationen sind unveränderlich**: Prüfsummen hashen den Quelltext (SHA-256). Sobald eine Datei gemergt oder in einem Release (einschließlich Beta) ausgeliefert wurde, bearbeiten Sie sie niemals nachträglich – selbst Umformatierungen oder Kommentaränderungen verändern die Prüfsumme. Fügen Sie stattdessen immer eine neue Migration hinzu.
- **Migrationen eigenständig halten**: Importieren Sie niemals veränderliche Live-Schemadefinitionen in historische Migrationen; verwenden Sie `CollectionBuilder` oder umschließen Sie natives DDL mit `connection.notifySchemaChange()`.

### Erforderliche Seeds vs. optionale Beispieldaten (`sample` / `sampleDataToken`)

- **Erforderliche Seeds**: Nehmen Sie nur stabile initiale Datensätze auf, die das Plugin zum Betrieb benötigt, mit festen IDs und idempotenter Wiederholungslogik, die niemals Änderungen von Administratoren überschreibt. Erstellen Sie Schemata niemals und säen Sie Datensätze niemals wiederholt in `ServiceProvider`-Boot-Hooks.
- **Optionale Beispieldaten**: Legen Sie Demonstrationsdaten in separaten `sample: true`-Seeds ab, gesteuert über die Ersteinrichtung und `app.sampleData`. Muss die Generierung von Beispieldaten Services anderer Plugins aufrufen, registrieren Sie während `ServiceProvider.boot()` einen mit dem Plugin-Namespace versehenen Generator auf `sampleDataToken`.

## Abfragen im Server-Code und Freigabe von Repositories über HTTP

- **Server-Abfragen**: Lösen Sie `databaseManagerToken` (`@nocobase/db`) auf und nutzen Sie `database.repository<T>(collection, connection?)` für logische Collection-Metadaten und Tabellenpräfixe (`database.query()` umgeht Collection-Metadaten).
- **HTTP-Freigabe (`defineRepositoryApiRoutes`)**: Stellt freigegebene Aktionen unter `POST /api/{name}/{action}` mit zwei wesentlichen Grenzen bereit:
  - Der Freigabename `name` muss ein Collection-Segment in camelCase sein (`/^[a-z][a-zA-Z0-9]*$/`), **niemals** der Plugin-Namespace.
  - `defineRepositoryApiRoutes()` **installiert weder Authentifizierung noch Autorisierung**: Hängen Sie `authenticationToken` sowie serverseitige Richtlinien (`buildRepositoryPolicy()` oder `authz.database.authorizeRepository`) explizit an; ausgelassene Policy-Knoten verweigern den Zugriff standardmäßig, und begrenzen Sie `findMany.maxLimit` stets explizit.

## Installation, Upgrades und Manifest-Auslieferung testen

### Testen mit `describeMigration` und `createDatabaseTest`

Testen Sie Migrationen unter `tests/database/` mit `@nocobase/app-testing/server` gegen eine echte Datenbank:

```ts
import { fileURLToPath } from 'node:url';
import { describeMigration } from '@nocobase/app-testing/server';
import metadata from '../../package.json' with { type: 'json' };

describeMigration('202611040020_notice_data_create_categories', {
  sources: [
    {
      packageName: metadata.name,
      directory: fileURLToPath(
        new URL('../../database/migrations/', import.meta.url),
      ),
    },
  ],
  up: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').toHaveField('code', {
      type: 'string',
      nullable: false,
      length: 32,
    });
  },
  down: async ({ expectCollection }) => {
    await expectCollection('noticeCategories').not.toExist();
  },
});
```

`describeMigration()` wendet vorausgesetzte Migrationen an, führt `up()` aus, prüft die Konsistenz von physischem und logischem Schema, rollt `down()` zurück und wendet erneut an. Nehmen Sie die Migrationsverzeichnisse vorausgesetzter Plugins in `sources` auf, wenn Sie deren Collections referenzieren. Verwenden Sie `createDatabaseTest()` aus demselben Einstiegspunkt für Seed-, Repository- und HTTP-Integrationstests.

### `nocobase-db-manifests`, Paketierung und Deinstallationsgrenzen

- **`nocobase-db-manifests` im Plugin-Build beibehalten**: Nach der TypeScript-Kompilierung kennzeichnet `nocobase-db-manifests` jeden kompilierten Task und erzeugt `.manifest.json` (`sourceChecksum` und `artifactChecksum`), sodass Quell- und kompilierte Tasks dieselbe Identität teilen. Bearbeiten Sie Manifeste niemals manuell; fehlende oder abweichende Manifeste lassen das Laden ohne Rückgriff auf Quelldateien fehlschlagen.
- **Tarball-Grenzen**: Liefern Sie `dist/database/` samt zugehöriger `.manifest.json`-Dateien aus und halten Sie das rohe `database/`-Quellverzeichnis aus veröffentlichten Tarballs fern, damit es die kompilierte Ausgabe nicht überlagert.
- **Deinstallieren löscht niemals Tabellen**: `plugin unregister` und `remove` bewahren Schema und Daten; `db rollback` setzt anwendungsweite Batches über alle Plugins hinweg zurück und ist kein Plugin-Deinstallationsbefehl.

## Weiterführende Dokumentation

- Zentrale Datenbank-Anleitungen: [Collections und Felder](../../app/database/collections.md), [Datenbankmigrationen](../../app/database/migrations.md), [Seeds und Beispieldaten](../../app/database/seeds.md), [Lesen und Schreiben mit Repository](../../app/database/repositories.md)
- Server-Plugin-Einstiegspunkt und Routenautorisierung: [Server-Erweiterungen](server.md)
- Struktur, Tests und Veröffentlichung: [Plugin-Struktur](../start/plugin-structure.md), [Testen](../delivery/testing.md), [Build und Veröffentlichung](../delivery/build-and-publish.md)
