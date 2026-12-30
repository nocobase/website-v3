---
title: Externe Datenbanken anbinden
metaDescription: "Mehrere Datenbankverbindungen konfigurieren und bestehende externe Datenbanken in NocoBase 3 anbinden: die Modi managed und external vergleichen, benannte Verbindungen über config.yml und connectionEnvironment() hinzufügen, Metadaten und Namenszuordnungen für externe Datenbanken pflegen sowie Verbindungen in Services und HTTP-Routen explizit auswählen."
---

Eine einzelne NocoBase-3-Anwendung kann sich gleichzeitig mit mehreren Datenbanken verbinden: Sie können zusätzliche verwaltete Datenbanken einbinden, deren Schemas der Anwendung gehören (`managed`), oder bestehende Datenbanken anbinden, deren Schemas von externen Systemen wie einem CRM oder ERP gepflegt werden (`external`). Verbindungsnamen werden lediglich auf `database/<connection>/`-Verzeichnisse abgebildet, um Datenbankaufgaben und Collections zu organisieren; sie sind keine Fachmodulnamen und keine Mandanten-Isolationsregeln.

## Zwei Verbindungsmodi: `managed` und `external`

Jede Verbindung deklariert die Zuständigkeit für das Schema über `schemaManagement`:

| Modus | Schema-Eigentum | Verhalten zur Laufzeit und in der CLI |
| --- | --- | --- |
| `managed` (Standard) | Gehört dieser Anwendung | Pflegt Migrationen und Seeds unter `database/<connection>/migrations/` und `seeds/`. Pro physischer Datenbank bzw. physischem Schema darf nur eine verwaltete Verbindung existieren; doppelte Ziele werden abgewiesen |
| `external` | Gehört einem externen System | Das Framework liest bestehende physische Tabellenstrukturen und überlagert sie mit manuell gepflegten Metadaten aus `database/<connection>/metadata/`. Beim Start und bei `db apply --all` wird die Verbindung automatisch übersprungen; das explizite Ausführen von Migrationen, Seeds oder Builder-DDL wirft einen Fehler |

> [!IMPORTANT] `external` ist kein Schreibschutzschalter
> `schemaManagement: 'external'` verhindert ausschließlich, dass die Anwendung physische Tabellenstrukturen ändert (DDL); Schreibvorgänge auf Daten werden dadurch nicht blockiert. Um reinen Lesezugriff auf eine externe Datenbank durchzusetzen, beschränken Sie sowohl die Privilegien des Datenbankkontos (nur `SELECT` gewähren) als auch die Berechtigungsrichtlinien und freigegebenen API-Operationen der Anwendung.

## Benannte Verbindungen hinzufügen

Verbindungsnamen dürfen nur Buchstaben, Ziffern, Unterstriche oder Bindestriche enthalten (zum Beispiel `analytics` oder `externalCrm`).

### 1. Verbindungen in `config.yml` deklarieren

Deklarieren Sie zusätzliche Verbindungen direkt unter `database.connections` in `config.yml` (der zugehörige Datenbanktreiber muss bereits in den Produktions-`dependencies` der Anwendung installiert sein; siehe [Datenbankverbindungen und Dialekte](connections-and-dialects.md)):

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
      schemaManagement: managed

    # Szenario A: Zusätzliche von dieser Anwendung verwaltete Datenbank (z. B. analytics)
    analytics:
      dialect: postgres
      host: analytics-db.example.com
      port: 5432
      database: app_analytics
      username: analytics_user
      # Passwort über Umgebungsvariable DB_ANALYTICS_PASSWORD injiziert
      schemaManagement: managed
      migrations:
        autoRun: false
      seeds:
        autoRun: false

    # Szenario B: Bestehende Datenbank, deren Schema von einem externen System gepflegt wird
    externalCrm:
      dialect: postgres
      host: crm-db.example.com
      port: 5432
      database: legacy_crm
      username: crm_reader
      # Passwort über Umgebungsvariable DB_EXTERNAL_CRM_PASSWORD injiziert
      schemaManagement: external
      naming:
        underscored: true
        tablePrefix: crm_
