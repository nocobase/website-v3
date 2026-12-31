---
title: Konfigurationsreferenz
metaDescription: "Nachschlagewerk für alle serverseitigen Konfigurationsabschnitte der NocoBase-3-Standardvorlage, config.*-Speicher- und Sperrschlüssel, client.*-Erscheinungsbild-Schlüssel, Umgebungsvariablen, Laufzeit-Funktionsmatrix sowie CONFIG_*-Fehler- und Warncodes."
---

Diese Seite dient als Nachschlagewerk für die Standardvorlage von NocoBase 3 (`@nocobase/app-template-default`): integrierte Abschnitte, `config.*`-Speichereinstellungen, `client.*`-Schlüssel für das Erscheinungsbild, Umgebungsvariablen, Laufzeitfähigkeiten sowie Fehler- und Warncodes. Die aktuellen Metadaten einer installierten Anwendung prüfen Sie mit `pnpm nocobase config manifest --json` und `pnpm nocobase config variables --json`.

| Ihr Ziel | Weiterlesen |
| --- | --- |
| `config.yml` und Umgebungsvariablen bearbeiten sowie Schlüssel fürs Deployment rotieren | [Handbuch > Konfiguration](../../manual/operations/configuration.md) |
| Laufzeit-editierbare Konfiguration auf dem Server deklarieren, lesen und bereitstellen | [Server > Konfiguration](../app/server/configuration.md) |
| Standardwerte unter `client/config/` deklarieren und zweikanalige Browser-Konfiguration lesen | [Client > Konfiguration](../app/client/configuration.md) |
| Beidseitige Zero-Template-Konfiguration, dynamische Varianten und Upgrade-Migrationen in einem Plugin ausliefern | [Plugins entwickeln > Konfigurationserweiterungen](../plugins/extensions/configuration.md) |
| Konfigurationsgrenzen und Aufbewahrung bei Deinstallation in einem Enterprise-Portal definieren | [Portale entwickeln > Konfigurationserweiterungen](../portal/extensions/configuration.md) |
| Das 5-Schichten-Merging, die Abgleichs-Engine und die Cluster-Synchronisation verstehen | [Framework > Konfigurationsladen](../framework/configuration-loading.md) |
| Alle 29 integrierten Vorlagenabschnitte, Umgebungsvariablen und Fehlercodes nachschlagen | **Konfigurationsreferenz (diese Seite)** |

## Laufzeitspeicher und Sperren (`config.*`)

Der Abschnitt `config` wird automatisch von der Laufzeit über `defineConfigStoreSettings` registriert (`bootstrap: true`, stets schreibgeschützt); deklarieren Sie ihn nicht erneut in `server/config/index.ts`. Er nutzt standardmäßig `database`, sofern `@nocobase/app-plugin-config` registriert ist und eine Standard-DB-Verbindung existiert, und fällt andernfalls auf `none` zurück.

| Pfad | Standard | Umgebungsvariable | Zweck |
| --- | --- | --- | --- |
| `config.store.type` | `database` | `APP_CONFIG_STORE` | Aktives Speicher-Backend: `database`, ein anderer registrierter Store-Name oder `none` (ein Wechsel bewahrt vorhandene Store-Zeilen) |
| `config.locked` | `[]` | — | Durch Betreiber eingefrorene Punkt-Pfade oder Glob-Muster; gesperrte Pfade sind in Einstellungsoberflächen und bei `store`-Schreibvorgängen schreibgeschützt |
| `config.notifier.adapter` | `inProcess` | — | Name des instanzübergreifenden Änderungs-Notifiers (`inProcess` wirkt nur lokal; registrieren Sie für Cluster einen gemeinsamen Adapter) |
| `config.sync.pollIntervalMs` | `30000` | `APP_CONFIG_SYNC_POLL_MS` | Fallback-Abfrageintervall für Revisionen in Millisekunden (`0` deaktiviert das Polling) |
| `config.node.id` | Generiert | `APP_CONFIG_NODE_ID` | Eindeutige Instanzkennung in `configNodes` und `config status` (1–100 Zeichen entsprechend `[\w.:-]`) |

