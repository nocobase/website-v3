---
title: "Anwendungskonfiguration"
metaDescription: "Starten Sie mit der bei der Installation erzeugten config.yml, lernen Sie den Laufzeit-Konfigurationsspeicher (config.store.type=database) kennen, sehen Sie, welche Einstellungen online bearbeitbar sind, und beherrschen Sie das vierschichtige Vorrangmodell, Betriebssperren, CLI-Befehle sowie die Rotation von secrets.keys."
---

Die Anwendungskonfiguration steuert, wie NocoBase 3 läuft – von Datenbankverbindungen, Master-Verschlüsselungsschlüsseln und Dateispeicher bis hin zu Erscheinungsbild, Anmeldemethoden und Benachrichtigungskanälen. Diese Anleitung führt Sie in genau der Reihenfolge durch das Thema, in der es Ihnen nach der Installation begegnet.

## Installation und config.yml

Beim Erstellen und Initialisieren einer Anwendung erzeugt NocoBase im Projektstamm eine Datei `config.yml` (zusammen mit der kommentierten Referenzvorlage `config.example.yml`). Fehlt sie, erzeugen Sie sie mit `pnpm nocobase config init`.

Die Bereiche in `config.yml`, mit denen Sie am häufigsten arbeiten, sind:

| Abschnitt | Zweck |
| --- | --- |
| `app.publicOrigin` | Öffentliches Schema, Host und Port aus Sicht des Browsers (ohne Mount-Pfad wie `/main`), verwendet für Callbacks und Links |
| `database` | Standard-Datenbankdialekt und Verbindung (SQLite, PostgreSQL, MySQL usw.); vor dem ersten Start erforderlich |
| `secrets.keys` | Master-Keys zum Ableiten von Session-Secrets und zum Verschlüsseln gespeicherter sensitiver Einstellungen |
| `users.initialAdmin` | Erster Administratorkonto-Eintrag, der nur beim Seeding einer leeren Benutzertabelle angelegt wird (spätere Änderungen setzen bestehende Benutzer nicht zurück) |
| `drive` | Dateispeicher-Laufwerke – standardmäßig lokales `storage/` oder in Produktion S3 / Alibaba Cloud OSS (siehe [Dateispeicher](../foundation/file-storage.md)) |
| `logging` / `api` | Log-Level und Rotation, Limits für Request-Bodys, Timeouts und Rate-Limits |
| `config` | Laufzeit-Konfigurationsspeicher, schreibgeschützte Sperren über `config.locked` und Einstellungen zur Multi-Instanz-Synchronisierung |

Beachten Sie beim Bearbeiten von `config.yml` drei Regeln:

- **Niemals in Git committen**: `config.yml` enthält in der Regel Datenbankpasswörter und Master-Keys; belassen Sie die Datei ausschließlich in der jeweiligen Zielumgebung.
- **YAML expandiert kein `${VAR}`**: Ein Eintrag `${DB_PASSWORD}` in `config.yml` wird als wörtlicher Text gespeichert. Um Werte aus der Umgebung einzuspeisen, setzen Sie die deklarierte Umgebungsvariable direkt (`pnpm nocobase config env` listet alle unterstützten Namen auf).
- **Vor dem Neustart validieren**: Änderungen auf Startebene erfordern einen Neustart; prüfen Sie Syntax, Regeln und Datenbankverbindung vorher mit `pnpm nocobase config check`.

## Laufzeit-Konfigurationsspeicher aktivieren

Allein mit `config.yml` erfordert jede Änderung am App-Titel, an Anmeldeoptionen oder an E-Mail-Kanälen eine Dateibearbeitung auf dem Server samt Neustart. Damit Administratoren **Einstellungen online bearbeiten** können – persistent über Neustarts hinweg und synchronisiert zwischen Instanzen –, nutzt NocoBase einen Laufzeit-Konfigurationsspeicher (Store).

Offizielle Vorlagen registrieren `@nocobase/app-plugin-config` mit einer Standard-Datenbankverbindung, sodass **`database` standardmäßig aktiv ist**. In eigenen Setups oder bei expliziter Konfiguration tragen Sie dies in `config.yml` ein:

```yaml
config:
  store:
    type: database # Standardmäßig aktiv; auf none setzen, um Online-Bearbeitung zu deaktivieren
```

