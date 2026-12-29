---
title: CLI-Referenz
metaDescription: "Referenz für die NocoBase-3-Anwendungs-CLI (pnpm nocobase), Paket-Qualitätsskripte, Konfigurations- und Store-Bearbeitung, Datenbank- und Backup-Befehle, OpenAPI-/Autorisierungs-/Locale-Prüfungen, Plugin-Registrierung und Eject, Skills-Synchronisation sowie JSON-Automatisierung."
---

Diese Seite dokumentiert den `nocobase`-Befehl der Anwendung (`@nocobase/app-cli`), die `package.json`-Skripte der Standardvorlage sowie die Scaffolding-Werkzeuge `@nocobase/create-plugin` und `@nocobase/create-portal`. Für das Erstellen und produktive Ausrollen von Anwendungen siehe [Anwendung erstellen und starten](../../manual/start/create-and-start.md) und [Deployment](../../manual/operations/deployment/overview.md); für den praktischen Einstieg siehe [Ihr erstes Plugin schreiben](../plugins/start/first-plugin.md) und [Ihr erstes Portal schreiben](../portal/start/first-portal.md).

## Einstiegspunkte

NocoBase-3-Anwendungen erfordern Node.js 24+ und pnpm (prüfen Sie `packageManager` in der `package.json` Ihres Projekts). Führen Sie immer `pnpm nocobase` statt eines bloßen `nocobase` aus, damit pnpm das eigene `@nocobase/app-cli`-Binary der Anwendung statt einer fremden globalen Installation auflöst.

Aus dem Quell-Stammverzeichnis der Anwendung:

```bash
pnpm nocobase commands --json
pnpm nocobase config check --no-connect
pnpm nocobase plugin register --help
```

Lediglich `pnpm dev`, `pnpm build`, `pnpm start` und die Qualitätsskripte (`pnpm check`, `pnpm check:packages`, `pnpm lint`, `pnpm typecheck`, `pnpm test` usw.) sind Paket-Skripte. Alle übrigen Vorgänge laufen über `pnpm nocobase <topic> <command>` (ältere Aliase wie `pnpm db:apply` oder `nocobase app db apply` existieren nicht). CLI-Befehle arbeiten direkt auf Dateien und Datenbanken und setzen kein laufendes `pnpm dev` voraus.

Gebaute Deployments erzeugen `dist/cli/index.js`. Aus dem Stammverzeichnis einer ausgerollten Anwendung (oder einem beliebigen Verzeichnis mit Verweis auf `dist/`):

```bash
node dist/cli/index.js commands
node dist/cli/index.js config check --no-connect
```

Deployments enthalten ausschließlich Laufzeit-Topics (`backup`, `collections`, `commands`, `config`, `db`, `info`, `locales`, `openapi`, `secrets`, Anwendungsbefehle und Laufzeitbefehle von Plugins). Entwicklungs-Topics (`authorization`, `build`, `cli`, `dev`, `dist`, `package`, `plugin`, `screenshot`, `skills`, `start`) stehen nur in einem Quellcode-Checkout zur Verfügung.

## Paket-Skripte

Die `package.json`-Skripte der Standardvorlage bieten einheitliche Einstiegspunkte für Entwicklung und Prüfung:

| Skript | Zweck |
| --- | --- |
| `pnpm dev` | Entwicklungsserver und Vite-Client starten |
| `pnpm build` | Workspace-Abhängigkeiten, Server, Client, `dist/cli/index.js` und `dist/variables.json` bauen |
| `pnpm start` | Gebaute Anwendung starten |
| `pnpm check` | Vollständige Prüfkette ausführen: `pnpm check:packages && pnpm nocobase openapi check && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build` |
| `pnpm check:packages` | Prüfen, dass jedes interne Workspace-Paket unter `packages/**` ein nicht-leeres `check`-Skript deklariert, und alle ausführen |
| `pnpm lint` / `pnpm lint:fix` | Oxlint (typisiert, Warnungen unzulässig) und UI-Lint-Prüfungen ausführen |
| `pnpm format` / `pnpm format:check` | Mit Prettier formatieren oder die Formatierung prüfen |
| `pnpm fix` | `pnpm lint:fix && pnpm format` ausführen |
| `pnpm typecheck` | TypeScript-Prüfung für Client-, Node-Tooling- und Server-tsconfigs (`tsc -b ... --noEmit`) |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Vitest-Testsuiten ausführen |
| `pnpm test:e2e` | Playwright-End-to-End-Tests ausführen |

