---
title: Deployment
metaDescription: "Beherrschen Sie den Produktionslaufzeit-Vertrag von NocoBase 3 (Einstiegspunkte standalone vs. embedded, Health-Checks, geordnetes Herunterfahren, HTML-Injektion, PM2-Falle), zustandslose Enterprise-Cluster und Multi-App-Hosting-Steuerungsebenen."
---

Diese Seite erläutert den Produktionslaufzeit-Vertrag von NocoBase 3 aus Entwickler- und Architektenperspektive: Laufzeitverhalten einer Community-Einzelinstanz, zustandsloses Multi-Instanz-Clustering in Enterprise sowie Open-Source- und Enterprise-Multi-App-Hosting. Anleitungen zur Infrastruktur-Einrichtung, zu Reverse-Proxys, Docker Compose, PM2 und Kubernetes-Runbooks finden Sie unter [Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md) und [Überblick über Cluster-Deployments](../../manual/operations/cluster/overview.md).

## Produktionslaufzeit und Vertrag für Einzelinstanz-Deployments

Das durch `pnpm build` erzeugte Verzeichnis `dist/` unterstützt sowohl den Betrieb als eigenständiger Prozess als auch eingebettetes Hosting unter einem einheitlichen Laufzeit-Lebenszyklusvertrag.

### Einstiegspunkte standalone vs. embedded und Health-Checks

`dist/package.json` stellt drei Einstiegspunkte unter `exports` bereit: `.` und `./embedded` verweisen auf `dist/server/embedded.js`, während `./standalone` auf `dist/server/standalone.js` verweist.

| Einstiegspunkt | Export & Auslöser | Anwendungsfall |
| --- | --- | --- |
| `dist/server/standalone.js` | Kompiliert aus `server/standalone.ts` (`defineStandaloneServer()`), ruft `startServer()` nur automatisch auf, wenn `if (import.meta.main)` wahr ist | Direktes `node dist/server/standalone.js`, Docker-Container, PM2 |
| `dist/server/embedded.js` | Exportiert `createServer(scope)`, ohne einen eigenen Port zu binden | On-Demand-Hosting und Routing über `@nocobase/app-host` |

Der integrierte Health-Endpunkt `GET <APP_BASE_PATH>/api/healthz` folgt einem festen Vertrag:

- Nicht authentifiziert, ausgenommen von Rate-Limiting und standardmäßigem `info`-Anfrage-Logging.
- Gibt eine flache JSON-Nutzlast zurück (**nicht** in `{ data: ... }` gekapselt):

```json
{
  "ok": true,
  "app": { "name": "my-app", "basePath": "/main" },
  "basePath": "/main"
}
```

### Geordnetes Herunterfahren, Start-Signal-Guards und Restore-Sperren

- **Drain- und Timeout-Budgets**: Produktionsserver verwenden standardmäßig `30_000` ms für das HTTP-Drain, einen Sicherheits-Timer von `35_000` ms für das erzwungene Beenden sowie `600_000` ms Request-Timeout, begrenzt durch `APP_SHUTDOWN_TIMEOUT_MS`.
- **Start-Signal-Guard (`watchStartupShutdownSignals`)**: Fängt `SIGINT` und `SIGTERM` ab, während der Startvorgang noch läuft (etwa bei Migrationen oder Seeds), damit Datenbanksperren und -verbindungen vor dem Beenden sauber freigegeben werden. Setzen Sie `NOCOBASE_STRICT_STARTUP=true`, wenn Orchestratoren oder CI-Läufe bei Startfehlern sofort abbrechen sollen.
- **Backup-Restore-Sperre**: Backup- und Restore-Befehle setzen eine gemeinsame Sperre auf `storage/.nocobase-backup/application.sqlite`. Wird der Server gestartet, während eine Wiederherstellung aktiv ist, bricht der Start mit `RESTORE_IN_PROGRESS` ab, statt unvollständige Daten auszuliefern.

### Laufzeit-HTML-Injektion, Umgebungsvariablen und die PM2-Falle

Beim Ausliefern des SPA-HTML schreibt `runtime-html.ts` relative `./`-Asset-Pfade auf `publicBasePath` um und injiziert das aktuelle `client.app`-Branding (`title`, `favicon`, `og:image`, aufgelöst mit `APP_PUBLIC_ORIGIN`), `<html lang>` sowie `<script id="nocobase-runtime-config">`.

Häufig verwendete Produktions-Umgebungsvariablen (das vollständige Schichtenmodell finden Sie unter [Server-Konfiguration](server/configuration.md)):