Alternativ lässt sich das Verhalten über `APP_CONFIG_STORE=database` oder `APP_CONFIG_STORE=none` umschalten. Wichtige Eigenschaften:

- **Secrets werden automatisch verschlüsselt**: Online gespeicherte sensitive Werte (SMTP-Passwörter, OAuth-Secrets, Web-Push-Private-Keys) werden vor dem Speichern in der Datenbank mit `secrets.keys` versiegelt und in UI sowie CLI maskiert dargestellt – halten Sie `secrets.keys` daher stets konfiguriert und gesichert.
- **Multi-Instanz-Synchronisierung**: Sobald eine Instanz eine Änderung speichert, übernehmen andere Instanzen die neue Revision standardmäßig alle 30 Sekunden per Polling (`config.sync.pollIntervalMs`) – oder sofort, wenn ein gemeinsamer Notifier-Adapter (`config.notifier.adapter`) konfiguriert ist.
- **Externe Konfigurationszentren**: Neben dem eingebauten `database`-Store können Plugins externe Backends wie Nacos oder Consul registrieren.
- **Deaktivieren erhält gespeicherte Einträge**: Das Umstellen von `config.store.type` auf `none` pausiert Online-Überschreibungen und fällt auf `config.yml` zurück, ohne die gespeicherten Zeilen in der Datenbank zu löschen – beim erneuten Aktivieren greifen sie wieder. Zum endgültigen Löschen nutzen Sie `pnpm nocobase config store clear`.

## Online bearbeitbare Einstellungen

Bei aktiviertem Store verwaltet jede Funktion ihre beschreibbaren Einstellungen direkt auf der jeweiligen Seite unter **System settings** im Rahmen ihrer eigenen Zugriffsrechte:

| Seite unter System settings | Online bearbeitbar | Wirksamkeit |
| --- | --- | --- |
| [Erscheinungsbild](../foundation/appearance.md) (`/settings/appearance`) | App-Titel, Standardsprache, Logos / Favicon / Wasserzeichen, Standard-Farbschema & Theme, Sidebar-Layout & Footer | Sofort (Live) |
| [Authentifizierung](../foundation/authentication.md) (`/settings/authentication`) | Schalter für E-Mail/Passwort-Registrierung und -Anmeldung, Passwort-Reset, OAuth- / SSO- / LDAP-Authentifikatoren | Gängige Optionen sofort; tieferliegende Optionen nach Neustart |
| [API-Schlüssel](../foundation/api-keys.md) (`/settings/api-keys`) | Maximale/Standard-Gültigkeit persönlicher Schlüssel, Option „gleiche Berechtigungen wie ich“, automatische Deaktivierung bei Inaktivität | Sofort (Live) |
| [Benachrichtigungen](../foundation/notifications.md) (`/settings/notifications`) | In-App-Posteingang, E-Mail-Kanäle & Mailer, Webhooks, SMS- und Web-Push-Kanäle | Sofort (Live) |
| [Postfächer](../foundation/mail.md) (`/settings/mail`) | Mail-Anbieter (OAuth / IMAP / SMTP), Synchronisierungsintervall und Batch-Einstellungen | Sofort (Live) |
| [Zeitpläne](../foundation/schedules.md) (`/settings/automation/schedules`) | Aufbewahrungsdauer der Ausführungsverläufe und maximale Läufe pro Zeitplan | Sofort (Backend-Wechsel erfordert Neustart) |
| [CLI und MCP](../foundation/cli-and-mcp.md) (`/settings/mcp`) | Bereitstellung der App als MCP-Server, Anfragelimits und erlaubte Tools | Sofort (Live) |
| [Audit-Logs](../foundation/audit-logs.md) (`/settings/system/audit-logs`, Enterprise) | Aufbewahrungsdauer der Audit-Logs in Tagen | Sofort (Live) |

Einige wenige beschreibbare Einstellungen ohne eigene Oberfläche (etwa `logging.level` oder `concurrency.default`) lassen sich ebenfalls online per `pnpm nocobase config set` ändern. Jede Online-Überschreibung kann jederzeit über **Reset to default** in der UI oder `pnpm nocobase config unset <path>` zurückgesetzt werden – **versuchen Sie nicht, eine Überschreibung durch das Speichern einer leeren Zeichenkette aufzuheben**.

