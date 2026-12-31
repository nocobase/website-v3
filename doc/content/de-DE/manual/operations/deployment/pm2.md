---
title: "Deployment mit PM2 (app-installer)"
metaDescription: "Ein NocoBase-3-Deployment-Archiv bauen und mit @nocobase/app-installer auf einem Linux-Server installieren – für PM2-Prozessverwaltung, Autostart, sichere Upgrades und Rollbacks."
---

Beim PM2-Deployment entpackt `@nocobase/app-installer` Ihr Deployment-Archiv in ein eigenes Verzeichnis, initialisiert Konfiguration und Migrationen, steuert atomare Release-Wechsel, Backups sowie Rollbacks und betreibt die Anwendung unter PM2. Der Quellcode verbleibt auf Ihrer Build-Maschine, während Konfiguration und Daten sauber außerhalb einzelner Release-Verzeichnisse liegen.

## Bevor Sie beginnen

> [!WARNING]
> Die folgenden Beispiele mit direkter Server-IP und HTTP dienen ausschließlich der Prüfung in vertrauenswürdigen internen Netzen. Richten Sie vor dem öffentlichen Zugriff Domain, HTTPS und Reverse-Proxy gemäß [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md) ein.

- **Build-Maschine**: Node.js 24+, pnpm 11, bestandene Tests (siehe [Anwendung erstellen und starten](../../start/create-and-start.md), falls Sie neu beginnen).
- **Zielserver**: Linux (oder macOS; unter Windows per WSL), Node.js 24+ und global installiertes PM2 4.3+ (`npm install -g pm2`; verwenden Sie nicht `npx pm2`, da `pm2 startup` eine dauerhaft global installierte Binärdatei benötigt).

Die Beispiele unten verwenden **Linux x64/glibc, Einzelinstanz mit SQLite**, SSH-Ziel `deploy@server`, Installationsverzeichnis `/srv/nocobase/my-app`, PM2-Name `nocobase-my-app`, Port `13000` und Basispfad `/main`. Installieren Sie Treiber für Datenbanken außer SQLite (z. B. `pnpm add @nocobase/db-postgres`) vor dem Bau des Archivs.

> **Veröffentlichte npm-Apps installieren (`--app`)**: Neben lokalen `--archive`-Tarballs kann `app-installer` auch eine in einer öffentlichen oder privaten npm-Registry veröffentlichte Anwendung direkt auf dem Server installieren und aktualisieren: `npx --yes @nocobase/app-installer install /srv/nocobase/crm --app @acme/crm --origin https://crm.example.com` (erfordert pnpm 11+ sowie ausreichend Arbeitsspeicher und Speicherplatz auf dem Server).

## Deployment mit einem Agenten

Geben Sie Ihrem lokalen Coding-Agent SSH-Zugriff unter dem Dienstkonto und übergeben Sie Secrets außerhalb von Prompts.

### Erst-Deployment

```prompt
Baue, paketiere und lade die aktuelle Anwendung von dieser Maschine hoch und führe anschließend @nocobase/app-installer auf dem Server für eine erstmalige PM2-Installation aus.

Server: <SSH-Benutzer und Host>
Installationsverzeichnis: <absoluter Pfad auf dem Server, z. B. /srv/nocobase/my-app>
Zugriffs-URL: <vollständige URL inkl. Basispfad, z. B. https://apps.example.com/main/>
Datenbank: Neue SQLite-Datenbank ohne Übernahme von Entwicklungs- oder Beispieldaten

Setze das initiale Admin-Passwort sicher und halte Konfiguration sowie Daten getrennt von den Release-Verzeichnissen.
Verifiziere nach der Installation Anmeldung, einen zentralen Lese-/Schreibvorgang sowie einen PM2-Neustart zur Prüfung der Persistenz; berichte URL, Statusausgabe und ob der Autostart beim Booten eingerichtet ist.
```

### Neues Release deployen

```prompt
Baue, paketiere und lade ein neues Release des aktuellen Projekts hoch und führe anschließend @nocobase/app-installer upgrade auf dem bestehenden Server aus.

Server: <SSH-Benutzer und Host>
Bestehendes Installationsverzeichnis: <absoluter Pfad auf dem Server>
Zulässige Ausfallzeit: <Wartungsfenster>

Behalte bestehende URL, config.yml, secrets.keys, Datenbank und hochgeladene Dateien bei – keine Neuinitialisierung.
Zeige zuerst Upgrade-Plan und Backup-Umfang in der Vorschau, führe danach das Upgrade durch und verifiziere bestehende Daten, Berechtigungen und neue Funktionen. Melde im Fehlerfall Rollback-Status und Datenauswirkungen.
```

## Manuelle Erstinstallation

