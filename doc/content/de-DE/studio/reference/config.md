---
title: Konfigurationsreferenz
metaDescription: Referenz für das config.yml-Schema und Umgebungsvariablen von Studio zu Anwendungseinstellungen, Datenbanken, Authentifizierung, E-Mail, Web Push, Speicher, gehosteten Vorschauen, HTML-Sandboxing und Wartungsjobs.
---

Studio steuert seine öffentliche URL, Datenbankverbindung, Verschlüsselungsschlüssel, Benachrichtigungen, Dateispeicherung, isolierte HTML-Anhangsvorschauen und Hintergrund-Wartungsrichtlinien über `config.yml` im Bereitstellungsverzeichnis sowie optionale Umgebungsvariablen. Nutzen Sie diese Seite als verbindliche Referenz für den Produktivbetrieb und die Fehlerbehebung.

## Konfigurationsdatei und Umgebungsvariablen

Bei Docker-Bereitstellungen wird `config.yml` aus dem Bereitstellungsverzeichnis des Hosts nach `/app/config.yml` im Container eingebunden. Wie Sie die aktuelle Konfigurationsvorlage aus dem Studio-Image extrahieren, erfahren Sie unter [Studio bereitstellen](../setup/install.md).

- **In bestehende Abschnitte einfügen**: Ergänzen Sie neue Schlüssel unter den jeweiligen Top-Level-Blöcken, statt doppelte Schlüssel in derselben Datei anzulegen.
- **Keine Variableninterpolation**: Werte in `config.yml` werden wörtlich interpretiert – eine `${NAME}`-Syntax wird nicht aufgelöst. Übergeben Sie sensible Zugangsdaten über geschützte Umgebungsvariablen oder schränken Sie die Leserechte auf `config.yml` ein.
- **Änderungen übernehmen**: Erstellen Sie den Studio-Container nach einer Konfigurationsänderung neu (zum Beispiel mit Docker Compose):

```bash
docker compose up -d --force-recreate studio
```

### Überschreibungen per Umgebungsvariable

Unterstützte Umgebungsvariablen Ihrer Bereitstellungsplattform überschreiben die zugehörigen Felder in `config.yml`. Felder ohne zugeordnete Umgebungsvariable bleiben über `config.yml` konfiguriert. Beachten Sie, dass die `.env`-Datei von Docker Compose lediglich Werte innerhalb der Compose-Datei selbst interpoliert – reichen Sie Variablen explizit über `services.studio.environment` oder `env_file` an den Container durch.