## Konfigurationsebenen und Überschreibungsreihenfolge

Wenn Code-Standardwerte, `config.yml`, der Laufzeit-Store und Umgebungsvariablen zusammenwirken, zeigt das folgende Diagramm die Schichtung und welche Ebene Vorrang hat:

::figure config-layers | Konfigurationsebenen und Zuständigkeiten in NocoBase 3

### Vier Ebenen und drei Berechtigungsstufen

Die Ebenen werden von **links nach rechts (niedrigste bis höchste Priorität)** zusammengeführt; spätere Ebenen überschreiben frühere:

1. **Code-Standardwerte (`server/config/*.ts`)**: Definieren die eingebauten Standardwerte und ordnen jede Einstellung einer von drei Stufen zu (Betreiber können Rechte einschränken, aber niemals lockern):
   - **Bootstrap**: Erforderlich vor dem Aufbau der Datenbankverbindung (`database`, `secrets`, `server`, `config`, `snowflake`) – **niemals online bearbeitbar**;
   - **Schreibgeschützt (Standard)**: Statische Deployment-Einstellungen (`app.publicOrigin`, `drive`, `api`) – ausschließlich über `config.yml` oder Umgebungsvariablen konfigurierbar;
   - **Beschreibbar**: Ausdrücklich für Änderungen zur Laufzeit über UI oder CLI freigegeben, sofern ein Store aktiv ist.
2. **`config.yml`**: Die vom Betrieb verwaltete Deployment-Baseline. Enthält Bootstrap- und schreibgeschützte Schlüssel sowie optional Basiswerte für beschreibbare Schlüssel.
3. **Store (standardmäßig `database` oder ein externes Plugin-Backend)**: Die Laufzeit-Überlagerung, die **ausschließlich beschreibbare Schlüssel speichert, die tatsächlich online geändert wurden**. Nach einem Reset oder `unset` greifen wieder `config.yml` oder die Code-Standardwerte.
4. **Umgebungsvariablen (`ENV`)**: Höchste Priorität – überschreiben sowohl `config.yml` als auch den Store (ideal für Container-Secrets oder Notfall-Überschreibungen). Ausgelesen werden ausschließlich explizit deklarierte Variablennamen; überschriebene Felder erscheinen in der UI schreibgeschützt.

*(Hinweis: Offline-CLI-Aufrufe können zusätzlich eine flüchtige `runtime`-Überschreibung für einen einzelnen Prozess anwenden, die niemals auf die Festplatte geschrieben wird.)*

### Zwei Betriebsmodi: aufgeteilt vs. rein statisch

- **Aufgeteilter Modus (Standard, empfohlen)**: Belassen Sie `config.store.type: database`. Der Betrieb verwaltet Datenbanken, Master-Keys, Speicher und Starteinstellungen in `config.yml` (oder Container-Umgebungsvariablen), während Administratoren Erscheinungsbild, Anmeldung, Benachrichtigungen und Mail online mit automatischer Verschlüsselung und Multi-Instanz-Sync pflegen.
- **Rein statischer Modus (optional)**: Setzen Sie `config.store.type: none` (oder `APP_CONFIG_STORE=none`). Ideal für strikte GitOps-Workflows, in denen Laufzeitänderungen unerwünscht sind – jede benutzerdefinierte Einstellung liegt in `config.yml` und Umgebungsvariablen und wird beim Neustart ohne Drift wirksam.

In minimalen Container- oder PaaS-Umgebungen können Sie auf `config.yml` auch vollständig verzichten und ausschließlich über Umgebungsvariablen in Kombination mit dem Store starten.

### Betriebssperren, ENV-Überschreibungen und Fehlerbehebung

- **Beschreibbare Schlüssel sperren (`config.locked`)**: Um zu verhindern, dass Administratoren bestimmte beschreibbare Einstellungen online ändern, tragen Sie deren Pfade in `config.yml` ein:

```yaml
config:
  locked:
    - audit.retentionDays
    - apiKeys.personalMaxDays
```

Gesperrte Felder werden sowohl in der UI als auch für Schreibzugriffe auf den Store schreibgeschützt.