## Integrierte Server-Konfigurationsabschnitte

Die Standardvorlage registriert 28 Abschnitte in `server/config/index.ts` (insgesamt 29 einschließlich des automatisch registrierten Abschnitts `config`):

| Abschnitt | Bootstrap | Zur Laufzeit beschreibbarer Bereich | Zweck |
| --- | --- | --- | --- |
| `config` | Ja | Keiner | Backend des Laufzeitspeichers, Pfadsperren, Änderungs-Notifier und Multi-Instanz-Synchronisation |
| `server` | Ja | Keiner | HTTP-Bind-`host` (`127.0.0.1`), `port` (`13000`) und `startLog` (`true`) |
| `database` | Ja | Keiner | `default` (`main`) sowie `connections.<name>` für Dialekt, Zugangsdaten, Pool und `schemaManagement` (`managed` / `external`) |
| `secrets` | Ja | Keiner | `keys` (versioniert als `version:key`, aktiver Schlüssel zuerst) für AES-256-GCM-Versiegelung und abgeleitete Modulschlüssel |
| `snowflake` | Ja | Keiner | 53-Bit-sichere Ganzzahl-Snowflake-`workerId` (`0` bis `31`) und `epoch` |
| `app` | Nein | Keiner | `publicOrigin` (browserseitige Origin ohne Mount-Pfad), `sampleData` und `testData` |
| `api` | Nein | Beschreibbar (`restart`) | Globales `/api`-`bodyLimit`, `timeout` und `rateLimit` (`max`, `window`), standardmäßig aus |
| `apiKeys` | Nein | Beschreibbar (`live`) | `allowSameAsMe`, `personalMaxDays`, `personalDefaultDays`, `idleDisableDays` |
| `auth` | Nein | Teilweise beschreibbar | Auth-Secret, `emailAndPassword.disableSignUp`, `passwordReset.*`, dynamische `authenticators.*` |
| `authorization` | Nein | Keiner | Rollen-Berechtigungssätze (`rootSet`, `defaultSet`) und Optionen für Datenregel-Plugins |
| `session` | Nein | Keiner | Session-Secret, Cookie-Flags und Session-Backend (`memory`, `fs`, `redis`, `null`) |
| `users` | Nein | Keiner | `initialAdmin` (`username`, `email`, `password`), wird nur angewendet, wenn die Benutzertabelle leer ist |
| `client` | Nein | Vollständig beschreibbar (`live`) | In den Browser injiziertes Erscheinungsbild, Einstellungseinstieg und Layout-Optionen (siehe nächster Abschnitt) |
| `i18n` | Nein | `defaultLocale` (`live`) | Standardsprache der Anwendung (`en-US`) und unterstützte Sprachen |
| `spa` | Nein | Keiner | `viteDevUrl` (Vite-Dev-Proxy-URL; `false` oder `0` liefert gebaute Assets direkt aus) |
| `logging` | Nein | `level` (`live`); Konsolen- und Dateioptionen (`restart`) | Log-Level, Konsolenformatierung und Dateirotation (`retentionDays`, `maxFileSizeMB`, `maxTotalSizeMB`) |
| `audit` | Nein | `retentionDays` (`live`) | Audit-Transports, Schwärzung und Aufbewahrungstage für das Enterprise-Datenbank-Auditing |
| `drive` | Nein | `default` (`live`); `disks.*` (dynamisch, `live`; `local` geschützt, nur `maxFileSizeMb` änderbar) | Dateispeicher-Datenträger (`fs`, `s3`, `oss` sowie Typen aus Plugins) und Standarddatenträger |
| `caching` | Nein | Keiner | Standard-Provider für Cache-Namespaces (In-Memory oder Enterprise Redis) |
| `concurrency` | Nein | `default` (`live`) | Concurrency-Lock-Backend (lokales `mutex` oder Enterprise Redis) |
| `queue` | Nein | Keiner | Queue-Backend (`inMemory` oder Enterprise Redis) und Kanaloptionen |
| `jobs` | Nein | Keiner | Backend des Hintergrundjob-Executors (`memory` oder Enterprise Redis) und Worker-Optionen |
| `scheduler` | Nein | Aufbewahrung (`live`); `jobs` / `autoPrune` (`restart`) | Aufbewahrung des Ausführungsverlaufs geplanter Aufgaben, automatische Bereinigung und Executor-Schalter |
| `messageBroker` | Nein | Keiner | Broker-Backends, logische Bindungen, Outbox-/Inbox-Polling und Enterprise RabbitMQ |
| `realtime` | Nein | Keiner | WebSocket-Backend, Verbindungslimits, Heartbeat und Enterprise-Redis-Fan-out |
| `mailers` | Nein | Dynamische Einträge (`live`) | Gemeinsamer E-Mail-Versand (`default` und benannte Mailer für Benachrichtigungen und Passwort-Zurücksetzung) |
| `notification` | Nein | `channels.*` (dynamisch, `live`) | Benachrichtigungskanäle (E-Mail, SMS, Webhooks, WeCom, Feishu/DingTalk sowie Pro-Kanäle) |
| `push` | Nein | Keiner | Web-Push-VAPID-Schlüssel und Subject |
| `agents` | Nein | Teilweise beschreibbar | Laufzeitlimits für In-App-Agenten, Konversationsrichtlinien, MCP-Server und CLI-Freigabe |