Arbeiten Sie mit zwei Terminals: Ihre **Build-Maschine** übernimmt Paketierung und Upload, während das **Server-Terminal** (stets unter demselben Dienstkonto) alle Befehle für `@nocobase/app-installer` und `pm2` ausführt.

### Archiv bauen und Server vorbereiten

Bauen Sie auf Ihrer **Build-Maschine** passend zu Architektur und Node-Hauptversion des Servers:

```bash
pnpm build --target linux-x64 --node-version 24 --tar
```

Dabei entsteht `storage/exports/dist.tar.gz` mit kompiliertem Code, Produktionsabhängigkeiten und Konfigurationsvorlagen (ohne Entwicklungsdatenbank, Schlüssel oder Uploads) – auf dem Server ist kein `pnpm install` nötig. Verwenden Sie `linux-arm64` für ARM64-Server oder das passende musl-Ziel für Alpine.

Laden Sie das Archiv hoch:

```bash
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app.tar.gz
```

Prüfen Sie auf dem **Server** Node und PM2 und legen Sie ein frisches, leeres Zielverzeichnis an:

```bash
node --version
node -p "process.platform + '-' + process.arch"
command -v pm2 || npm install -g pm2

sudo mkdir -p /srv/nocobase/my-app
sudo chown "$(id -u):$(id -g)" /srv/nocobase/my-app
```

### app-installer ausführen und Zugriffsadresse konfigurieren

Exportieren Sie im selben **Server**-Terminal das initiale Admin-Passwort, führen Sie `install` aus und löschen Sie die Variable unmittelbar danach wieder (ersetzen Sie `YOUR_SERVER_IP`):

```bash
read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

npx --yes @nocobase/app-installer install /srv/nocobase/my-app \
  --archive /tmp/my-app.tar.gz \
  --origin http://YOUR_SERVER_IP:13000 \
  --base-path /main \
  --host 0.0.0.0 \
  --port 13000 \
  --name nocobase-my-app \
  --dialect sqlite \
  --set app.sampleData=false \
  --set-from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD \
  --json

unset MY_APP_ADMIN_PASSWORD
```

*(Um eine bestimmte Version zu installieren, hängen Sie diese an `@nocobase/app-installer` an, also `@nocobase/app-installer@<Version>`. Übergeben Sie Secrets stets per `--set-from-env`, niemals direkt über `--set`.)*

- **Externe Datenbanken (z. B. PostgreSQL)**: Ändern Sie `--dialect` auf `postgres` und übergeben Sie `--set database.connections.main.host=...`, `--set database.connections.main.username=...` sowie `--set-from-env database.connections.main.password=...`.
- **Hinter einem lokalen HTTPS-Reverse-Proxy**: Übergeben Sie `--origin https://apps.example.com --base-path /main --host 127.0.0.1 --port 13000` und folgen Sie [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md).

### Status prüfen, Autostart aktivieren und Persistenz verifizieren

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Prüfen Sie, ob `result.health.ok` auf `true`, `result.process.status` auf `online` und `result.pending` auf `null` steht. Richten Sie danach den Autostart beim Booten ein (führen Sie den von `pm2 startup` ausgegebenen Systembefehl aus und anschließend `pm2 save`):

```bash
pm2 startup
pm2 save
```

Die Installation hält Konfiguration und Daten sauber getrennt von `releases/`:

```text
/srv/nocobase/my-app/
├── installer.json    # Installationsmetadaten und Quellinformationen
├── app.env           # Port, öffentliche Origin und Basispfad
├── config.yml        # Anwendungskonfiguration und secrets.keys
├── storage/          # SQLite-Datenbank und hochgeladene Dateien
├── logs/             # Prozesslogs
├── backups/          # Automatische Backups vor Upgrades
├── current -> releases/<release>/app
└── releases/
```

Melden Sie sich im Browser an, legen Sie einen Datensatz an, laden Sie eine Datei hoch, führen Sie `pm2 restart nocobase-my-app` aus und prüfen Sie nach erneutem Anmelden die Persistenz.

## Manuelles Release-Update

### Bauen, hochladen und Upgrade-Plan prüfen

Bauen und laden Sie das neue Archiv von der **Build-Maschine** hoch (sichern Sie das alte `storage/exports/dist.tar.gz` vorab, falls Sie es archivieren möchten):

```bash
pnpm build --target linux-x64 --node-version 24 --tar
scp storage/exports/dist.tar.gz deploy@server:/tmp/my-app-new.tar.gz
```

Prüfen Sie auf dem **Server** den Status und lassen Sie sich den Upgrade-Plan ohne das abschließende `--yes` anzeigen (wiederholen Sie keine Erstinstallations-Flags wie `--origin`, `--port` oder `--set`):

```bash
npx --yes @nocobase/app-installer status --dir /srv/nocobase/my-app --json

npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --json
```

