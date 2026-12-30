---
title: Datenbankverbindungen und Dialekte
metaDescription: "Hauptdatenbank einer NocoBase-3-Anwendung konfigurieren oder wechseln: Überblick über alle 8 Open-Source- und kommerziellen Datenbanken, Treiberabhängigkeiten, Einstellungen über config.yml und Umgebungsvariablen, dialektspezifische Feldunterschiede, Versionsgrenzen und Fehlerbehebung bei Verbindungen."
---

Diese Anleitung erklärt, welche Datenbanken NocoBase 3 unterstützt, wie Sie die **Hauptdatenbank** (`database.connections.main`) einer Anwendung konfigurieren oder wechseln und welche Treiberabhängigkeiten, dialektspezifischen Felder und Versionsgrenzen jeweils gelten.

Die Standard-Anwendungsvorlage nutzt lokales SQLite, sodass Sie ohne separaten Datenbankserver entwickeln können. Für die Zusammenarbeit im Team oder den Produktivbetrieb können Sie jederzeit auf PostgreSQL, MySQL, MariaDB, SQL Server, Oracle oder eine unterstützte kommerzielle Datenbank wechseln. Wenn Sie sich gleichzeitig mit mehreren Datenbanken verbinden oder bestehende externe Geschäftstabellen lesen möchten, finden Sie die Details unter [Externe Datenbanken anbinden](external-databases.md).

## Unterstützte Datenbanken

Legen Sie den Datenbanktyp in der Verbindungskonfiguration über das Feld `dialect` fest (zum Beispiel `postgres` oder `mysql`). Sobald das zugehörige Treiberpaket in den Produktions-`dependencies` der Anwendung installiert ist, lädt die Anwendung den Treiber beim Start automatisch anhand von `dialect`, ohne dass eine manuelle Registrierung erforderlich ist.

### Open-Source-Datenbanken

| Datenbank | `dialect` | Treiberpaket | Standardport | Wichtige Verbindungsfelder |
| --- | --- | --- | --- | --- |
| SQLite | `sqlite` | `@nocobase/db-sqlite` | Keiner | `database` (relative Pfade werden unter `storage/` aufgelöst) |
| PostgreSQL | `postgres` | `@nocobase/db-postgres` | 5432 | `database`, `schema` (Standard `public`), `ssl` |
| MySQL, MariaDB | `mysql` | `@nocobase/db-mysql` | 3306 | `database`, `charset` (Standard `utf8mb4`), `ssl` oder `socketPath` |
| Microsoft SQL Server | `mssql` | `@nocobase/db-mssql` | 1433 | `database`, `encrypt`, `trustServerCertificate` |
| Oracle Database | `oracle` | `@nocobase/db-oracle` | 1521 | `serviceName` (wie `FREEPDB1`; Objekte werden im Schema des Kontos gespeichert) |

*(MariaDB teilt sich sowohl das Treiberpaket als auch `dialect: mysql` mit MySQL.)*

### Kommerzielle Datenbanken

| Datenbank | `dialect` | Treiberpaket | Standardport | Voraussetzungen und wichtige Felder |
| --- | --- | --- | --- | --- |
| Dameng<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | `dameng` | `@nocobase/db-dameng` | 5236 | Experimenteller Treiber; gegen Ihre Zielversion prüfen. Verwendet `schema` (unterstützt auch `connectString`) |
| KingbaseES<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | `kingbase` | `@nocobase/db-kingbase` | 54321 | Erfordert PostgreSQL-kompatiblen Modus (`DB_MODE=pg`); verwendet `database` und `schema` |
| OceanBase CE<br><span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span> | `oceanbase` | `@nocobase/db-oceanbase` | 2881 | Erfordert einen MySQL-kompatiblen Mandanten; der Benutzername enthält die Mandantenangabe; unterstützt `socketPath` |

Diese drei Treiber sind kommerzielle Pakete. Melden Sie sich vor der Installation im **NocoBase-Kundenportal** an, um eine kommerzielle Lizenz zu beziehen und den Zugriff auf die private Registry einzurichten.

## Hauptdatenbank konfigurieren oder wechseln

Bereiten Sie eine dedizierte leere Datenbank oder ein leeres Schema für die Anwendung vor und stellen Sie sicher, dass das Datenbankkonto über Berechtigungen zum Verbinden, Lesen und Schreiben von Daten sowie zum Erstellen und Ändern von Tabellen und Indizes verfügt. Führen Sie alle folgenden Befehle im Stammverzeichnis der Anwendung aus.