Ein zielplattformspezifisches Deployment-Archiv erstellen Sie mit:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

`--target` wählt Betriebssystem, Architektur und libc des Zielservers (etwa `linux-x64` oder `linux-arm64-musl`); `--node-version` wählt die Ziel-Hauptversion von Node; `--tar` schreibt `storage/exports/dist.tar.gz`.

## Index der integrierten Befehle

„Quelle“ bedeutet nur Quellcode-Checkouts; „Beide“ bedeutet sowohl Quellcode-Checkouts als auch gebaute `dist/`-Deployments. Plugins können weitere Topics beisteuern; führen Sie `pnpm nocobase commands --json` aus, um den vollständigen aktuellen Befehlsbaum samt Argumenten, Flags und Fähigkeiten anzuzeigen.

| Befehl | Umgebung | Zweck und wichtige Optionen |
| --- | --- | --- |
| `commands` / `info` | Beide | Befehlsbaum prüfen (`commands --json` listet Quelle, Argumente, Flags und Fähigkeiten) / Anwendungsinfo anzeigen |
| `dev` / `build` / `start` | Quelle | Entwickeln, bauen und gebautes Ergebnis starten |
| `dist check` / `dist retarget` | Quelle | Ein bestehendes `dist/` validieren oder dessen native Abhängigkeiten auf eine andere Plattform umstellen |
| `screenshot` | Quelle | Browser-Screenshots der Anwendung zur Verifizierung erstellen |
| `config init` | Beide | `config.yml` aus `config.example.yml` erzeugen (`--dialect`, `--config`, `--force`); installiert keine Treiber |
| `config get [path...]` | Beide | Effektive Werte und Herkunft lesen (`--explain`, `--json`) |
| `config list` | Beide | Konfigurationspfade auflisten (`--section`, `--path`, `--editable`, `--status customized`) |
| `config set <key=value...>` | Beide | Konfiguration bearbeiten (`--from-env`, `--literal`, `--json-value`, `--from-file`, `--stdin`, `--target auto\|file\|store`, `--dry-run`, `--if-revision`, `--fail-on-shadowed`) |
| `config unset <path...>` | Beide | Schlüssel aus YAML entfernen oder Überschreibungen im Laufzeitspeicher zurücksetzen (`--target auto\|file\|store`, `--entry`, `--dry-run`, `--if-revision`) |
| `config status` | Beide | Konfigurationsrevision, Online-Status, ausstehende Neustarts und Fehler jeder Instanz anzeigen |
| `config store export` / `import` / `clear` | Beide | Einträge des Laufzeitspeichers exportieren (mit versiegelten Secrets), importieren oder leeren |
| `config check` | Beide | Konfiguration validieren und fehlende Plugin-Abschnitte prüfen (`--no-connect`, `--connect`, `--strict`) |
| `config env` | Beide | Deklarierte Umgebungsvariablen auflisten (`--section`, `--missing-required`) |
| `config variables` / `config manifest` | Beide | Metadaten zu Deployment-Variablen (`dist/variables.json`) / Abschnittsregeln und Pfadtypen (`dist/config-manifest.json`) ausgeben; unterstützt `--out` |
| `db apply` | Beide | Ausstehende Migrationen und Seeds anwenden (`--connection`, `--all`, `--dry-run`) |
| `db rollback` / `db redo` | Beide | Letzten Migrations-Batch zurückrollen oder zurückrollen und erneut anwenden (erfordert nicht-interaktiv `--force`) |
| `db reset` | Beide | Verwaltete Tabellen löschen und neu anlegen (destruktiv; erfordert nicht-interaktiv `--force`) |
| `db repair` | Beide | Migrations-Prüfsummen nach bewussten schemaneutralen Änderungen reparieren (`--dry-run`, `--force`) |
| `db unlock` | Beide | Veralteten Migrations-Lock freigeben (`--force` nur nach Bestätigung, dass kein aktiver Lauf ihn hält) |
| `db sample` | Nur Entwicklung | Ausstehende Beispiel-Seeds und Service-Registrierungen laden (wird in Deployments verweigert) |
| `collections generate` / `collections doctor` | Beide | `database/<connection>/collections/` neu erzeugen (`--check`) / Schema-Drift diagnostizieren (`--fix`) |
| `openapi check` | Beide | Routendeklarationen mit `describeRoute()`, Schemas und Agenten-Leseregeln validieren (`--all`, `--json`, `--verbose`) |
| `openapi export` | Beide | OpenAPI-3.1-JSON lokal ohne laufenden Server exportieren (`--output`, `--verbose`) |
| `authorization check` | Quelle | Seiten-, Aktions- und Datensatzberechtigungsdeklarationen statisch ohne Anwendungsstart prüfen (`--dir`, `--json`) |
| `locales check` | Beide | Prüfen, dass Client und Server konsistente Sprachressourcen deklarieren |
| `secrets status` / `secrets rotate` | Beide | Status des Schlüsselbunds prüfen / verschlüsselte Werte rotieren (`--dry-run`, `--batch-size`) |
| `backup capabilities` / `create` / `verify` / `inspect` / `restore` | Beide | Backup-Unterstützung prüfen, verifizierte `tar.gz`-Backups erstellen, Integrität prüfen, Manifest inspizieren oder im gestoppten Zustand wiederherstellen |
| `plugin inspect <name>` | Quelle | Plugin-Einstiegspunkte und Integrationsstatus ohne Dateiänderungen prüfen (`--json`) |
| `plugin register <name>` | Quelle | Client-, Server- und CLI-Einstiegspunkte eines Plugins installieren und registrieren (`--dry-run`) |
| `plugin unregister <name>` | Quelle | Registrierung eines Plugins aufheben und es in `devDependencies` belassen (`--dry-run`); löscht keine Geschäftsdaten |
| `plugin remove <name>` | Quelle | Plugin deregistrieren und mitsamt seinen synchronisierten Skills deinstallieren (`--dry-run`) |
| `plugin update [name]` | Quelle | Benanntes Plugin (oder alle registrierten Plugins) aktualisieren und Skills synchronisieren (`--dry-run`) |
| `plugin eject` | Quelle | Per Eject übernehmbare Plugin-Seiten oder API-Routen übernehmen (`--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check`, `--sync`, `--dry-run`) |
| `package remove <package>` | Quelle | Direktes Nicht-Plugin-NocoBase-Paket samt seiner Skills entfernen (`--dry-run`) |
| `skills sync` | Quelle | `.agents/skills/` und `.claude/skills/` aus installierten Paketen neu erzeugen (`--dry-run`) |
| `cli link` / `cli build` | Quelle | Eigene gebrandete CLI der Anwendung (`nocobase.cli`) lokal verknüpfen / verteilbare CLI- oder Runner-Tarballs bauen (`--runner`, `--universal`) |