| Variable | Standard & Rolle |
| --- | --- |
| `APP_BASE_PATH` | Öffentliches Mount-Pfadpräfix (zum Beispiel `/` oder `/main`) |
| `APP_CONFIG_FILE` | Pfad zur produktiven YAML-Konfigurationsdatei (etwa `/app/config.yml`) |
| `APP_STORAGE_DIR` | Lokales Arbeits- und Speicherverzeichnis (in Clustern flüchtig pro Replikat) |
| `APP_PUBLIC_ORIGIN` | Externe öffentliche Origin (`https://app.example.com`) für Auth-Callbacks, Origin-Prüfungen und absolute Links |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Bind-Host und Port (Laufzeit-Standard `127.0.0.1:13000`; Dockerfile setzt standardmäßig `0.0.0.0:13000`) |
| `APP_SHUTDOWN_TIMEOUT_MS` | Zeitbudget in Millisekunden für das geordnete Herunterfahren |
| `DB_*` / `SESSION_SECRET` / `SNOWFLAKE_WORKER_ID` | Überschreibungen für Datenbankverbindung, Session-Secret und manuelle Worker-ID |

> **Kritische PM2-Startfalle**: `dist/server/standalone.js` verlässt sich auf `if (import.meta.main)`, um den Listener zu starten. Wenn `ecosystem.config.js` in `script` direkt auf `./dist/server/standalone.js` unter dem JS-Wrapper von PM2 zeigt, wird `import.meta.main` zu `false` ausgewertet und der Prozess beendet sich stillschweigend in einer Neustartschleife. Rufen Sie stets `node` als `script` mit `interpreter: 'none'` auf:

```js
// ecosystem.config.js
export default {
  apps: [
    {
      name: 'my-app',
      script: 'node',
      args: './dist/server/standalone.js',
      interpreter: 'none',
      env: {
        NODE_ENV: 'production',
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
      },
    },
  ],
};
```

### Ausführung im Docker-Image und integrierte Backup-Werkzeuge

Die Vorlagen-`Dockerfile` basiert auf `node:24.15.0-bookworm-slim`, läuft als Nicht-Root-Benutzer `USER node`, bereitet `/app/storage` und `/app/backups` vor und definiert einen integrierten `HEALTHCHECK` gegen `<APP_BASE_PATH>/api/healthz`. Zusätzlich sind die PostgreSQL-17-Client-Tools (`pg_dump`, `pg_restore`, `psql`), MySQL 8.4 (`mysql`, `mysqldump`), `mariadb-dump` und `pigz` enthalten, sodass `node dist/cli/index.js backup ...` direkt im Container funktioniert.

## Zustandslose Enterprise-Multi-Instanz-Cluster

Um mehrere Replikate hinter einem Load Balancer zu betreiben, muss prozesslokaler Zustand entfernt und jedes instanzübergreifende Subsystem durch gemeinsame Infrastruktur abgesichert werden.

### Lokale Abhängigkeiten mit Cluster readiness prüfen

Die Enterprise-Vorlage installiert und aktiviert `@nocobase/app-plugin-cluster-readiness` vorab (`preinstall-and-enable`). Administratoren können die Cluster-Tauglichkeit unter **System settings > System > Cluster readiness** (`/settings/distributed`, `pageAccess('settings.distributed')`, per Eject übernehmbare Einheiten `distributedStatus` und `distributedGetStatus`) oder über `GET /api/distributed/status` prüfen (erfordert `actionAccess('cluster.readiness', 'read')`, `scopedKeys: true`, `Cache-Control: no-store`).

Der Readiness-Bericht stuft jeden registrierten Service als `sharing: 'local' | 'shared' | 'unknown'` ein und meldet sowohl rein lokale Backends als auch nicht deklarierte Services (`sharing: 'unknown'` meldet `service.undeclared`). Es gibt keinen Top-Level-Block `distributed:` in `config.yml`; Cluster readiness prüft die aktiven Service-Registrierungen direkt.

### Verteilte Backend-Plugins und gemeinsamen Speicher aktivieren

Erfüllen Sie vier Voraussetzungen für gemeinsame Infrastruktur, bevor Sie über ein einzelnes Replikat hinaus skalieren:

