---
title: "Anwendungskonfiguration"
metaDescription: "Erfahren Sie, welche NocoBase-3-Deployment-Parameter in config.yml oder Umgebungsvariablen gesetzt werden müssen, welche täglichen Einstellungen sich direkt in System settings bearbeiten lassen und wie Betriebssperren, gängige CLI-Befehle sowie die Rotation der secrets.keys-Master-Keys funktionieren."
---

NocoBase 3 aktiviert den Datenbank-Konfigurationsspeicher standardmäßig (`config.store.type: database`). Beim Deployment oder bei Anpassungen an der zugrunde liegenden Infrastruktur müssen Sie lediglich die wesentlichen Start- und Infrastrukturparameter in `config.yml` (oder über Umgebungsvariablen) im Deployment-Verzeichnis festlegen. Einstellungen für den täglichen Betrieb (Erscheinungsbild, Anmeldemethoden, Benachrichtigungen, E-Mail und mehr) lassen sich **direkt in der Oberfläche unter System settings bearbeiten**, ohne Konfigurationsdateien anzufassen.

## Was in `config.yml` (oder über Umgebungsvariablen) konfiguriert werden muss

Die folgenden Einstellungen müssen vor dem Start bereitstehen oder gehören zur zugrunde liegenden Infrastruktur. Sie lassen sich nicht über die Admin-Oberfläche ändern; tragen Sie sie in `config.yml` ein (oder injizieren Sie sie über Umgebungsvariablen) und **starten Sie die Anwendung neu**, damit Änderungen wirksam werden.

### 1. Erforderlich für den ersten Produktionsstart

| Einstellung | Zweck | Umgebungsvariable |
| --- | --- | --- |
| `server` | HTTP-Bind-Adresse (`host`, Standard `127.0.0.1`) und Port (`port`, Standard `13000`) | `APP_SERVER_HOST`, `APP_SERVER_PORT` |
| `app.publicOrigin` | Schema, Host und Port aus Sicht des Browsers (**ohne Mount-Pfade wie `/main`**), verwendet für Auth-Callbacks und Origin-Prüfungen; bei Abweichungen liefert die Anmeldung `403 INVALID_ORIGIN` | `APP_PUBLIC_ORIGIN` (für den Mount-Pfad `APP_BASE_PATH` verwenden) |
| `database` | Standard-Datenbankverbindung und Dialekt (SQLite, PostgreSQL, MySQL, SQL Server, Oracle) | `DB_DIALECT`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`, `DB_SSL` |
| `secrets.keys` | Versionierte Liste der Master-Verschlüsselungsschlüssel (aktiver Schlüssel zuerst), genutzt zum Ableiten von Login-Session-Schlüsseln und zum Versiegeln gespeicherter Zugangsdaten | `SECRETS_KEYS` |
| `users.initialAdmin` | Initiales Administratorkonto, das beim ersten Start angelegt wird, wenn die Benutzertabelle leer ist (spätere Änderungen setzen bestehende Konten nicht zurück) | `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMAIL`, `INITIAL_ADMIN_PASSWORD` |

Ein typischer minimaler Kernabschnitt einer produktiven `config.yml` sieht wie folgt aus (injizieren Sie Passwörter über Umgebungsvariablen, statt sie im Klartext zu speichern):

```yaml
server:
  host: 127.0.0.1
  port: 13000

app:
  publicOrigin: https://apps.example.com

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: 127.0.0.1
      port: 5432
      database: nocobase
      username: nocobase
      # Passwort über die Umgebungsvariable DB_PASSWORD injizieren

secrets:
  keys:
    - version: 1
      key: "<64-stelliger Hex-Schlüssel, erzeugt mit openssl rand -hex 32>"

users:
  initialAdmin:
    username: nocobase
    email: admin@example.com
    # Initiales Passwort über die Umgebungsvariable INITIAL_ADMIN_PASSWORD injizieren