Wenn Änderungen anstehen, meldet die Vorschau `CONFIRMATION_REQUIRED` samt Angaben zu Ausfallzeit, Backup-Umfang und ausstehenden Migrationen, während die laufende Version normal weiterarbeitet.

### Backup-Umfang bestätigen und Upgrade ausführen

- **Automatisch gesichert**: Konfigurierte SQLite-Datenbankdateien, `config.yml` und `app.env` werden nach dem Stoppen der App automatisch gesichert.
- **Separat zu sichern**: Hochgeladene Dateien (`storage/`), externe Datenbanken (PostgreSQL / MySQL) und Objektspeicher müssen vorab selbst gesichert werden; übergeben Sie nach dem Backup einer externen Datenbank `--backup-done`.
- **Geänderte Migrations-Prüfsummen**: Meldet die Vorschau `CHECKSUM_REPAIR_REQUIRED`, prüfen Sie zuerst die Release Notes, bevor Sie das vom Plan ausgegebene `--repair-checksums <token>` übergeben – ein einfaches `--yes` umgeht diese Schutzsperre nicht.

Sobald alles geprüft ist, starten Sie das Upgrade mit dem abschließenden `--yes` (`npx --yes` bestätigt nur das Laden der CLI; das abschließende `--yes` bestätigt die Ausführung des Upgrades):

```bash
npx --yes @nocobase/app-installer upgrade \
  --dir /srv/nocobase/my-app \
  --archive /tmp/my-app-new.tar.gz --yes --json
```

Prüfen Sie anschließend erneut `status` sowie im Browser bestehende Daten, Berechtigungen und neue Funktionen. Standardmäßig bewahrt der Installer die letzten 3 Releases auf (anpassbar über `--keep`).

### Fehlgeschlagene Upgrades und Rollback

Schlägt ein Upgrade fehl, führen Sie zuerst `status` aus und initialisieren Sie niemals neu: Exit-Code `3` bedeutet, dass der Installer automatisch auf das vorherige Release zurückgerollt hat; Exit-Code `4` bedeutet, dass auch der Rollback fehlgeschlagen ist und die App gestoppt bleibt – folgen Sie in diesem Fall `error.suggestions` in der JSON-Ausgabe.

Für einen manuellen Rollback auf das vorherige Release prüfen Sie zuerst die Vorschau und bestätigen danach:

```bash
# 1. Rollback-Plan und Datenauswirkungen prüfen
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --json

# 2. Rollback nach Prüfung ausführen
npx --yes @nocobase/app-installer rollback --dir /srv/nocobase/my-app --yes --json
```

> Der Rollback eines Releases, das Migrationen ausgeführt hat, stellt das SQLite-Backup von vor dem Upgrade wieder her; danach geschriebene Daten gehen verloren. Externe Datenbanken und hochgeladene Dateien erfordern eigene Wiederherstellungsschritte. Nutzen Sie `--no-restore` nur, wenn Sie sicher sind, dass der ältere Code mit dem aktuellen Datenbankschema kompatibel ist.

## Tägliche Verwaltung und Fehlerbehebung

Führen Sie alle Befehle unter demselben Dienstkonto auf dem **Server** aus:

```bash
pm2 status nocobase-my-app
pm2 logs nocobase-my-app --lines 100
pm2 restart nocobase-my-app
pm2 stop nocobase-my-app
```

Um Port, Basispfad oder `APP_PUBLIC_ORIGIN` zu ändern, bearbeiten Sie `app.env` im Installationsverzeichnis (bearbeiten Sie niemals Dateien innerhalb von `releases/` und überschreiben Sie den Symlink `current` nicht manuell), starten Sie PM2 neu und passen Sie Ihren Reverse-Proxy an.

| Symptom | Nächster Schritt |
| --- | --- |
| `PORT_IN_USE` | Freien Port wählen sowie `--origin` und Proxy-Konfiguration anpassen |
| `DRIVER_MISSING` | Benötigten Datenbanktreiber zu den Produktions-`dependencies` hinzufügen und Archiv neu bauen |
| `START_FAILED` | Im JSON gemeldeten Logpfad oder `logs/` im Installationsverzeichnis prüfen |
| `status` ist gesund, aber Browser lädt nicht | Host-Binding, Firewall, DNS, Reverse-Proxy und Mount-Pfad (wie `/main/`) prüfen |

## Weiterführende Dokumentation

- Deployment-Überblick und Vergleich: [Produktions-Deployment](overview.md)
- Domain, HTTPS und WebSocket-Proxy: [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md)
- Konfigurationsebenen, Laufzeitspeicher und Master-Keys: [Anwendungskonfiguration](../configuration.md)
- Framework-Upgrades und Skalierung: [Versions-Upgrades](../upgrade.md) und [Cluster-Deployment](../cluster/overview.md)