| Umgebungsvariable | Zugehöriges `config.yml`-Feld oder Zweck |
| --- | --- |
| `APP_CONFIG_FILE` | Pfad zur Konfigurationsdatei (Image-Standard: `/app/config.yml`) |
| `APP_BASE_PATH` | Mount-Pfad der Anwendung (Image-Standard: `/main`) |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` | Bind-Host und Port (Image-Standard: `0.0.0.0` / `13000`) |
| `APP_PUBLIC_ORIGIN` | `app.publicOrigin` |
| `APP_SAMPLE_DATA` | `app.sampleData` |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.username` / `email` / `password` |
| `SECRETS_KEYS` | `secrets.keys`, im Format `2:<neuer-schluessel>,1:<alter-schluessel>` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` / `DB_FILENAME` | Primäre Datenbankeinstellungen unter `database.connections.main.*` |
| `MAILERS_DEFAULT` | `mailers.default` |
| `MAILERS_SYSTEM_PROVIDER` / `MAILERS_SYSTEM_HOST` / `MAILERS_SYSTEM_PORT` / `MAILERS_SYSTEM_SECURE` | `mailers.system.provider` / `host` / `port` / `secure` |
| `MAILERS_SYSTEM_USER` / `MAILERS_SYSTEM_PASSWORD` / `MAILERS_SYSTEM_API_KEY` | `mailers.system.auth.user` / `auth.pass` / `apiKey` |
| `MAILERS_SYSTEM_FROM` / `MAILERS_SYSTEM_REPLY_TO` / `MAILERS_SYSTEM_ENABLED` | `mailers.system.from` / `replyTo` / `enabled` |
| `WEB_PUSH_PRIVATE_KEY` / `WEB_PUSH_CONTACT` / `WEB_PUSH_PROXY_URL` | `push.privateKey` / `push.contact` / `push.proxyUrl` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `STUDIO_HTML_PREVIEW_ORIGIN` / `STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL` | `studio.htmlPreview.origin` / `studio.htmlPreview.allowExternalResources` |
| `STUDIO_MANAGER_IDLE_MINUTES` / `STUDIO_MANAGER_IDLE_SWEEP_MINUTES` | `studio.agents.managerIdleMinutes` / `managerIdleSweepMinutes` |
| `RELEASES_HOST_ENABLED` / `RELEASES_HOST_ARTIFACT_EXTRACT_TIMEOUT_MS` | `releases.host.enabled` / `releases.host.artifactWorker.timeoutMs` |
| `LOG_LEVEL` / `LOG_RETENTION_DAYS` / `LOG_MAX_TOTAL_MB` | `logging.level` / `logging.file.retentionDays` / `logging.file.maxTotalSizeMB` |

## Anwendung und Datenbank

### Anwendungs-URL, Oberfläche und Anfrageschutz

| Feld | Beschreibung |
| --- | --- |
| `app.publicOrigin` | Externe Browser-Origin ohne `/main` (z. B. `https://studio.example.com`); wird für Callbacks, E-Mail-Links, Web Push und Framing-Richtlinien der HTML-Vorschau verwendet |
| `app.sampleData` | Beispieldaten bei der Ersteinrichtung anlegen; für saubere Produktivbereitstellungen auf `false` setzen |
| `client.app.title` | In der Oberfläche angezeigter Anwendungstitel; alle Werte unter `client` werden an den Browser ausgeliefert – hinterlegen Sie hier niemals Geheimnisse |
| `client.app.defaultColorScheme` / `defaultTheme` | Standard-Farbschema (`light` / `dark` / `system`) und Theme-Voreinstellung, solange im Browser keine Präferenz gespeichert ist |
| `i18n.defaultLocale` | Standardsprache der Oberfläche (z. B. `de-DE` oder `zh-CN`); fehlt der Wert, wird Englisch verwendet |
| `api.bodyLimit` | Globales Größenlimit für API-Anfragekörper (z. B. `60mb`); standardmäßig deaktiviert, einzelne Routen können jedoch strengere Limits erzwingen |
| `api.timeout` | Timeout für API-Handler (z. B. `30s`); standardmäßig deaktiviert und unterbricht niemals laufende Streaming-Antworten |
| `api.rateLimit` | Ratenbegrenzung (`max` und `window`, z. B. `600` Anfragen pro `1m`; `/api/healthz` ist ausgenommen). Zählt pro Prozess und Client-IP – berücksichtigen Sie gemeinsame Proxy-IPs hinter einem Reverse-Proxy |
| `snowflake.workerId` | Eindeutige ganzzahlige Worker-ID pro Instanz beim parallelen Betrieb mehrerer Studio-Instanzen (Standard: `0`) |

### Datenbankverbindung

Für den Produktivbetrieb wird **PostgreSQL** empfohlen (mit deaktiviertem serverseitigem JIT; siehe [Studio bereitstellen](../setup/install.md)). Für schnelle lokale Tests genügt das standardmäßige **SQLite** aus der Vorlage. Studio unterstützt außerdem **KingbaseES** (muss im PostgreSQL-Kompatibilitätsmodus `DB_MODE=pg` laufen, nicht im Oracle-Modus, mit `dialect: kingbase`), **Oracle** (`dialect: oracle` mit `serviceName`) und **SQL Server** (`dialect: mssql`).

| Feld | Beschreibung |
| --- | --- |
| `database.default` | Name der Standardverbindung, in der Regel `main` |
| `database.connections.main.dialect` | Datenbankdialekt: `postgres`, `sqlite`, `kingbase`, `oracle` oder `mssql` |
| `database.connections.main` | Verbindungsparameter je nach Dialekt: `host`, `port`, `database`, `schema`, `username`, `password` und `ssl` |
| `database.connections.main.schemaManagement` | Muss für die primäre Datenbank von Studio auf `managed` bleiben |
| `database.connections.main.migrations.autoRun` | Auf `true` setzen, um Datenbankmigrationen beim Start automatisch auszuführen |
| `database.connections.main.seeds.autoRun` | Auf `true` setzen, um initiale Datenbank-Seeds beim Start automatisch auszuführen |

### Master-Verschlüsselungsschlüssel und Schlüsselrotation