### Schritt 1: Treiber vorbereiten und Konfiguration initialisieren

- **Erstinitialisierung in einem neuen Projekt (Open-Source-Datenbanken)**: Die Standardvorlage installiert die fünf Open-Source-Treiber bereits vorab in `devDependencies`. Führen Sie den Initialisierungsbefehl aus – die CLI verschiebt den gewählten Treiber automatisch in die Produktions-`dependencies`, aktualisiert das Lockfile und erzeugt `config.yml` samt dem initialen Master-Verschlüsselungsschlüssel in `secrets.keys`:

```bash
# Datenbank interaktiv auswählen, Verbindungsdaten eingeben und Verbindung testen
pnpm nocobase config init

# Oder den Dialekt direkt angeben (sqlite / postgres / mysql / mssql / oracle)
pnpm nocobase config init --dialect postgres
```

- **Datenbankwechsel bei bestehender `config.yml` oder Nutzung einer kommerziellen Datenbank**: Installieren Sie zuerst den Zieltreiber in den Produktions-`dependencies` (`pnpm build` bündelt ausschließlich Treiber aus `dependencies`) und bearbeiten Sie anschließend den Abschnitt `database` Ihrer bestehenden `config.yml` direkt, wobei Sie **Ihre vorhandenen `secrets.keys` unbedingt beibehalten** (das Ändern der Verbindungseinstellungen migriert keine Daten aus der bisherigen Datenbank):

```bash
# Beispiel: kommerziellen Treiber installieren oder einen weiteren Treiber zu dependencies hinzufügen
pnpm add @nocobase/db-kingbase
```

### Schritt 2: Verbindungsparameter eintragen (`config.yml` oder Umgebungsvariablen)

Tragen Sie `database.connections.main` in `config.yml` im passenden Format aus dem nächsten Abschnitt ein (behalten Sie `secrets` und weitere Abschnitte der Datei bei, statt die gesamte Datei zu überschreiben).

- **Committen Sie `config.yml` nicht in Git** und **schreiben Sie kein `${DB_PASSWORD}` in YAML** (YAML expandiert keine Variablen, und `config check` warnt bei wörtlichen Platzhaltern).
- Das Überschreiben der Parameter der Hauptverbindung über Umgebungsvariablen wird empfohlen: `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` und `DB_FILENAME` (oder setzen Sie Werte sicher per CLI, damit Passwörter nicht in der Shell-Historie erscheinen):

```bash
pnpm nocobase config set database.connections.main.host=db.example.com database.connections.main.username=app_user
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
```

### Schritt 3: Verbindung prüfen und starten

```bash
pnpm nocobase config check --connect
pnpm dev
```

Standardmäßig prüft `pnpm nocobase config check` die Verbindung für Nicht-SQLite-Datenbanken; übergeben Sie `--connect`, um auch SQLite zu testen, `--no-connect`, um Format und Abhängigkeiten rein offline zu validieren, oder `--strict`, um Warnungen als Fehler zu behandeln. Beim erstmaligen Start der Anwendung gegen eine leere Datenbank werden Migrationen und Initialisierung automatisch ausgeführt.

## `config.yml`-Beispiele nach Datenbank

Ersetzen Sie Host, Port, Datenbanknamen, Benutzernamen und Passwort in den folgenden Beispielen durch die tatsächlichen Werte Ihrer Umgebung.

### SQLite

```yaml
database:
  default: main
  connections:
    main:
      dialect: sqlite
      database: database.sqlite
```

- Verwenden Sie in YAML `database` für den Dateipfad; relative Pfade werden unter `storage/` aufgelöst (absolute Pfade sowie `:memory:` werden ebenfalls unterstützt). Stellen Sie vor dem Start sicher, dass `storage/` existiert und für den Anwendungsprozess beschreibbar ist, und persistieren Sie die Datei über Redeployments hinweg.

### PostgreSQL

```yaml
database:
  default: main
  connections:
    main:
      dialect: postgres
      host: db.example.com
      port: 5432
      database: my_app
      schema: public
      username: app_user
      password: "durch-ihr-passwort-ersetzen"
      ssl: true
```

- `schema` ist standardmäßig `public` oder kann auf ein berechtigtes dediziertes Schema gesetzt werden. Setzen Sie `ssl: false`, wenn kein TLS verwendet wird. Bei Verwendung einer eigenen CA ändern Sie `ssl` in ein Objekt und tragen den **PEM-Zertifikatsinhalt** (keinen Dateipfad) in `ssl.ca` ein.