## Befehle für Konfiguration und Laufzeitspeicher

Prüfen Sie vor dem Schreiben die effektive Konfiguration und welche Schicht einen Pfad steuert:

```bash
pnpm nocobase config get logging.level --explain --json
pnpm nocobase config list --status customized
pnpm nocobase config set --from-env database.connections.main.password=DB_PASSWORD
pnpm nocobase config set logging.level=debug --target store --dry-run
pnpm nocobase config unset logging.level --target store
pnpm nocobase config status --json
pnpm nocobase config check --no-connect --strict
```

- **`config get <path> --explain`:** Meldet den effektiven Wert, die aktive Quelle (`defaults`, `deployment`, `store`, `env` oder `runtime`), die Schreibrichtlinie, `recommendedTarget`, den aktiven Store-Namen sowie `revisions.file` / `revisions.store` für optimistische Nebenläufigkeitskontrolle (`--if-revision`).
- **`config set --from-env`:** Liest ein Secret aus einer vorhandenen Umgebungsvariablen in `config.yml` oder den Store ein, ohne das Secret auf der Kommandozeile anzugeben (alternativ nutzen Sie `--from-file` / `--stdin` für JSON-Batches und `--json-value` für Arrays/Objekte wie `config.locked`). Die Übergabe eines vorhandenen Umgebungsvariablennamens an eine sensible Einstellung ohne `--from-env` wird abgelehnt, sofern nicht `--literal` angegeben wird.
- **Zielauswahl (`--target auto | file | store`):** `auto` sendet beschreibbare, nicht gesperrte Pfade an den aktiven Laufzeitspeicher (`@nocobase/app-plugin-config`) und Bootstrap-/Offline-Pfade an `config.yml`; mischt ein Batch beide Arten, schlägt der Befehl mit `CONFIG_MIXED_TARGET` fehl. Fixieren Sie in Skripten und CI explizit `--target file` oder `--target store`.
- **Store-Migration:** `config store export --file settings.json` exportiert Klartextwerte unter `entries` und versiegelt Secrets mit `secrets.keys` unter `sealed`; `config store import settings.json` stellt sie in einer einzigen Revision wieder her; `config store clear` entfernt gespeicherte Überschreibungen (einschließlich nicht entsiegelbarer oder veralteter Einträge). Siehe [Konfigurationsreferenz](configuration.md).