| Feld | Beschreibung |
| --- | --- |
| `secrets.keys` | Liste aus `{ version, key }`-Einträgen in absteigender Versionsreihenfolge; der erste Eintrag ist der aktive Primärschlüssel für neue Verschlüsselungen und Sitzungsableitungen, während ältere Einträge bestehende Datensätze entschlüsseln |

Erzeugen Sie einen 64-stelligen Hex-Schlüssel mit `openssl rand -hex 32`. Sichern Sie stets die gesamte Liste `secrets.keys` – bei Verlust lassen sich verschlüsselte Git-Zugangsdaten, Laufzeitvariablen und Push-Abonnements nicht wiederherstellen.

**So rotieren Sie Schlüssel**: Stellen Sie einen neuen Schlüssel mit höherer Versionsnummer an den Anfang von `secrets.keys`, während die älteren Schlüssel darunter erhalten bleiben, führen Sie `pnpm nocobase secrets rotate` zur Neuverschlüsselung bestehender Geheimtexte aus und entfernen Sie alte Schlüssel erst nach Abschluss der Rotation. Beachten Sie, dass der Wechsel des aktiven Primärschlüssels alle aktiven Anmeldesitzungen ungültig macht, sodass sich Mitglieder erneut anmelden müssen.

## Authentifizierung, E-Mail und Push

| Feld | Beschreibung |
| --- | --- |
| `users.initialAdmin` | `username`, `email` und `password` des ersten Administrators; wird nur angewendet, wenn die Benutzertabelle leer ist – spätere Änderungen setzen bestehende Konten nicht zurück |
| `users.invitations.mailer` | Mailer-Name für Einladungs-E-Mails; fällt ohne Angabe auf `mailers.default` zurück |
| `auth.emailAndPassword` | Auf `enabled: true` für E-Mail/Passwort-Anmeldung setzen; für Team-Bereitstellungen `disableSignUp: true` und `autoSignIn: false` konfigurieren |
| `auth.passwordReset` | Auf `enabled: true` für Passwortwiederherstellung setzen, optional mit `mailer`; erfordert `app.publicOrigin` und einen funktionierenden `mailers`-Eintrag |
| `auth.session.storeSessionInDatabase` | Auf `true` setzen, um Anmeldesitzungen in der Datenbank zu speichern |
| `mailers.default` / `mailers.<name>` | Konfiguration für SMTP (`provider: smtp`, `host`, `port`, `secure`, `auth.user`, `auth.pass`, `from`) oder Resend (`provider: resend`, `apiKey`, `from`) |
| `notification.channels` | Deklaration der Benachrichtigungskanäle: integrierter Kanal `type: in-app` sowie optional `type: email`, `feishu-webhook` und `dingtalk-webhook`. Das alleinige Konfigurieren von `mailers` legt noch keinen E-Mail-Benachrichtigungskanal an |
| `push.privateKey` / `push.contact` / `push.proxyUrl` | 32-Byte-P-256-VAPID-Privatschlüssel, Betriebskontakt (`mailto:` oder `https://`) sowie optionaler HTTP-/HTTPS-/SOCKS5-Proxy für Web Push |

Vollständige, sofort einsetzbare Beispiele für SMTP, Resend und Web Push sowie Prüfschritte finden Sie unter [Benachrichtigungen](../admin/notifications.md).

<span id="previews-and-release-artifacts"></span>

## Dateispeicher und gehostete Umgebungen

### Datei- und Artefaktspeicher

| Feld | Beschreibung |
| --- | --- |
| `drive.default` / `drive.disks.<name>` | Standard-Upload-Disk (Standard: `local`) und Speicher-Treiber (`fs`, `s3`, `oss`) |
| `drive.disks.<name>.maxFileSizeMb` | Größenlimit pro Einzeldatei und Disk in MiB (positive Ganzzahl; Standard: `20`), gültig für Aufgaben-, Kommentar- und Konversationsanhänge |
| `agents.skills.disk` | Disk zur Speicherung von Skill-Dateien (Standard: `drive.default`); kopieren Sie `skills/blobs/` manuell, bevor Sie die Disk wechseln |
| `releases.artifact` | Speicherort für Release-Build-Artefakte (Standard: `/app/storage/releases/artifacts`, unabhängig von `drive.default`); unterstützt Verweise auf private `fs`- oder `s3`-Disks |
| `releases.maxArtifactSizeMB` | Maximale Größe eines einzelnen Release-Build-Artefakts in MiB (Standard: `256`) |