```

> [!CAUTION] Schreibweise von `secrets.keys` in YAML und Umgebungsvariablen unterscheiden
> In `config.yml` muss `secrets.keys` wie oben gezeigt als Array aus Objekten (`- version` / `key`) geschrieben werden, nicht als Zeichenketten im Format `version:key`. Nur die Umgebungsvariable `SECRETS_KEYS` verwendet kommagetrennte `version:key`-Paare (zum Beispiel `SECRETS_KEYS=2:<new-key>,1:<old-key>`).

### 2. Optionale Infrastrukturkonfiguration

Einzelinstanz-Deployments funktionieren sofort mit den Standardwerten. Ergänzen Sie bei Bedarf die folgenden Abschnitte in `config.yml` für den Produktivbetrieb:

| Abschnitt | Wann konfigurieren | Hinweise |
| --- | --- | --- |
| `drive` | Speichern von Anhängen auf S3 oder Alibaba Cloud OSS | Verwendet standardmäßig das lokale Laufwerk `storage/`; die Admin-Seite [Dateispeicher](../foundation/file-storage.md) bietet schreibgeschützte Einsicht und Verbindungstests, während Laufwerksdefinitionen in `config.yml` bearbeitet werden |
| `logging` | Anpassen von Aufbewahrungsdauer, maximaler Dateigröße oder Konsolenformatierung der Logs | `logging.level` lässt sich im laufenden Betrieb per CLI ändern; Dateirotation und Ausgabeformate erfordern eine Änderung in `config.yml` samt Neustart |
| `api` | Durchsetzen globaler Request-Body-Limits, Timeouts oder API-Rate-Limits | Steuert `bodyLimit`, `timeout` und `rateLimit` (Umgebungsvariablen `API_BODY_LIMIT`, `API_TIMEOUT`) |
| `audit.transports` | Aktivieren der Erfassung von Audit-Ereignissen | Standardmäßig deaktiviert; konfigurieren Sie lokale `.jsonl`-Dateien (`driver: file`) oder den Enterprise-Datenbank-Audit-Speicher (`driver: database`, siehe [Audit-Logs](../foundation/audit-logs.md)) |
| **Gemeinsame Cluster-Backends** | Betrieb hochverfügbarer Multi-Instanz-Deployments | Umfasst die Zuordnung von `snowflake.workerId` pro Knoten sowie gemeinsame Enterprise-Redis-/RabbitMQ-Backends (`caching`, `concurrency`, `jobs`, `queue`, `realtime`, `messageBroker`); siehe [Cluster-Deployment](cluster/overview.md) |

## `config.yml` initialisieren und bearbeiten

Beim Erstellen und Initialisieren einer Anwendung erzeugt NocoBase im Stammverzeichnis die Datei `config.yml` zusammen mit der kommentierten Referenzvorlage `config.example.yml`. Falls ein Deployment-Verzeichnis noch keine Konfigurationsdatei enthält, führen Sie den Initialisierungsassistenten aus:

```bash
# Datenbankdialekt interaktiv wählen, Verbindung testen und den ersten secrets.keys-Master-Key erzeugen
pnpm nocobase config init