### MySQL und MariaDB

```yaml
database:
  default: main
  connections:
    main:
      dialect: mysql
      host: db.example.com
      port: 3306
      database: my_app
      username: app_user
      password: "durch-ihr-passwort-ersetzen"
      charset: utf8mb4
      ssl: true
```

- Auch MariaDB nutzt `dialect: mysql` (schreiben Sie nicht `mariadb`). Setzen Sie ohne TLS `ssl: false` oder übergeben Sie bei einer eigenen CA den PEM-Zertifikatsinhalt in `ssl.ca`. Für Unix-Socket-Verbindungen verwenden Sie `socketPath` anstelle von `host` und `port`.

### Microsoft SQL Server

```yaml
database:
  default: main
  connections:
    main:
      dialect: mssql
      host: db.example.com
      port: 1433
      database: my_app
      username: app_user
      password: "durch-ihr-passwort-ersetzen"
      encrypt: true
      trustServerCertificate: false
```

- Auch benannte Instanzen benötigen einen direkt erreichbaren Host und TCP-Port. In lokalen Testumgebungen mit selbstsignierten Zertifikaten können Sie `trustServerCertificate` vorübergehend auf `true` setzen; in Produktivumgebungen sollte der Wert jedoch mit einem vertrauenswürdigen Zertifikat auf `false` bleiben.

### Oracle Database

```yaml
database:
  default: main
  connections:
    main:
      dialect: oracle
      host: db.example.com
      port: 1521
      serviceName: FREEPDB1
      username: app_user
      password: "durch-ihr-passwort-ersetzen"
```

- Oracle verwendet `serviceName` (den Dienstnamen der Ziel-PDB, keine SID); setzen Sie das Feld `database` **nicht**. Vergewissern Sie sich, dass dem Konto eine Tablespace-Quota zugewiesen wurde.

### Dameng (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: dameng
      host: db.example.com
      port: 5236
      schema: APP_USER
      username: APP_USER
      password: "durch-ihr-passwort-ersetzen"
```

- Behalten Sie die exakte Groß-/Kleinschreibung des zugewiesenen Schemanamens in `schema` bei (alternativ können Sie `connectString` anstelle von `host` und `port` verwenden); setzen Sie das Feld `database` **nicht**. Da dieser Treiber experimentell ist, prüfen Sie ihn vor dem Produktiveinsatz gründlich gegen Ihre Dameng-Zielversion.

### KingbaseES (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: kingbase
      host: db.example.com
      port: 54321
      database: my_app
      schema: public
      username: app_user
      password: "durch-ihr-passwort-ersetzen"
      ssl: true
```

- Erfordert den PostgreSQL-kompatiblen Modus (`DB_MODE=pg`); dennoch müssen Sie `@nocobase/db-kingbase` installieren und `dialect: kingbase` setzen. Die TLS-Konfiguration entspricht PostgreSQL.

### OceanBase (Professional+)

```yaml
database:
  default: main
  connections:
    main:
      dialect: oceanbase
      host: db.example.com
      port: 2881
      database: my_app
      username: app_user@tenant_name
      password: "durch-ihr-passwort-ersetzen"
      charset: utf8mb4
      ssl: true
```

- Nutzt einen MySQL-kompatiblen Mandanten. Verwenden Sie bei einer Verbindung über einen Proxy (OBProxy) den tatsächlichen Proxy-Endpunkt und geben Sie den vollständigen Benutzernamen samt Mandantenangabe an; `socketPath` wird ebenfalls unterstützt.

## Versionsgrenzen, native Abhängigkeiten und plattformübergreifende Builds