Treiberbeispiele und Schritte zur Migration auf Objektspeicher finden Sie unter [Speicherkonfiguration](storage.md).

### Vorschauen und gehostete Umgebungen

| Feld | Beschreibung |
| --- | --- |
| `releases.host.enabled` | Aktiviert den lokalen Dienst für gehostete Vorschauen |
| `releases.host.memoryBudget` | Speicherbudget für Zulassung und Kaltstart: `targetRatio` (Standard `0.85`), `appMemoryMb` (Standard `320`), `reserveMb` (Standard `0`); `restartHeapRatio` steuert das proaktive Recycling (Standard `0.7`) |
| `releases.host.artifactRead` | Timeouts beim Artefakt-Download: `idleTimeoutMs` (Standard `60000` ms) und `timeoutMs` (Standard `600000` ms) |
| `releases.host.artifactWorker.timeoutMs` | Timeout für Worker zur Archivprüfung und -entpackung (Standard `120000` ms) |
| `releases.host.maxActiveApps` | Optionale Obergrenze für gleichzeitig laufende Apps (bleibt weiterhin durch das Speicherbudget begrenzt) |
| `releases.host.launchPrefix` | Befehlspräfix für Vorschauprozesse, z. B. zum Wechsel auf einen isolierten Betriebssystem-Benutzer ohne Leserechte auf Studio-Konfigurationsdateien |
| `releases.docker` | Auf `enabled: true` setzen für Docker-gehostete Umgebungen mit festen Ingress-Ports und Container-Isolation |
| `studio.releases.previewPublicUrl` | Dedizierte Domain-Vorlage für Vorschau-Apps, z. B. `https://studio-preview.example.com/{appId}/` |
| `studio.releases.previewEnvironment` | Auf `false` setzen, um das automatische Anlegen der Standard-Vorschauumgebung bei der Initialisierung zu überspringen |

Betriebspraktiken für gehostete Vorschauen und Docker-Umgebungen finden Sie unter [Gehostete Umgebungen](../admin/environments.md).

<span id="html-file-previews"></span>

## Isolierte Vorschauen für HTML-Anhänge

`.html`- und `.htm`-Dateien, die in Aufgaben, Kommentaren, Konversationen oder der Wissensdatenbank hochgeladen wurden, lassen sich direkt online in den Ansichten **Page** und **Source** betrachten (Dateien über 10 MB stehen ausschließlich zum Download bereit).

- **Standardmäßiger statischer Fallback**: Ist `studio.htmlPreview.origin` nicht gesetzt, rendert Studio HTML im **statischen Modus** – sämtliche Skripte sind deaktiviert, nur Inline-Styles sowie `data:`-/`blob:`-Medien sind zulässig und Link-Navigationen werden blockiert.
- **Dedizierte Sandbox-Origin für Skripte**: Damit interaktive Prototypen oder HTML-Berichte Inline-Skripte sicher ausführen können, während Anmelde-Cookies, Local Storage und API-Zugriffe von Studio vollständig isoliert bleiben, weisen Sie eine dedizierte Vorschau-Origin mit einem von `app.publicOrigin` abweichenden Hostnamen zu (empfohlen wird eine eigene Root-Domain wie `https://preview.studio-usercontent.com`; eine eigene Subdomain derselben Root-Domain funktioniert nur, wenn keine Wildcard-Cookies für die übergeordnete Domain gesetzt sind):

```yaml
studio:
  htmlPreview:
    origin: https://preview.studio-usercontent.com   # Überschreibbar über STUDIO_HTML_PREVIEW_ORIGIN
    ticketTtlSeconds: 300                            # Gültigkeitsdauer des Vorschau-Tickets in Sekunden (Standard: 300)
    allowExternalResources: false                    # Überschreibbar über STUDIO_HTML_PREVIEW_ALLOW_EXTERNAL
```

| Feld | Standard | Beschreibung |
| --- | --- | --- |
| `studio.htmlPreview.origin` | Leer (statischer Fallback) | Dedizierte Sandbox-Vorschau-Origin (Schema, Hostname, optionaler Port); der Hostname muss sich von `app.publicOrigin` unterscheiden |
| `studio.htmlPreview.ticketTtlSeconds` | `300` | Gültigkeitsdauer in Sekunden für einmalig verwendbare, signierte Vorschau-Tickets. **Open in new tab** und **Copy link** teilen die Datei-URL von Studio und stellen bei jedem Öffnen anhand der Berechtigungen der betrachtenden Person ein neues Ticket aus |
| `studio.htmlPreview.allowExternalResources` | `false` | Bei `true` dürfen isolierte Seiten externe CDN-Skripte, Stylesheets, Bilder, Schriftarten und Medien über `https:` laden. Unverschlüsselte `http:`-Ressourcen, Netzwerkanfragen (`fetch`/XHR/WebSocket) und Formularübermittlungen bleiben blockiert |