# Nicht-interaktive Umgebungen (Container oder Skripte): Dialekt direkt angeben
pnpm nocobase config init --dialect sqlite
pnpm nocobase config init --dialect postgres
```

Beachten Sie beim Pflegen von Konfigurationsdateien vier Regeln:

- **Niemals `config.yml` oder `.env` in Git committen**: Beide enthalten in der Regel Datenbankpasswörter und Master-Keys. Behalten Sie sie ausschließlich im Deployment-Verzeichnis der jeweiligen Umgebung und committen Sie nur `config.example.yml`.
- **YAML expandiert kein `${VAR}`**: Ein Eintrag `${DB_PASSWORD}` in `config.yml` wird als wörtliche Zeichenkette eingelesen (`config check` gibt eine Warnung aus). Um Werte aus der Umgebung einzuspeisen, hinterlegen Sie sie in `.env` / `.env.local` im Deployment-Verzeichnis oder übergeben Sie Prozess-Umgebungsvariablen direkt (Ladereihenfolge `.env < .env.local < Prozessumgebung`; `.env` unterstützt `$VAR`- / `${VAR}`-Expansion).
- **Benutzerdefinierte Dateipfade werden unterstützt**: Setzen Sie `APP_CONFIG_FILE`, um eine Konfigurationsdatei von einem anderen Pfad zu laden (relative Pfade werden relativ zum Deployment-Stammverzeichnis aufgelöst). Ohne diese Variable sucht NocoBase der Reihe nach nach `config.yml`, `config.yaml`, `config.toml` und `config.json`. In minimalen Container- oder PaaS-Setups können Sie ganz auf `config.yml` verzichten und alles über Umgebungsvariablen konfigurieren.
- **Dateiänderungen erfordern einen Neustart**: Starten Sie die Anwendung neu, nachdem Sie `config.yml`, `.env` oder Umgebungsvariablen geändert haben.

## Einstellungen, die Sie direkt in der Oberfläche bearbeiten können (ohne `config.yml` anzufassen)

Sobald die Anwendung läuft, werden Alltagseinstellungen der folgenden Module standardmäßig im Datenbank-Konfigurationsspeicher abgelegt. Administratoren können sie direkt unter **System settings** bearbeiten. Zugangsdaten werden automatisch verschlüsselt, einzelne Felder unterstützen **Reset to default**, und Änderungen synchronisieren sich automatisch über Multi-Instanz-Cluster hinweg (standardmäßig per Polling alle 30 Sekunden, ganz ohne Dateianpassungen pro Server):

| Seite unter System settings | Online bearbeitbare Einstellungen | Wirksamkeit |
| --- | --- | --- |
| [Erscheinungsbild](../foundation/appearance.md) (`/settings/appearance`) | App-Titel, Standardsprache, Logo / Favicon / Wasserzeichen, Standard-Farbschema und Theme, Sidebar-Variante und Footer | Sofort (Live) |
| [Authentifizierung](../foundation/authentication.md) (`/settings/authentication`) | Selbstregistrierung, Passwortrichtlinie und E-Mail-Reset, Sitzungsrichtlinie, OAuth- / SSO- / LDAP-Anmeldemethoden | Gängige Optionen sofort; tieferliegende Optionen nach Neustart |
| [API-Schlüssel](../foundation/api-keys.md) (`/settings/api-keys`) | Maximale und Standard-Gültigkeit persönlicher Schlüssel, Option „Same as my permissions“ (gleiche Berechtigungen wie ich) erlauben, Tage bis zur automatischen Deaktivierung bei Inaktivität | Sofort (Live) |
| [Benachrichtigungen](../foundation/notifications.md) (`/settings/notifications`) | In-App-Benachrichtigungen, E-Mail-Kanäle und gemeinsame Mailer, Webhooks, SMS- und Web-Push-Kanäle | Sofort (Live) |
| [E-Mail](../foundation/mail.md) (`/settings/mail`) | Gmail- / Microsoft-365- / IMAP- / SMTP-Anbieter, Synchronisierungsrichtlinien und Kontoeinstellungen | Sofort (Live) |
| [Geplante Aufgaben](../foundation/schedules.md) (`/settings/automation/schedules`) | Aufbewahrungsdauer der Ausführungsverläufe in Tagen, maximale gespeicherte Läufe pro Aufgabe und zugehörige Richtlinien | Sofort (Wechsel des Scheduler-Backends erfordert Neustart) |
| [CLI und MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Globaler MCP-Server-Schalter, globaler Schreibschutzmodus und freigegebener Modulumfang | Sofort (Live) |
| [Audit-Logs](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Aufbewahrungsdauer der Datenbank-Audit-Logs in Tagen | Sofort (Live) |

## Erweiterte Steuerung, gängige Befehle und Schutz der Master-Keys

### Vorrangreihenfolge und Betriebssperren

Wenn dieselbe Einstellung an mehreren Stellen definiert ist, gilt stets folgende Vorrangreihenfolge von der niedrigsten zur höchsten Priorität:

```text
Code-Standardwerte  <  config.yml  <  Online-Admin-Änderungen (Datenbank)  <  Umgebungsvariablen
```

Beachten Sie drei Regeln für den täglichen Betrieb:

- **Umgebungsvariablen sperren UI-Steuerelemente**: Wenn ein Container oder `.env` eine deklarierte Umgebungsvariable injiziert, überschreibt sie sowohl `config.yml` als auch Online-Änderungen, und das entsprechende Eingabefeld in System settings wird automatisch schreibgeschützt.
- **Einzelne Einträge sperren oder alle UI-Bearbeitungen deaktivieren**: Tragen Sie Pfade unter `config.locked` in `config.yml` ein, um Administratoren daran zu hindern, Compliance-Baselines in der Oberfläche zu ändern. Für strikte GitOps-Deployments, die keinerlei Online-Bearbeitung zulassen, setzen Sie `config.store.type` auf `none` (oder `APP_CONFIG_STORE=none`):

```yaml
config:
  store:
    type: database # Auf none setzen, um alle Online-UI-Bearbeitungen zu deaktivieren (behält vorhandene Store-Zeilen)
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