## Datenbank- und Collection-Befehle

Datenbankbefehle akzeptieren `--connection <name>` oder `--all` (schließen sich gegenseitig aus); werden beide weggelassen, gilt die Standardverbindung.

```bash
pnpm nocobase db apply --connection main --dry-run
pnpm nocobase db apply --connection main
pnpm nocobase db redo --dry-run
pnpm nocobase db sample
pnpm nocobase collections generate --check
pnpm nocobase collections doctor
```

- **Vorschau mit `--dry-run`:** `db apply`, `db rollback`, `db redo`, `db reset` und `db repair` unterstützen `--dry-run`, ändern nichts (legen nicht einmal eine fehlende SQLite-Datei an) und liefern `result.plan` zurück.
- **Nicht-interaktive Sicherheit (`--force`):** `db reset`, `db rollback`, `db redo` und `db repair` verweigern außerhalb eines interaktiven Terminals die Ausführung ohne `--force` (`error.code: FORCE_REQUIRED`, Exit-Code `2`) und geben den genauen Plan in `error.details.plan` zurück. Verwenden Sie `--force` niemals blind bei wertvollen Daten – `db reset` löscht alle verwalteten Tabellen.
- **Umgang mit Locks:** Ist ein Migrations-Lock aktiv, schlagen Befehle mit `DATABASE_LOCKED` fehl und melden `lockedBy`, `heartbeatAt` und `expired`. Führen Sie `db unlock --force` erst aus, nachdem Sie bestätigt haben, dass kein aktiver Migrationsprozess mehr läuft.
- **Beispieldaten:** `db sample` lädt ausstehende Beispiel-Seeds (`sample: true`) und `sampleDataToken`-Registrierungen in der Entwicklung; in produktiven Deployments wird es verweigert. Siehe [Migrationen und Seeds](../app/database/migrations.md).

## OpenAPI-, Autorisierungs- und Locale-Prüfungen

```bash
pnpm nocobase openapi check
pnpm nocobase openapi check --all --json
pnpm nocobase openapi export --output openapi.json
pnpm nocobase authorization check --json
pnpm nocobase locales check
```

- **`openapi check` / `openapi export`:** Starten die Anwendung offline gegen temporäre SQLite-Datenbanken (mit prozessinternen Queue-, Job- und Realtime-Backends), prüfen `describeRoute()`, Schemas, `$ref`-Auflösung und die integrierte Agenten-Leserichtlinie (`runToken` oder `'x-agent-read-opt-out'`) jeder Anwendungsroute oder schreiben das OpenAPI-3.1-Dokument auf stdout bzw. `--output`. Übergeben Sie `--all`, um auch Plugin- und Framework-Routen zu prüfen, und `--verbose`, um Anwendungslogs auf stderr auszugeben. Stimmen Sie `APP_SERVER_PORT` und `APP_BASE_PATH` ab, wenn Sie Offline-Exporte mit `/api/swagger` eines laufenden Servers vergleichen.
- **`authorization check`:** Analysiert Anwendungs- und Plugin-Quellen statisch ohne Anwendungsstart, um vermischte Autorisierungsflächen, fehlende Seiten-/Ressourcenbindungen, Label-Probleme und inkonsistente Berechtigungsvergaben aufzudecken. Dynamische Laufzeitprüfungen erfordern weiterhin automatisierte Tests.
- **`locales check`:** Prüft, ob die Sprachdefinitionen von Client und Server übereinstimmen. Siehe [Tests und Prüfungen](../app/testing.md).

## Plugins, `plugin eject`, Pakete und Skills

```bash
pnpm nocobase plugin inspect users --json
pnpm nocobase plugin register @nocobase/app-plugin-approvals --dry-run
pnpm nocobase plugin unregister approvals
pnpm nocobase plugin remove approvals
pnpm nocobase plugin update
pnpm nocobase plugin eject --list users
pnpm nocobase plugin eject users <unit...> --dry-run
pnpm nocobase plugin eject --check
pnpm nocobase skills sync --dry-run
```