### Anforderungen an den Reverse-Proxy

Leiten Sie die dedizierte Vorschau-Domain an denselben Studio-Serverprozess weiter und beachten Sie dabei zwei Regeln:

1. **Ursprünglichen `Host`-Header erhalten**, damit Studio Vorschauanfragen am Edge sauber vom Hauptseiten-Traffic trennen kann.
2. **Wurzelpfad und alle Unterpfade weiterleiten** – Vorschau-URLs werden immer unter dem Root-Pfad `GET /preview/<ticket>` ohne das Präfix `/main` ausgeliefert. Auf dem Vorschau-Hostnamen antwortet Studio **ausschließlich auf `GET /preview/<ticket>`**; alle anderen Pfade sowie WebSocket-Upgrade-Anfragen liefern `404` und setzen niemals Cookies.

Nginx-Beispiel (unter der Annahme, dass Studio auf `127.0.0.1:13000` lauscht):

```nginx
server {
  listen 443 ssl;
  server_name preview.studio-usercontent.com;
  # ssl_certificate ...;
  location / {
    proxy_pass http://127.0.0.1:13000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

## Geplante Wartung und Hintergrunddienste

### Agenten-Läufe, Dispatch und Git-Überschreibungen

| Feld | Beschreibung |
| --- | --- |
| `studio.agents.queuedExpiryHours` | Ablaufdauer für eingereihte Aufgaben (Standard: `24` Stunden; `0` wartet unbegrenzt) |
| `studio.agents.managerIdleMinutes` | Leerlauf-Schwellenwert für die Wiederherstellung des Lead-Agenten (Standard: `15` Minuten; `0` deaktiviert die automatische Wiederherstellung) |
| `studio.agents.managerIdleSweepMinutes` | Prüfintervall für inaktive Lead-Agenten (Standard: `5` Minuten; muss positiv sein) |
| `agents.runs.retentionDays` | Aufbewahrungsdauer für abgeschlossene Lauf-Ereignisse und Prompt-Snapshots (Standard: `14` Tage; `0` speichert unbegrenzt) |
| `agents.conversations.archivedRetentionDays` | Aufbewahrungsdauer für archivierte Konversationen (Standard: `30` Tage; `0` speichert unbegrenzt) |
| `studio.git.apiBaseUrls` | Überschreibung der REST-API-Basis-URLs pro Hostname für selbst gehostete Git-Plattformen; weglassen, wenn die Standardpfade funktionieren |

### Hintergrundjobs, Echtzeitereignisse und Protokollierung

- **Interne Hintergrundjobs (`jobs`)**: Verwendet standardmäßig ein In-Memory-Backend innerhalb eines Prozesses (`memory`), das beim Starten und Herunterfahren mit `storage/jobs` synchronisiert wird. Multi-Instanz-Bereitstellungen müssen auf Redis umstellen (`jobs.default: redis`, mit `adapter: redis`, Verbindungsdaten und `namespace` unter `jobs.backends.redis`, aktivierter Redis-AOF/RDB-Persistenz und `maxmemory-policy` auf `noeviction`).
- **Echtzeit-Ereignisverteilung (`realtime`)**: Verwendet bei Einzelinstanzen standardmäßig eine In-Process-Verteilung. Multi-Instanz-Bereitstellungen müssen `realtime.broker` (`adapter: redis`) mit demselben `namespace` auf allen Instanzen konfigurieren.
- **Server-Protokollierung (`logging`)**: Steuert Log-Persistenz und Umfang von Diagnoseexporten über `logging.level` (Standard: `info`), `logging.file` (`enabled: true`, `retentionDays: 7`, `maxFileSizeMB: 10`, `maxTotalSizeMB: 500`), `logging.loggers.request.file.name` (Standard: `request`) und `logging.console` (`enabled`, `pretty`). Details zu Log-Export und Schwärzung finden Sie unter [Diagnoseprotokolle](../admin/logs.md).