- **Warum greift meine Änderung in `config.yml` nicht?** Meist liegt entweder eine Online-Überschreibung im Datenbank-Store vor oder eine Umgebungsvariable übersteuert den Wert. Eine einzige Explain-Abfrage zeigt den Wert jeder Ebene und welche Ebene gewinnt:

```bash
pnpm nocobase config get logging.level --explain
```

Überschreibt der Store Ihre Baseline, entfernen Sie die Überschreibung mit `pnpm nocobase config unset logging.level --target store`, um auf `config.yml` zurückzufallen.

- **Tipp für Multi-Instanz-Setups**: Pflegen Sie keine separaten `config.yml`-Dateien pro Server – teilen Sie eine identische `config.yml` (oder ein einheitliches ENV-Set) im gesamten Cluster, injizieren Sie nur instanzspezifische Variablen (`APP_CONFIG_NODE_ID`, `SNOWFLAKE_WORKER_ID`) und überlassen Sie die Synchronisierung von Laufzeitänderungen dem gemeinsamen Store.

## Gängige CLI-Befehle und Schlüsselrotation

Führen Sie `pnpm nocobase ...` in einem Quellcode-Projekt aus (bzw. `node dist/cli/index.js ...` in einem gebauten Produktions-Bundle):

```bash
# 1. Prüfung vor dem Start (Konfigurationsregeln, Pflichtfelder und DB-Verbindung)
pnpm nocobase config check

# 2. Wirksame Werte/Quellen prüfen und fehlende Pflicht-Umgebungsvariablen anzeigen
pnpm nocobase config get <path> --explain
pnpm nocobase config env --missing-required

# 3. Sicher ändern oder zurücksetzen (--target auto leitet beschreibbare Schlüssel an den Store, andere an config.yml)
pnpm nocobase config set logging.level=debug --dry-run
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config unset logging.level

# 4. Multi-Instanz-Synchronisierung, ausstehende Neustarts und Konfigurations-Drift prüfen
pnpm nocobase config status

# 5. Laufzeit-Store exportieren, importieren oder leeren (nach dem Klonen einer DB in eine andere Umgebung leeren)
pnpm nocobase config store export --file config-store.json
pnpm nocobase config store import config-store.json --dry-run
pnpm nocobase config store clear
```

> [!IMPORTANT]
> **`secrets.keys` rotieren**: Setzen Sie den neuen Schlüssel mit höherer Versionsnummer (erzeugt mit `openssl rand -hex 32`) in `secrets.keys` an die erste Stelle und **behalten Sie den alten Schlüssel zunächst bei** (ENV-Format: `SECRETS_KEYS=2:<new>,1:<old>`). Führen Sie `pnpm nocobase secrets rotate --dry-run` und anschließend `pnpm nocobase secrets rotate` aus, um gespeicherte Secrets neu zu verschlüsseln, und prüfen Sie das Ergebnis mit `pnpm nocobase secrets status`, bevor Sie den alten Schlüssel entfernen. Ein Wechsel des aktuellen Schlüssels macht aktive Sitzungen ungültig, sodass sich Benutzer neu anmelden müssen.

Meldet das Protokoll nach dem Wiederherstellen einer Datenbank in einer anderen Umgebung `CONFIG_STORE_UNSEALABLE`, kann die `secrets.keys`-Konfiguration der Zielumgebung die andernorts versiegelten Werte nicht entschlüsseln – stellen Sie den ursprünglichen Schlüssel wieder her und rotieren Sie ihn, oder ersetzen bzw. leeren Sie die Einträge mit `config set --target store --from-env` oder `config store clear`.

## Weiterführende Dokumentation

- Branding und Standardsprache online anpassen: [Erscheinungsbild](../foundation/appearance.md)
- Lokale Laufwerke und Objektspeicher einrichten: [Dateispeicher](../foundation/file-storage.md)
- Produktiver Rollout und Multi-Instanz-Betrieb: [Produktions-Deployment](deployment/overview.md) und [Cluster-Deployment](cluster/overview.md)
- Vollständige Konfigurationsfelder, Umgebungsvariablen und CLI-Referenz: [Konfigurationsreferenz](../../core/reference/configuration.md) und [CLI-Referenz](../../core/reference/cli.md)
- Eigene Konfigurationsabschnitte oder externe Store-Backends im Code definieren: [Entwicklung der Anwendungskonfiguration](../../core/developing-apps/configuration-and-settings.md)