> [!NOTE]
> Optionale vorinstallierte Plugins (wie `mail` aus `@nocobase/app-plugin-mail`) registrieren ihre integrierte `config`-Deklaration automatisch bei der Aktivierung über `pnpm nocobase plugin register`; der Host muss `server/config/<name>.ts` nur anlegen, wenn Standardwerte oder Regeln angepasst werden sollen. Details zu Datenbanken mit mehreren Verbindungen finden Sie unter [Datenbankverbindungen und Dialekte](../app/database/connections-and-dialects.md).

## Erscheinungsbild und Navigation (`client.*`)

Definiert in `server/config/client.ts`, in das Einstiegs-HTML injiziert und zusammen mit `i18n.defaultLocale` vollständig `live`-beschreibbar unter **System settings › Appearance** (`/settings/appearance`, `/api/config/appearance`). Siehe [Erscheinungsbild](../../manual/foundation/appearance.md).

| Schlüssel | Zulässige Werte / Format | Beschreibung |
| --- | --- | --- |
| `client.app.title` | Nicht-leere Zeichenkette | Anwendungstitel in Browser-Tabs und Anwendungsrahmen |
| `client.app.logo` | Bildpfad / URL oder `{ light, dark, mark, markDark }` | Markenlogo-Varianten; wurzelrelativ (`/assets/...`), HTTP(S)-URL oder hochgeladene Assets (`/api/config/appearance/assets/<name>`) |
| `client.app.favicon` | Wurzelrelativer Pfad, HTTP(S)-URL oder Inline-Bild | Browser-Tab-Symbol |
| `client.app.watermark` | Bildpfad / URL oder `''` (aus); veraltetes `true` / `false` akzeptiert | Hintergrund-Wasserzeichen; standardmäßig NocoBase-Wasserzeichen, wenn nicht gesetzt |
| `client.app.defaultColorScheme` | `light`, `dark`, `system` | Standard-Farbschema, wenn keine Benutzereinstellung vorliegt |
| `client.app.defaultTheme` | Theme-Preset-ID aus `client/theme/theme-presets.ts` (z. B. `default`, `compact`) | Standard-Theme-Preset, wenn keine Benutzereinstellung vorliegt |
| `client.systemSettings.entry` | `sidebar` (Standard), `header`, `none` | Position des Einstiegs zu den Systemeinstellungen in der Shell |
| `client.personalSettings.openMode` | `page` (Standard), `dialog` | Öffnet persönliche Einstellungen als eigene Seite oder als Dialog |
| `client.layout.sidebarVariant` | `sidebar` (Standard), `floating`, `inset` | Container-Variante der Seitenleiste |
| `client.layout.sidebarFooter` | `default`, `compact`, `false` oder `{ title, subtitle?, href? }` | Stil der Fußzeile der Seitenleiste; eigene Textfelder sind in Pro und Enterprise beschreibbar |