1. **Gemeinsame Server-Datenbank ohne Auto-Migrationen**: Verbinden Sie alle Replikate mit derselben PostgreSQL-, MySQL- oder MariaDB-Datenbank (siehe [Verbindungen und Dialekte](database/connections-and-dialects.md)), setzen Sie `database.connections.main.migrations.autoRun: false` sowie `seeds.autoRun: false` in der Produktionskonfiguration und führen Sie `node dist/cli/index.js db apply` einmalig pro Release aus.
2. **Gemeinsamer Dateispeicher**: Konfigurieren Sie Objektspeicher oder ein gemeinsames Dateisystem für jede Datei-Collection und prüfen Sie Tabellen, die explizit einen Laufwerksnamen binden (siehe [Dateispeicher](server/file-storage.md)).
3. **Abgestimmte Secrets, Konfigurationsspeicher und Session-Store**: Teilen Sie identische `secrets.keys`, Auth-Secrets, `APP_PUBLIC_ORIGIN` und `APP_BASE_PATH` über alle Replikate hinweg. Hinterlegen Sie den Laufzeit-Konfigurationsspeicher in einer gemeinsamen Server-Datenbank (die Konfigurationssynchronisierung zwischen Replikaten nutzt derzeit ein DB-Polling im Abstand von ~30 Sekunden; ein gemeinsamer Notifier-Adapter wird noch nicht mitgeliefert). Wenn Ihre Anwendung `@nocobase/session` direkt verwendet, ist `session.stores.redis` **bereits in der Open-Source-Community-Edition enthalten** (unabhängig vom Caching-Plugin) und erfordert kein kommerzielles Plugin.
4. **Verteilte Enterprise-Backend-Plugins registrieren**: Die sieben verteilten Backend-Plugins sind in der Enterprise-Vorlage als `preinstall-only` enthalten (bereits in `devDependencies`). Aktivieren Sie die benötigten Pakete mit `pnpm nocobase plugin register <package>`:

| Enterprise-Plugin | Ersetzt lokales Backend | Referenz |
| --- | --- | --- |
| `@nocobase/app-plugin-caching-redis` | In-Memory-Cache (Auth-Status, App-Caching) | [Cache](server/cache.md) |
| `@nocobase/app-plugin-concurrency-redis` | Prozesslokale Locks und gegenseitiger Ausschluss | [Concurrency](server/concurrency.md) |
| `@nocobase/app-plugin-jobs-redis` | Prozesslokale Hintergrundjobs & Zeitpläne (BullMQ) | [Jobs](server/jobs.md) |
| `@nocobase/app-plugin-queue-redis` | Allgemeines Queue-Backend (BullMQ) | [Queues](server/queues.md) |
| `@nocobase/app-plugin-realtime-redis` | Einzelknoten-WebSocket-Räume und Fan-out | [Realtime](server/realtime.md) |
| `@nocobase/app-plugin-message-broker-rabbitmq` | Prozesslokaler Event-Bus und knotenübergreifendes Messaging | [Message Broker](server/message-broker.md) |
| `@nocobase/app-plugin-snowflake-worker` | Manuelle Zuweisung von `SNOWFLAKE_WORKER_ID` | [ID-Generator](server/id-generator.md) |

### Topologie- und Konfigurationsregeln für Redis- und RabbitMQ-Adapter

Jeder verteilte Adapter validiert seine Konfiguration beim Start strikt:

- **`realtime-redis`**: **Ausschließlich Standalone-Redis** – lehnt `sentinels` und `cluster` ab, lehnt ältere Schlüssel `realtime.adapter` / `realtime.redis` ab, untersagt `realtime.broker.namespace` und lehnt Überschreibungen von fünf internen Sicherheits-Flags ab.
- **`caching-redis`**: Strikte Schlüssel-Whitelist, die ausschließlich `host`, `port`, `db`, `username` und `password` erlaubt (**kein `url` oder `tls`**); `keyPrefix` ist verpflichtend.
- **`concurrency-redis`**: Ausschließlich Standalone-Redis (`host`, `port`, `db`, `username`, `password`, `tls`, `connectTimeout`, `commandTimeout` – kein `url`, Cluster oder Sentinel); `namespace` ist verpflichtend.
- **`jobs-redis` und `queue-redis`**: BullMQ-Redis-Verbindung; prüfen Sie explizite Modul-Überschreibungen (`scheduler.jobs`, `notification.jobs`, `mail.jobs`, `knowledge.jobs`), damit kein Modul auf einem lokalen Executor bleibt.
- **`message-broker-rabbitmq`**: Strikte diskriminierte Union – konfigurieren Sie entweder `{ url, tls? }` ODER `{ host, port, username, password, vhost, ... }`, niemals beides. Ist `maxAttempts > 1`, ist **`retry`-Routing zwingend erforderlich**. `queue`, `retry.queue` und `deadLetter.queue` müssen unterschiedliche Namen haben. Exchanges und Queues werden vom Adapter niemals automatisch angelegt. Verwenden Sie `rabbitmqPasswordEnvironment()` für die Bindung an Umgebungsvariablen.

### Automatische Snowflake-Worker-IDs, Vorabanlage von Tabellen und Freigabeberechtigungen