- Vorinstallierte optionale Plugins liegen in `devDependencies` und stellen Agent Skills bereit; `plugin register` überführt sie in die aktive Registrierung, `plugin unregister` deaktiviert sie unter Beibehaltung von Entwicklungsdateien und Skills, und `plugin remove` deinstalliert das Paket und bereinigt synchronisierte Skills.
- **`plugin eject`:** Akzeptiert kurze Plugin-Namen (wie `users`) und führt niemals Plugin-Code aus. Unterstützte Modi sind `--list`, `<package> <unit...>`, `--remove`, `--status`, `--merged`, `--check` und `--sync` – alle mit `--dry-run` vorab prüfbar. Per Eject übernommene Dateien liegen unter `client/overrides/` und `server/overrides/` mit generierten `index.ts`-Registern. Siehe [Plugin-Verwaltung](../plugins/delivery/build-and-publish.md) und [Quellcode-Anpassung](../plugins/delivery/source-customization.md).
- **`skills sync`:** Erzeugt `.agents/skills/` (und `.claude/skills/`) aus installierten NocoBase-Paketen und Plugins neu. Bearbeiten Sie synchronisierte Kopien niemals direkt; ändern Sie die Quell-Skills im Paket und synchronisieren Sie erneut. Siehe [Plugin-Skills](../plugins/delivery/plugin-skills.md).

## Plugin-Scaffolder (`@nocobase/create-plugin`)

Führen Sie diesen Befehl im Stammverzeichnis einer bestehenden App aus, um ein lokales Plugin unter `packages/app-plugin-<name>/` anzulegen und in den pnpm-Workspace einzubinden (geben Sie mindestens ein `--with` oder `--empty` an; beide lassen sich nicht kombinieren):

```bash
pnpm create @nocobase/plugin@beta <name> (--with <capability>... | --empty) [options]
```

| Option | Zweck |
| --- | --- |
| `--with <capability>` | Wiederholbare Fähigkeitsauswahl (`all` wählt alle 12): `database`, `server.service-providers`, `server.routes`, `server.jobs`, `server.locales`, `client.routes`, `client.components`, `client.service-providers`, `client.react-providers`, `client.locales`, `cli`, `skills` |
| `--empty` | Nur das Paketgrundgerüst ohne Laufzeit-Einstiegspunkte erzeugen |
| `--dir <directory>` | Zielverzeichnis der Anwendung explizit angeben (Standard: aktuelles Arbeitsverzeichnis) |
| `--display-name <name>` / `--description <text>` | Menschenlesbaren Anzeigenamen und Beschreibung des Pakets festlegen |
| `--no-install` | Plugin- und Root-Workspace-Änderungen schreiben, ohne `pnpm install` auszuführen |
| `--dry-run` / `--json` | Ohne Schreiben validieren und vorschauen oder den Standard-JSON-Envelope ausgeben (Verzweigung anhand von `error.code`) |

Kurznamen (etwa `audit-log`) werden standardmäßig zu `@nocobase/app-plugin-audit-log`; übergeben Sie einen vollständigen Scoped-Namen (etwa `@my-company/app-plugin-audit-log`), um Ihren eigenen Organisations-Scope beizubehalten. Siehe [Plugin-Struktur](../plugins/start/plugin-structure.md) für die Verzeichnis- und Einstiegspunkt-Zuordnung jeder Fähigkeit.

## Portal-Scaffolder (`@nocobase/create-portal`)

Führen Sie diesen Befehl im Stammverzeichnis einer Enterprise-App aus, in der `@nocobase/app-plugin-multi-portal` installiert sowie auf Client und Server registriert ist, um ein lokales Portal unter `packages/app-portal-<name>/` anzulegen, Abhängigkeiten zu installieren und seine Client- und Server-Einstiegspunkte zu registrieren:

```bash
pnpm create @nocobase/portal@beta <name> [options]
```