```

### 2. Eigene Umgebungsvariablen in `server/config/database.ts` binden (bei Bedarf)

Der Standardaufruf `connectionEnvironment('main')` bindet `DB_*`-Umgebungsvariablen ausschließlich an `main`. Wenn Sie eigene Umgebungsvariablen-Präfixe für zusätzliche Verbindungen (wie `DB_ANALYTICS_*` oder `DB_EXTERNAL_CRM_*`) oder Standardwerte auf Code-Ebene benötigen, bearbeiten Sie `server/config/database.ts`:

```ts
import {
  connectionEnvironment,
  defineAppDatabaseConfig,
} from '@nocobase/app-server/database';

export default defineAppDatabaseConfig(
  ({ paths }) => ({
    default: 'main',
    connections: {
      main: {
        dialect: 'sqlite',
        filename: paths.storage('database.sqlite'),
        schemaManagement: 'managed',
      },
    },
  }),
  {
    env: {
      ...connectionEnvironment('main'),
      ...connectionEnvironment('analytics', 'DB_ANALYTICS'),
      ...connectionEnvironment('externalCrm', 'DB_EXTERNAL_CRM'),
    },
  },
);
```

Beachten Sie bei der Konfiguration mehrerer Verbindungen drei Grundregeln:

- **Ändern Sie `database.default` nicht, nur um eine andere Datenbank abzufragen**: Plugin-Migrationen, integrierte Tabellen sowie Standard-Lese- und -Schreibzugriffe ohne expliziten Verbindungsnamen folgen alle `database.default`.
- **Zwei `managed`-Verbindungen dürfen niemals auf dieselbe physische Datenbank bzw. dasselbe Schema zeigen**: Hostname-Aliase, Symlinks oder geänderte Namen der Migrationsverlaufstabelle isolieren das Collection-Eigentum nicht. Für `external`-Verbindungen gilt diese Prüfung nicht.
- **Konfiguration nach Änderungen validieren**: Führen Sie `pnpm nocobase config check` aus, um Treiberabhängigkeiten und Erreichbarkeit für alle neu hinzugefügten Verbindungen zu prüfen.

## Szenario 1: Bestehende externe Datenbank anbinden (`external`)

Angenommen, die externe CRM-Datenbank enthält bereits zwei physische Tabellen:

- `crm_customers`: `id`, `display_name`, `email`
- `crm_orders`: `id`, `order_no`, `customer_id` (verweist auf `crm_customers.id`)

Schließen Sie die Integration in drei Schritten ab:

### Schritt 1: Namenszuordnung konfigurieren (`naming`)

Durch `naming: { underscored: true, tablePrefix: 'crm_' }` auf `externalCrm` wird die physische Tabelle `crm_orders` automatisch auf die logische Collection `orders` und die physische Spalte `customer_id` auf das logische Feld `customerId` abgebildet. Nachfolgende Metadatendateien und Repository-Abfragen nutzen diese logischen Namen durchgängig.

### Schritt 2: Manuelle Metadaten verfassen (`metadata/`)

Zur Laufzeit liest die Anwendung standardmäßig `database/<connection>/metadata/<logical-collection>.json`, um Titel, Beschreibungen und logische Relationen zu ergänzen, die in der physischen Datenbank fehlen (über `metadataStore` auf Verbindungsebene lässt sich der Pfad anpassen, solange er nicht auf das generierte Verzeichnis `collections/` zeigt). Metadatendateien **beschreiben ausschließlich bestehende Strukturen und erstellen niemals Tabellen, Spalten oder Fremdschlüssel**; committen Sie sie in Git.

Erstellen Sie `database/externalCrm/metadata/customers.json`:

```json
{
  "version": 1,
  "name": "customers",
  "title": "CRM-Kunden",
  "fields": {
    "displayName": { "title": "Kundenname" },
    "email": { "title": "E-Mail-Adresse" }
  }
}
```

Erstellen Sie `database/externalCrm/metadata/orders.json` (`foreignKey` und `targetKey` nutzen die zugeordneten logischen Feldnamen):

```json
{
  "version": 1,
  "name": "orders",
  "title": "CRM-Bestellungen",
  "fields": {
    "orderNo": { "title": "Bestellnummer" }
  },
  "relations": {
    "customer": {
      "type": "belongsTo",
      "target": "customers",
      "foreignKey": "customerId",
      "targetKey": "id",
      "title": "Kunde"
    }
  }
}
```

### Schritt 3: Collection-Ansichten generieren und nach externen Schemaänderungen aktualisieren

```bash
pnpm nocobase collections generate --connection externalCrm
pnpm nocobase collections generate --connection externalCrm --check
```

Dieser Befehl führt die physische Struktur der externen Datenbank mit Ihren manuell gepflegten Metadaten zusammen und schreibt das Ergebnis nach `database/externalCrm/collections/` (bearbeiten Sie die generierten Dateien unter `collections/` nicht manuell).

> [!TIP] Synchronisierung nach Tabellenänderungen im externen System
> Wenn das externe System Tabellen oder Spalten hinzufügt oder entfernt, aktualisieren Sie bei Bedarf `database/externalCrm/metadata/*.json`, führen Sie `pnpm nocobase collections generate --connection externalCrm` erneut aus und starten Sie die laufende Anwendung neu, um die In-Memory-Caches zu aktualisieren. Fehlende Spalten müssen von den Betreibern des externen Systems ergänzt werden; legen Sie keine Anwendungsmigrationen auf einer `external`-Verbindung an.

## Szenario 2: Zusätzliche Anwendungsdatenbank verwalten (`managed`)

Legen Sie für zusätzliche von dieser Anwendung verwaltete Datenbanken (wie `analytics`) ein eigenes Verzeichnis passend zum Verbindungsnamen an:

```text
database/
├── main/
│   ├── migrations/
│   └── seeds/
└── analytics/
    ├── migrations/
    └── seeds/
```

Die Verzeichnisnamen müssen mit den konfigurierten Verbindungsnamen übereinstimmen; Verbindungen ohne Aufgaben benötigen kein leeres Verzeichnis. Migrationen und Seeds nutzen exakt dieselbe Syntax wie bei der Hauptdatenbank (siehe [Datenbankmigrationen](migrations.md) und [Seeds und Beispieldaten](seeds.md)); geben Sie bei CLI-Befehlen die Zielverbindung über `--connection` an:

```bash
# Migrationen und Seeds nur für analytics in der Vorschau prüfen und anwenden (ohne Auswirkung auf main)
pnpm nocobase db apply --connection analytics --dry-run
pnpm nocobase db apply --connection analytics

# Generierte Collection-Ansicht für diese Verbindung prüfen
pnpm nocobase collections generate --connection analytics --check

# Alle verwalteten Verbindungen der Reihe nach anwenden (Standardverbindung zuerst, danach aufsteigend nach Name; überspringt externe Verbindungen automatisch und stoppt beim ersten Fehler)
pnpm nocobase db apply --all
```

Beim Anwendungsstart führt die Standardverbindung (`main`) Migrationen und Seeds standardmäßig automatisch aus, während andere Verbindungen standardmäßig auf `autoRun: false` stehen. Ein manuelles `db apply` ignoriert `autoRun`.

## Verbindungen im Fachcode und in APIs explizit auswählen

### Abfragen im Server-Code

Lösen Sie `databaseManagerToken` aus dem Anwendungscontainer auf, wählen Sie die Verbindung explizit über `db.connection('<connection>')` (oder die Kurzform `db.repository('orders', 'externalCrm')`) und binden Sie die Berechtigungsrichtlinie `RepositoryPolicy` der Anfrage:

```ts
import { databaseManagerToken, type RepositoryPolicy } from '@nocobase/db';
import type { Application } from '@nocobase/app-server/application';

export async function listCrmOrders(
  app: Application,
  policy: RepositoryPolicy,
) {
  const db = app.container.resolve(databaseManagerToken);

  return db
    .connection('externalCrm')
    .repository('orders')
    .withPolicy(policy)
    .findMany({
      select: (s) =>
        s
          .fields('id', 'orderNo')
          .include('customer', (c) => c.fields('id', 'displayName')),
      sort: (s) => [s.field('id').asc()],
      limit: 20,
    });
}
```

- **Verbindungsnamen immer explizit übergeben**: Wird er weggelassen, fällt der Zugriff auf `database.default` zurück – bei identischen Tabellennamen in zwei Datenbanken fragt der Code dann leicht die falsche Datenbank ab. Instanziieren Sie innerhalb eines Request-Handlers niemals einen temporären `DatabaseManager` oder Verbindungspool.
- **Berechtigungsprüfungen für Relationen**: `include('customer', ...)` gewährt nicht automatisch Lesezugriff auf die verknüpfte Collection; die übergebene `policy` muss sowohl die Bestellfelder als auch die eingebundenen Kundenfelder autorisieren (siehe [Lesen und Schreiben mit Repository](repositories.md)).

### Externe Verbindung gezielt über HTTP-APIs bereitstellen

Das Hinzufügen einer Verbindung oder Metadatendatei stellt niemals automatisch HTTP-Endpunkte bereit. Um standardisierte Abfrage-Endpunkte bereitzustellen, deklarieren Sie mit `defineRepositoryApiRoutes()` explizit `connection`, erlaubte Aktionen und eine schreibgeschützte Richtlinie (beachten Sie, dass dieser Helfer keine Authentifizierungs-Middleware mitbringt; kombinieren Sie ihn vor dem Produktivbetrieb mit Authentifizierung und Autorisierung; die vollständige Verwendung finden Sie unter [Routen](../server/routes.md)):

```ts
import { defineRepositoryApiRoutes } from '@nocobase/app-server/router';

export const crmOrderRoutes = defineRepositoryApiRoutes({
  repositories: [
    {
      name: 'crmOrders',
      collection: 'orders',
      connection: 'externalCrm',
      policy: {
        read: { scope: true, fields: ['id', 'orderNo', 'customerId'] },
        create: false,
        update: false,
        delete: false,
      },
      actions: {
        findMany: { maxLimit: 100 },
        findOne: {},
        count: {},
      },
    },
  ],
});
```

## Grenzen über mehrere Verbindungen hinweg

- **Transaktionen erstrecken sich nicht über mehrere Verbindungen**: Eine Transaktion deckt immer nur ihre einzelne Verbindung ab (zum Beispiel `db.connection('analytics').transaction(...)`). Das Schreiben nach `analytics` innerhalb einer `main`-Transaktion ist nicht datenbankübergreifend atomar; nutzen Sie stattdessen explizite Kompensation oder asynchrone Synchronisierung (siehe [Transaktionen](transactions.md)).
- **Keine verbindungsübergreifenden Relationsabfragen**: Konfigurieren Sie Collections verschiedener Verbindungen nicht als Relationen für direktes `include()`. Fragen Sie jede Verbindung separat in Ihrer Serviceschicht ab und führen Sie die Ergebnisse dort zusammen.
- **Fachliche Autorisierung konsistent binden**: Unabhängig davon, ob eine Verbindung `managed` oder `external` ist, setzen Sie bei jeder Freigabe für Clients oder externe Aufrufer stets die Authentifizierungs- und Autorisierungsrichtlinien der Anwendung durch.

## Weiterführende Dokumentation

- Hauptdatenbank-Treiber, Verbindungsparameter und Versionsgrenzen: [Datenbankverbindungen und Dialekte](connections-and-dialects.md)
- Schemadefinitionen, Migrationen und Anfangsdaten: [Collections und Felder](collections.md), [Datenbankmigrationen](migrations.md), [Seeds und Beispieldaten](seeds.md)
- Repository-Lese-/-Schreibzugriffe, Berechtigungsrichtlinien und Transaktionen: [Lesen und Schreiben mit Repository](repositories.md), [Transaktionen](transactions.md)
- Bereitstellung von Daten-APIs und Serverkonfiguration: [Routen](../server/routes.md), [Server › Konfiguration](../server/configuration.md)