In automatisch skalierenden Clustern vergibt `@nocobase/app-plugin-snowflake-worker` eindeutige Snowflake-Worker-IDs automatisch als Lease über die gemeinsame Datenbank, anstatt `SNOWFLAKE_WORKER_ID` je Replikat manuell zu pflegen:

- **Lease-Tabelle vor dem Start anlegen**: Da Produktionscluster `migrations.autoRun: false` setzen, führen Sie vor dem Start der Replikate den CLI-Vorbereitungsschritt aus, damit die Worker-Lease-Tabelle existiert:

```bash
node dist/cli/index.js snowflake-worker prepare   # Worker-Lease-Tabelle vor dem Start anlegen
node dist/cli/index.js snowflake-worker list      # Aktive Leases auflisten
node dist/cli/index.js snowflake-worker inspect <workerId>
node dist/cli/index.js snowflake-worker release <workerId>
```

- **Teilmengen und Freigaberichtlinien**: Grenzen Sie vergebbare IDs über `workerIds` ein; `releasePolicy` unterstützt `manual` (Standard) oder `heartbeat-timeout` (erfordert ein Timeout von mindestens `86400` Sekunden zum Schutz vor Uhrzeitabweichungen und längeren Pausen).
- **Berechtigungen der Freigabe-API**: `POST /api/snowflakeWorker/workers/:workerId/release` ist als `risk: 'high'` markiert (**nicht** `humanOnly`; akzeptiert API-Schlüssel mit `{ scopedKeys: true }` sowie Run-Tokens) und erfordert **sowohl** `cluster.readiness/read` als auch `snowflakeWorker/release`. Mit `apply: false` wird eine Vorschau der Freigabe erzeugt; `Idempotency-Key` ist nur erforderlich, wenn `apply: true` gesetzt ist.

## Multi-App-Hosting und Überblick über die Plattform-Steuerungsebene

Über die horizontale Skalierung einer einzelnen Anwendung hinaus bietet NocoBase 3 sowohl Open-Source-Hosting-Bausteine als auch Enterprise-Plattform-Plugins für den gemeinsamen Betrieb mehrerer unabhängiger Anwendungen.

### Open-Source-App-Host und Docker-Hosting-Backend

- **`@nocobase/app-host`**: Open-Source-Multi-App-Host mit Unterstützung für `APP_HOST_MODE=standalone` und `managed`. Lädt Anwendungen über den Vertrag von `dist/server/embedded.js`, bedient die Probes `/__health`, `/__live` und `/__ready`, steuert Kaltaktivierung sowie Idle-Eviction und unterstützt `trustedApps`-Aufrufe. Siehe [App Host](../framework/app-host.md).
- **`@nocobase/app-host-docker`**: Docker-Container-Hosting-Backend mit dem Container-Präfix `nb-`, internem Port `13000` und Standard-Mounts unter `/app/storage`, `/app/config.yml` und `/app/backups`.

### Enterprise-Deployment, Multi-App-Plugins und Funktions-Presets

Enterprise ergänzt den Host um vollständige Steuerungsebenen-Plugins und aktiviert diese über `pnpm run app:enable <preset>` (`multi-app`, `sub-app`, `multi-portal`, `tenant` sowie Kombinationen):

- **`@nocobase/app-plugin-deployment`**: Anwendungspaketkatalog, unveränderliche Versions-Builds, lokale und entfernte Daemon-Knoten, Steuerung des Instanz-Lebenszyklus, Backups und Online-Umzüge.
- **`@nocobase/app-plugin-multi-app`**: Benutzerarbeitsbereich **My Apps** (`/multiApp/myApps`) und natives SSO über unabhängig bereitgestellte Haupt- und Unteranwendungen hinweg.

Informationen zur Plattformarchitektur und zum Betrieb finden Sie unter [Multi-App](../../manual/platform/multi-app.md).

## Weiterführende Dokumentation

- Verschiebbare `dist/`-Artefakte bauen, native Addons umzielen und Docker-Images erstellen: [Build](build.md)
- Multi-App-Hosting-Engine, Kaltaktivierung und Embedded-Laufzeitvertrag: [App-Host-Architektur](../framework/app-host.md)
- Schritt-für-Schritt-Anleitungen für Einzelinstanz- und Cluster-Deployments: [Handbuch › Überblick über das Produktions-Deployment](../../manual/operations/deployment/overview.md), [Handbuch › Überblick über Cluster-Deployments](../../manual/operations/cluster/overview.md)
- Einrichtung der Enterprise-Multi-App-Plattform und zentrales SSO: [Handbuch › Multi-App](../../manual/platform/multi-app.md)