Codebasierte Navigationsdateien (`client/config/app-menu.ts`, `settings-menu.ts`, `header-menu.ts`, `menu-icons.ts` sowie `systemSettings.enabled` in `client/config/shell.ts`) werden nicht über `config.yml` gesteuert.

## Umgebungsvariablen

Führen Sie `pnpm nocobase config env` aus, um jede Variable aufzulisten, die von der aktuellen Anwendung und aktivierten Plugins erkannt wird.

### Zugeordnete Abschnittsvariablen

| Variable | Konfigurationspfad |
| --- | --- |
| `APP_SERVER_HOST` / `APP_SERVER_PORT` / `APP_SERVER_START_LOG` | `server.host` / `server.port` / `server.startLog` |
| `APP_PUBLIC_ORIGIN` / `APP_SAMPLE_DATA` / `APP_TEST_DATA` | `app.publicOrigin` / `app.sampleData` / `app.testData` |
| `APP_CONFIG_STORE` / `APP_CONFIG_SYNC_POLL_MS` / `APP_CONFIG_NODE_ID` | `config.store.type` / `config.sync.pollIntervalMs` / `config.node.id` |
| `APP_LOG_LEVEL` | `logging.level` |
| `APP_DEFAULT_LOCALE` | `i18n.defaultLocale` |
| `APP_VITE_DEV_URL` | `spa.viteDevUrl` |
| `DB_DIALECT` / `DB_HOST` / `DB_PORT` / `DB_DATABASE` / `DB_FILENAME` / `DB_USERNAME` / `DB_PASSWORD` / `DB_SSL` | `database.connections.main.*` (zusätzliche Verbindungen verwenden `connectionEnvironment()`) |
| `SECRETS_KEYS` | `secrets.keys` (kommagetrenntes `version:key`, aktiver Schlüssel zuerst) |
| `AUTH_SECRET` / `SESSION_SECRET` / `CLI_CLIENT_IDS` | `auth.secret` / `session.secret` / `auth`-CLI-Client-Liste |
| `INITIAL_ADMIN_USERNAME` / `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` | `users.initialAdmin.*` |
| `API_BODY_LIMIT` / `API_TIMEOUT` | `api.bodyLimit` / `api.timeout` |
| `API_KEYS_ALLOW_SAME_AS_ME` / `API_KEYS_PERSONAL_MAX_DAYS` / `API_KEYS_PERSONAL_DEFAULT_DAYS` / `API_KEYS_IDLE_DISABLE_DAYS` | `apiKeys.*` |
| `SNOWFLAKE_WORKER_ID` | `snowflake.workerId` (gültiger Bereich `0` bis `31`) |
| `MAILERS_DEFAULT` / `MAILERS_SYSTEM_*` | `mailers.default` / `mailers.system.*` |
| `SCHEDULER_JOBS` | `scheduler.jobs` |

### Laufzeit- und Build-Zeit-Variablen

Diese Variablen werden direkt von der Laufzeit oder der Build-Toolchain ausgelesen statt über die `env`-Zuordnung eines Fachabschnitts:

| Variable | Gelesen zur | Beschreibung |
| --- | --- | --- |
| `APP_BASE_PATH` | Server-Laufzeit | Mount-Basispfad (z. B. `/main` oder `/crm`); ein einziges `dist/`-Build läuft unter jedem Mount-Pfad |
| `APP_CONFIG_FILE` | Server-Laufzeit | Abweichender Pfad für `config.yml` relativ zum Deployment-Stammverzeichnis |
| `NOCOBASE_STRICT_STARTUP` | Server-Laufzeit | Bei `true` wird das Dev-File-Watching deaktiviert und der Prozess bei einem Startfehler sofort mit Exit-Code ungleich null beendet |
| `APP_STORAGE_DIR` | Standalone-Laufzeit | Überschreibt das Standardverzeichnis `storage/` für Standalone-Daten |
| `NOCOBASE_DEV_ISOLATED` | Dev-/Test-Laufzeit | Bei `true` werden lokale `.env`- und `.env.local`-Dateien übersprungen und nur die explizite Umgebung genutzt |
| `CDN_BASE_URL` | Build-Zeit (`pnpm build`) | Absolutes HTTPS-Asset-Präfix mit abschließendem `/`, fest in Vite `base` eingebaut; Änderungen erfordern einen Neubau |