| Option | Zweck |
| --- | --- |
| `--dir <directory>` | Zielverzeichnis der Anwendung explizit angeben (Standard: aktuelles Arbeitsverzeichnis) |
| `--template minimal` | Portal-Vorlage (derzeit wird nur `minimal` unterstützt) |
| `--title <locale=text>` | Lokalisierter Portaltitel, wiederholbar (reiner Text gilt für `en-US`; verwenden Sie `en-US=A=B`, wenn englischer Text `=` enthält) |
| `--description <locale=text>` | Lokalisierte Portalbeschreibung, wiederholbar (darf leer sein) |
| `--key <key>` | Eigenes URL-Segment für `/portals/<key>` und `/api/portals/<key>` (Standard: kurzer Paketname ohne `app-portal-`; nach Veröffentlichung stabil halten) |
| `--icon <name>` | Unterstützter integrierter Icon-Name (12 unterstützte Icons; Standard: `LayoutGrid`) |
| `--tone <n>` | Ganzzahliger Farbton von `1` bis `5` (Standard: `1`) |
| `--no-install` | Nur Dateien schreiben und anschließende Befehle für `pnpm install` und `plugin register` ausgeben |
| `--dry-run` / `--json` | Plan und `result.nocobase` ohne Schreiben validieren und vorschauen oder maschinenlesbares JSON ausgeben |

Erzeugte Portale starten deinstalliert; installieren und aktivieren Sie sie nach der Datenbankinitialisierung unter **System settings › Portals**. Siehe [Ihr erstes Portal schreiben](../portal/start/first-portal.md) und [Portal-Struktur](../portal/start/portal-structure.md).

## Anwendungsbefehle und gebrandete Geschäfts-CLI

- **Anwendungsbefehle (`app`-Topic):** Dateien unter `cli/commands/` werden direkt auf `pnpm nocobase app ...` abgebildet (zum Beispiel `cli/commands/orders/sync.ts` → `pnpm nocobase app orders sync`). Plugins registrieren Befehle unter ihrem eigenen Topic (Paketname ohne Scope und Präfix `app-plugin-`). Siehe [Befehle](../app/cli/app-commands.md) und [CLI-Erweiterungen](../plugins/extensions/cli.md).
- **Gebrandete Anwendungs-CLI (`nocobase.cli`):** Konfiguriert in `package.json` unter `nocobase.cli` und angetrieben von `@nocobase/app-cli-client`, ermöglicht diese eigenständige CLI Menschen und externen Coding-Agenten die Anmeldung per Browser-Device-Authorization sowie den Aufruf von Endpoints, die über `GET /api/cli/manifest` veröffentlicht werden. Nutzen Sie `pnpm nocobase cli link` für lokale Tests mit `pnpm exec <bin>` und `pnpm nocobase cli build --universal` (oder `--runner`) zum Bauen verteilbarer Tarballs. Siehe [Anwendungs-CLI-Client](../app/cli/app-cli.md).

## JSON-Ausgabe, Exit-Codes und Automatisierung

Übergeben Sie `--json` an jeden unterstützten Befehl (oder setzen Sie `NOCOBASE_CONTENT_TYPE=json` für eine Sitzung), um ein einziges JSON-Dokument auf stdout zu erhalten, während Protokolle und Fortschritt nach stderr ausgegeben werden:

```json
{
  "schemaVersion": 1,
  "ok": true,
  "command": "config check",
  "status": "success",
  "result": {},
  "warnings": []
}
```

- **`status`-Werte:** `success`, `success-noop` (Vorschau oder nichts zu ändern), `partial-success` (`warnings` und verbleibende Einträge prüfen) oder `failure` (`error.code`, `error.suggestions` und `error.details` prüfen).
- **Exit-Codes:** `0` bei Erfolg, `1` bei Laufzeitfehler, `2` bei ungültiger Verwendung (etwa `INVALID_USAGE`, `FORCE_REQUIRED` oder `CONFIG_SHADOWED`).
- **Diagnose:** Setzen Sie `NOCOBASE_CLI_DEBUG=1`, um bei der Fehleranalyse geschwärzte zugrunde liegende Fehlerdetails auf stderr auszugeben. Prüfen Sie `pnpm nocobase commands --json`, um festzustellen, welche Befehle `--json`, `--dry-run` und `--force` unterstützen (durchgereichte Befehle wie `dev`, `build` und `start` geben keinen JSON-Envelope aus).

## Weiterführende Dokumentation

- Eigene Projekt- und Wartungsbefehle unter `cli/commands/` schreiben: [Anwendungsbefehle schreiben](../app/cli/app-commands.md)
- Geschäfts-APIs als gebrandete Endnutzer-CLI bereitstellen: [App-CLI](../app/cli/app-cli.md)
- CLI-Befehle, Build-Hooks und Dev-Hooks über Plugins beisteuern: [Plugins entwickeln › CLI-Erweiterungen](../plugins/extensions/cli.md)
- Integrierte Konfigurationsabschnitte, Umgebungsvariablen und `CONFIG_*`-Codes: [Konfigurationsreferenz](configuration.md)