*(Das Deaktivieren von `store` löscht keine gespeicherten Überschreibungen in der Datenbank; beim Zurückschalten auf `database` werden sie wieder aktiv. Zum vollständigen Löschen führen Sie `pnpm nocobase config store clear` aus.)*

- **Statische Dateien instanzübergreifend konsistent halten**: Alle Knoten in einem Cluster sollten dieselbe `config.yml` (oder statische Umgebungsvariablen) sowie exakt dieselben `secrets.keys` teilen und pro Knoten lediglich `APP_CONFIG_NODE_ID` (sowie im manuellen Modus `SNOWFLAKE_WORKER_ID`) injizieren.

### Gängige Betriebsbefehle

Führen Sie in einem Quellcode-Verzeichnis `pnpm nocobase ...` aus; ersetzen Sie in einem Produktions-Build-Verzeichnis (`dist/`) das Präfix durch `node dist/cli/index.js ...`.

```bash
# 1. Gesundheitsprüfung vor dem Neustart (prüft Syntax, Pflichtschlüssel, Secrets und Nicht-SQLite-DB-Verbindung)
pnpm nocobase config check
pnpm nocobase config check --connect      # Zusätzlich SQLite-Verbindung prüfen
pnpm nocobase config check --no-connect   # Statische Offline-Prüfung ohne DB-Verbindung
pnpm nocobase config check --strict       # Bei Warnungen mit Exit-Code ungleich null beenden

# 2. Fehlerbehebung für „Änderung in config.yml greift nicht“ und Prüfung von Umgebungsvariablen
pnpm nocobase config get logging.level --explain
pnpm nocobase config list --status customized     # Alle online geänderten Einträge auflisten
pnpm nocobase config env --missing-required       # Fehlende Pflicht-Umgebungsvariablen prüfen

# 3. Werte sicher setzen oder eine Online-Überschreibung auf die config.yml-Baseline zurücksetzen
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level --target store

# 4. Multi-Instanz-Konfigurationssync und Drift-Prüfung
pnpm nocobase config status

# 5. Datenbank-Konfigurationsspeicher exportieren, importieren oder leeren (Leeren empfohlen nach Klonen einer DB in eine andere Umgebung)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

### `secrets.keys` schützen und rotieren

> [!IMPORTANT] Bestehende Master-Keys bei Upgrades und Migrationen stets aufbewahren
> Behalten Sie bei Versions-Upgrades oder Server-Migrationen stets Ihre vorhandenen `secrets.keys` bei und überschreiben Sie sie niemals mit `config init --force`. Befolgen Sie beim Rotieren von Master-Keys strikt diese vier Schritte:
>
> 1. Erzeugen Sie einen neuen 32-Byte-Hex-Schlüssel (`openssl rand -hex 32`), setzen Sie ihn mit einer höheren Versionsnummer an die **erste Stelle** von `secrets.keys` und **behalten Sie den alten Schlüssel dahinter bei**;
> 2. Führen Sie `pnpm nocobase secrets rotate --dry-run` aus, um eine Vorschau der neu zu verschlüsselnden Einträge zu erhalten;
> 3. Führen Sie `pnpm nocobase secrets rotate` aus, um gespeicherte Secrets mit dem neuen Schlüssel neu zu verschlüsseln (im laufenden Betrieb sicher ausführbar und bei Unterbrechung fortsetzbar);
> 4. Prüfen Sie mit `pnpm nocobase secrets status`, dass kein Eintrag mehr den alten Schlüssel verwendet, und entfernen Sie anschließend den alten Schlüssel.
>
> Ein Wechsel des aktiven Master-Keys macht bestehende Login-Sitzungen ungültig, sodass sich Benutzer neu anmelden müssen.

Meldet der Start nach dem Wiederherstellen eines Datenbank-Backups in einer neuen Umgebung `CONFIG_STORE_UNSEALABLE`, können die `secrets.keys` der neuen Umgebung versiegelte Online-Einstellungen aus der ursprünglichen Umgebung nicht entschlüsseln:

- **Ursprüngliche verschlüsselte Einstellungen behalten**: Hängen Sie den alten Schlüssel der Ursprungsumgebung an `secrets.keys` an und führen Sie die Rotation nach den vier obigen Schritten durch;
- **Ursprüngliche Online-Überschreibungen verwerfen**: Führen Sie `pnpm nocobase config store clear` aus, um alte Überschreibungen zu entfernen, oder speichern Sie die betroffenen Einstellungen unter System settings neu ab.

## Coding-Agent für Konfigurationsprüfungen und -änderungen nutzen

In Ihrem Anwendungsquellcode- oder Deployment-Verzeichnis können Sie einen lokalen Coding-Agenten beauftragen, schreibgeschützte Prüfungen durchzuführen oder Konfigurationsänderungen zu entwerfen (injizieren Sie Passwörter und Secrets stets über Umgebungsvariablen; fügen Sie sie niemals in Prompts ein):

```prompt
Bitte führe eine schreibgeschützte Prüfung der aktuellen Anwendungskonfiguration durch: Führe config check, config list --status customized und config env --missing-required aus und fasse alle Warnungen, fehlenden Variablen oder ausstehenden Neustart-Einträge zusammen, ohne config.yml oder die Datenbank zu ändern.
```

```prompt
Ich möchte die Produktionsdatenbank auf PostgreSQL umstellen und audit.retentionDays sowie apiKeys.personalMaxDays gegen Online-Bearbeitungen in der Oberfläche sperren. Gib mir den minimalen Diff für config.yml und die Verifizierungsschritte aus und injiziere das Passwort über Umgebungsvariablen, statt Klartext-Passwörter in irgendeine Datei zu schreiben.
```

## Weiterführende Dokumentation

- Branding, Erscheinungsbild und Standardsprache in der Oberfläche verwalten: [Erscheinungsbild](../foundation/appearance.md)
- Objektspeicher konfigurieren und Verbindungstests in der Oberfläche ausführen: [Dateispeicher](../foundation/file-storage.md)
- Produktiver Rollout und gemeinsame Cluster-Backends: [Überblick über das Produktions-Deployment](deployment/overview.md), [Überblick über Cluster-Deployments](cluster/overview.md)
- Alle 29 integrierten Abschnitte, Umgebungsvariablen und Fehlercode-Übersicht: [Entwickeln › Konfigurationsreferenz](../../develop/reference/configuration.md), [CLI-Referenz](../../develop/reference/cli.md)
- Vertiefung des 5-Schichten-Lademodells und Entwicklung eigener Konfigurationen: [Entwickeln › Konfiguration laden](../../develop/framework/configuration-loading.md), [Konfiguration](../../develop/app/server/configuration.md)