## Funktionsmatrix der Laufzeiten

| Fähigkeit | Server (`app.config`) | Client (`app.config` / `app.config.public`) | CLI (`pnpm nocobase config`) |
| --- | --- | --- | --- |
| Werte lesen | `app.config.get(path)` (ungeschwärzte Zugangsdaten verfügbar) | `app.config.get()` (Plugin- und Host-Client-`config` plus Shell-`client.*`, typisiert über `ClientAppConfig`) und `app.config.public.get()` (Server-`public`-Allowlist) | `config get <path> [--explain]`, `config list` (geschwärzt) |
| Schichten und Metadaten prüfen | `items()`, `layers()`, `provenance()`, `revisions()`, `status()`, `manifest()` | Kein Zugriff auf Server-Schichten oder -Regeln | `config manifest`, `config env`, `config variables`, `config status` |
| Deployment-Datei (`config.yml`) bearbeiten | Schreibt keine Dateien | Nicht beschreibbar | `config init`, `config set --target file`, `config unset --target file` |
| Laufzeitspeicher (`store`) bearbeiten | Modulrouten rufen `sectionSettings()`, `namedEntryConfig()` oder Low-Level `update()` / `planLeafPatch()` auf | Indirekt über moduleigene geschützte Routen (z. B. `/api/config/appearance`) | `config set --target store`, `config unset --target store`, `config store export/import/clear` |
| Auf Live-Updates reagieren | `subscribe(namespace, listener)` oder `read-on-use` | Neuladen der HTML-Injektion oder Aktualisierung über Modul-API | Pro Befehlsausführung (über `AppCommand.withApp()`) |
| Neustart-Orchestrierung anstoßen | `app.config.requestRestart()` (benötigt `restartOrchestratorToken`) | Über Modul-Einstellungs-Endpoint | Manuell oder über externen Prozessmanager |

## Fehler- und Warncodes

### Schreib-, Validierungs- und API-Fehlercodes

Werden von `app.config.toApiError()` auf standardisierte `ApiError`-Antworten abgebildet oder über `ConfigStoreError`, `AppConfigInvalidError` und `ConfigRestartError` geworfen:

| Code | HTTP-Status | Ursache und Behebung |
| --- | --- | --- |
| `CONFIG_INVALID` | `400 INVALID_ARGUMENT` | Wert verstößt gegen Feldregeln, Übergangsprüfung oder `validate()`; korrigieren Sie die in `metadata.paths` genannten Pfade |
| `CONFIG_PATH_INVALID` | `400 INVALID_ARGUMENT` | Pfad entspricht nicht `/^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,15}$/u`, überschreitet `300` Zeichen oder verwendet einen ungültigen Eintragsnamen |
| `CONFIG_PATH_NOT_WRITABLE` | `400 INVALID_ARGUMENT` | Pfad ist nicht `writable`, gehört zu einem `bootstrap`-Abschnitt, ist in `config.locked` gesperrt oder ein geschützter Diskriminator |
| `CONFIG_TYPE_MISMATCH` | `400 INVALID_ARGUMENT` | Werttyp passt nicht zum Zielpfad oder Feldschema |
| `CONFIG_VALUE_NOT_LEAF` | `400 INVALID_ARGUMENT` | Objekt-Mapping auf einen Pfad außerhalb von `dynamicEntries` geschrieben |
| `CONFIG_VALUE_TOO_LARGE` | `400 INVALID_ARGUMENT` | Serialisierter JSON-Wert überschreitet `64 KiB` (65.536 Bytes) |
| `CONFIG_STORE_FULL` | `400 INVALID_ARGUMENT` | Speicher hat das Limit von `2000` Einträgen (`maxConfigStoreEntries`) erreicht |
| `CONFIG_SECRET_REQUIRES_SEALED_STORE` | `400 INVALID_ARGUMENT` | Versiegelung erforderlich ohne bereite `secrets.keys`, oder der Speicher deklariert `supportsSecrets: false` |
| `CONFIG_STORE_DISABLED` | `412 FAILED_PRECONDITION` | `config.store.type` ist `none` oder kein Store-Plugin ist registriert; `config.yml` bearbeiten oder einen Store aktivieren |
| `CONFIG_REVISION_CONFLICT` | `409 ABORTED` | `expectedRevision` ist nach einem gleichzeitigen Schreibvorgang oder einer Migration veraltet; neu lesen und wiederholen |
| `CONFIG_STORE_UNAVAILABLE` | `503 UNAVAILABLE` | Zugrunde liegende Datenbank oder externes Konfigurationszentrum ist nicht erreichbar |
| `CONFIG_RESTART_UNAVAILABLE` | `412 FAILED_PRECONDITION` | Kein `restartOrchestratorToken` registriert; Instanzen über den Prozessmanager neu starten |
| `CONFIG_RESTART_NOT_NEEDED` | `409 ABORTED` | Keine ausstehenden Neustart-Änderungen vorhanden und `force: true` wurde nicht gesetzt |