- **MySQL und MariaDB**: JSON-Filterung basiert auf `JSON_OVERLAPS` (erfordert **MySQL >= 8.0.17** oder **MariaDB >= 10.9**); Ausdrucks-Standardwerte auf `TEXT`-Spalten erfordern **MySQL >= 8.0.13** oder **MariaDB >= 10.2.1**.
- **OceanBase**: Unterstützt keine Standardwerte auf `TEXT`- oder `JSON`-Spalten (der Treiber überspringt JSON-Standardwerte beim Erstellen und Ändern von Tabellen automatisch mit einer Warnung, sodass Einfügeoperationen Werte explizit übergeben müssen). Wenn Sie einer bestehenden Tabelle eine `NOT NULL`-Spalte hinzufügen, legen Sie sie zuerst als nullable an, füllen vorhandene Zeilen nach und verschärfen sie anschließend auf `NOT NULL`.
- **Native Treiber und plattformübergreifendes Deployment**:
  - `better-sqlite3` (SQLite) verwendet auf gängigem Linux (glibc / musl), macOS und Windows für x64 und arm64 standardmäßig vorgefertigte Binärdateien (`allowBuilds` in `pnpm-workspace.yaml` steht standardmäßig auf `better-sqlite3: false`); auf anderen Plattformen stellen Sie eine C++-Toolchain bereit, ändern diese Einstellung auf `true` und führen die Installation erneut aus.
  - Fehlt die Binärdatei von `oracledb`, prüfen Sie `allowBuilds` und führen Sie `pnpm rebuild oracledb` aus.
  - Wenn Sie über Betriebssysteme oder CPU-Architekturen hinweg deployen, erstellen Sie den Build aus dem Quellverzeichnis für die Zielplattform (etwa `pnpm build --target linux-x64`), statt lokale `node_modules` zu kopieren (siehe [Build](../build.md)).
- **Offizielle Referenzversionen der Integrationstests** (nur zur Orientierung, keine vollständige Untergrenzen-Kompatibilitätsliste): PostgreSQL 16, MySQL 8.4, MariaDB 10.11, SQL Server 2022, Oracle Free 23, Dameng DM8, KingbaseES V9R1C1B30 und OceanBase CE 4.4.2-lts.

## Häufige Verbindungsprobleme beheben

| Symptom | Was Sie prüfen sollten |
| --- | --- |
| Fehlender Datenbanktreiber | Prüfen Sie, ob das passende `@nocobase/db-*`-Paket in den Produktions-`dependencies` steht (kommerzielle Treiber erfordern zuvor die Authentifizierung bei der privaten Registry), und führen Sie nach dem Hinzufügen eines Treibers `pnpm build` erneut aus |
| Zeitüberschreitung oder abgelehnte Verbindung | Prüfen Sie vom Anwendungshost aus Hostnamen, Port, Listen-Adresse der Datenbank, Firewall-Regeln und Cloud-Allowlists |
| Ungültiger Benutzername oder ungültiges Passwort | Prüfen Sie Zugangsdaten und erlaubte Quell-Hosts; prüfen Sie bei OceanBase den vollständigen Benutzernamen samt Mandantenangabe |
| Datenbank, Schema oder Dienst existiert nicht | Prüfen Sie, ob die Zieldatenbank angelegt wurde und Schemaberechtigungen erteilt sind; prüfen Sie bei Oracle `serviceName` |
| TLS- oder Zertifikatsfehler | Prüfen Sie die Verschlüsselungsanforderungen des Servers, den Zertifikats-Hostnamen und die CA-Vertrauensstellung; `ssl.ca` muss PEM-Text enthalten, keinen Dateipfad |
| `config check` erfolgreich, Startmigration schlägt jedoch fehl | Prüfen Sie den ersten Migrationsfehler sowie die Berechtigungen zum Erstellen und Ändern von Tabellen und Indizes; prüfen Sie bei Oracle zusätzlich die Tablespace-Quota |
| Bearbeitete `config.yml` verbindet weiterhin zur alten Datenbank | Prüfen Sie, ob `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE` oder weitere Umgebungsvariablen die Datei überschreiben (mit `pnpm nocobase config get database --explain` überprüfen) |
| SQLite kann Datei nicht öffnen | Prüfen Sie, ob das übergeordnete Verzeichnis `storage/` existiert und der Laufzeitbenutzer Schreibrechte besitzt |

## Weiterführende Dokumentation

- Mehrere Datenbankverbindungen und Lesen bestehender externer Datenbanken: [Externe Datenbanken anbinden](external-databases.md)
- Modellierung, Migrationen und Anfangsdaten: [Collections und Felder](collections.md), [Datenbankmigrationen](migrations.md), [Seeds und Beispieldaten](seeds.md)
- Vollständige Konfigurationsrangfolge, Umgebungsvariablen und Schlüsselrotation: [Handbuch › Anwendungskonfiguration](../../../manual/operations/configuration.md), [Konfigurationsreferenz](../../reference/configuration.md)
- Plattformübergreifende Builds und Produktiv-Deployment: [Build](../build.md), [Handbuch › Überblick über das Produktions-Deployment](../../../manual/operations/deployment/overview.md)