### Start-, Abgleichs- und Betreiber-Warncodes

Gemeldet über `app.config.status().warnings`, `pnpm nocobase config check` oder `pnpm nocobase config status`:

| Warncode | Bedeutung und Maßnahme |
| --- | --- |
| `CONFIG_READ_BEFORE_STORE` | Ein `ServiceProvider.register()` hat einen Abschnitt mit `writable`-Regeln gelesen, bevor der Store eingebunden war; Lesezugriff in `boot()` oder zur Laufzeit verschieben |
| `CONFIG_STORE_ORPHAN` | Gespeicherter Eintrag besitzt keine passende `writable`-Deklaration, zielt auf einen Bootstrap-Abschnitt oder trifft auf keinen Blattknoten; wird automatisch übersprungen – mit `config unset --target store` bereinigen |
| `CONFIG_STORE_UNSEALABLE` | Versiegelte Zeile konnte nicht entschlüsselt werden (`keyMismatch`, `corrupted` oder unerwartetes `plaintext`); Rückfall auf tiefere Schicht – passende `secrets.keys` wiederherstellen oder überschreiben |
| `CONFIG_NOTIFIER_LOCAL` | Mehrere aktive Knoten erkannt, während der lokale `inProcess`-Notifier verwendet wird; für sofortige Synchronisation einen gemeinsamen Notifier konfigurieren |
| `CONFIG_STORE_DISABLED` / `CONFIG_STORE_UNAVAILABLE` | `config check` hat festgestellt, dass der Laufzeitspeicher deaktiviert oder nicht erreichbar ist |
| `CONFIG_SHADOWED` / `CONFIG_MIXED_TARGET` | CLI `config set` hat eine höher priorisierte Umgebungsüberschreibung oder gemischte `file`- und `store`-Pfade in einem Befehl erkannt |

## Weiterführende Dokumentation

- Tägliche Einrichtung von `config.yml` und Schlüsselrotation: [Handbuch › Anwendungskonfiguration](../../manual/operations/configuration.md)
- Eigene Anwendungskonfiguration und geschützte Einstellungsrouten: [Server › Konfiguration](../app/server/configuration.md), [Client › Konfiguration](../app/client/configuration.md)
- Beidseitige Zero-Template-Plugin-Konfiguration, dynamische Varianten und Upgrade-Migrationen: [Plugins entwickeln › Konfigurationserweiterungen](../plugins/extensions/configuration.md)
- Fünf-Schichten-Modell, Abgleichs-Engine und Erweiterungs-Tokens: [Konfiguration laden](../framework/configuration-loading.md)
- Vollständige CLI-Optionen: [CLI-Referenz](cli.md)
