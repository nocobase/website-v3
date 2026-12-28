---
title: "Deployment mit Docker"
metaDescription: "Ein NocoBase-3-Docker-Image bauen, per Registry oder Tarball übertragen und Docker Compose für Erst-Deployment, Persistenzprüfungen, Release-Updates und Rollbacks nutzen."
---

Beim Docker-Deployment baut Ihre Entwicklungsmaschine (oder CI) ein Produktions-Image aus dem Quellcode, und der Server startet es per Docker Compose mit gemounteter `config.yml` und persistentem Speicher. Diese Anleitung setzt ein bereits getestetes Anwendungsverzeichnis voraus (falls noch nicht vorhanden, siehe [Anwendung erstellen und starten](../../start/create-and-start.md)).

## Bevor Sie beginnen

> [!WARNING]
> Die folgenden Beispiele mit direkter Server-IP und HTTP dienen ausschließlich der Prüfung in vertrauenswürdigen internen Netzen. Bevor Sie Ihre Anwendung öffentlich erreichbar machen, richten Sie eine Domain, HTTPS und einen Reverse-Proxy gemäß [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md) ein.

- **Build-Maschine**: Node.js 24+, pnpm 11, Docker sowie unveränderte Dateien `Dockerfile`, `Dockerfile.dockerignore`, `config.example.yml` und `pnpm-lock.yaml` aus der Vorlage.
- **Zielserver**: Docker sowie ein Docker-Compose-Plugin mit `--wait`-Unterstützung.

Prüfen Sie Docker auf beiden Systemen:

```bash
docker version
docker compose version
```

Die folgenden Beispiele verwenden **Linux x64, Einzelinstanz mit SQLite**, den Projektnamen `my-app` und Port `13000`. Für PostgreSQL, MySQL oder andere externe Datenbanken fügen Sie das passende Treiberpaket (z. B. `pnpm add @nocobase/db-postgres`) vor dem Bau des Images hinzu. Vergeben Sie für jede Anwendung auf demselben Server einen eigenen Projektnamen, ein eigenes Deployment-Verzeichnis und einen eigenen Port.

## Deployment mit einem Agenten

Wenn Sie einen lokalen Coding-Agent nutzen, stellen Sie sicher, dass er SSH-Zugriff und Docker-Rechte auf dem Server besitzt (sowie Registry-Login beim Push in eine Registry). Übergeben Sie Passwörter über sichere Kanäle oder Umgebungsvariablen – fügen Sie niemals Secrets direkt in Prompts ein. Die Dateien `AGENTS.md` und der Deployment-Skill Ihres Projekts führen den Agenten automatisch durch versionsgerechte Prüfungen.

### Erst-Deployment

```prompt
Deploye die aktuelle Anwendung erstmalig per Docker auf meinen Server.

Server: <SSH-Benutzer und Host>
Deployment-Verzeichnis: <absoluter Pfad auf dem Server, z. B. /srv/nocobase/my-app>
Zugriffs-URL: <vollständige URL inkl. Basispfad, z. B. https://apps.example.com/main/>
Datenbank: Neue SQLite-Datenbank ohne Übernahme von Entwicklungs- oder Beispieldaten
Image-Transfer: Image als Tarball exportieren und per SSH übertragen

Initialisiere eine produktive config.yml, setze das initiale Admin-Passwort sicher und mounte Konfiguration sowie persistenten Speicher vom Host, sodass beim Neuerstellen des Containers alle Daten erhalten bleiben.
Verifiziere nach dem Start Anmeldung, einen zentralen Lese-/Schreibvorgang in der Geschäftslogik sowie das Neuerstellen des Containers zur Bestätigung der Persistenz und berichte URL und Ergebnisse.
```

Wenn Sie eine Container-Registry nutzen, ersetzen Sie die Transfer-Zeile durch „In `<Registry>` pushen und auf dem Server pullen“.

### Neues Release deployen

```prompt
Deploye ein neues Release der aktuellen Anwendung per Docker auf den bestehenden Server und ersetze die laufende Version.

Server: <SSH-Benutzer und Host>
Bestehendes Deployment-Verzeichnis: <absoluter Pfad auf dem Server>
Compose-Projektname: <bestehender Projektname>
Neues Image-Tag: <z. B. my-app:2>
Zulässige Ausfallzeit: <Wartungsfenster>

Verwende die bestehende Transfermethode, Zugriffs-URL, config.yml, secrets.keys und Geschäftsdaten weiter – keine Neuinitialisierung.
Prüfe ausstehende Datenbankmigrationen, erstelle zuerst ein Backup im gestoppten Zustand, wechsle dann das Image und verifiziere bestehende Daten, Berechtigungen und neue Funktionen. Melde im Fehlerfall Rollback-Sicherheit und Datenauswirkungen.
```

## Manuelles Erst-Deployment

### Image bauen und übertragen

Führen Sie den Befehl im Stammverzeichnis der Anwendung auf Ihrer Build-Maschine aus (das `Dockerfile` installiert Abhängigkeiten und kompiliert innerhalb des Builds – ein vorheriges `pnpm build` ist nicht erforderlich):

```bash
docker build --platform linux/amd64 -t my-app:1 .
```

Verwenden Sie `linux/arm64` für ARM64-Server. Um stattdessen ein lokal kompiliertes `dist/` zu paketieren, führen Sie zuerst `pnpm build --target linux-x64` aus und übergeben anschließend `--build-arg DIST=prebuilt`.

> Das Image enthält ausschließlich Produktionscode und -abhängigkeiten; `Dockerfile.dockerignore` hält lokale Konfigurationen, Entwicklungsdatenbanken und Uploads aus dem Image fern – entfernen Sie diese Datei nicht.

Wenn Sie direkt auf dem Server bauen, entfällt der Transfer; wählen Sie andernfalls eine der beiden Methoden:

**Option A: Container-Registry (empfohlen)**

```bash
# Build-Maschine
docker tag my-app:1 registry.example.com/team/my-app:1
docker login registry.example.com
docker push registry.example.com/team/my-app:1

# Server
docker login registry.example.com
docker pull registry.example.com/team/my-app:1
docker tag registry.example.com/team/my-app:1 my-app:1
```

**Option B: Image-Tarball über SSH**

```bash
# Build-Maschine
docker save -o my-app-1.tar my-app:1
scp my-app-1.tar deploy@server:/tmp/my-app-1.tar

# Server
docker load -i /tmp/my-app-1.tar
```

### Verzeichnis vorbereiten und Konfiguration initialisieren

Führen Sie die folgenden Schritte auf dem **Server** aus. Legen Sie ein neues Verzeichnis an, das dem Standard-Container-Benutzer `node` (UID `1000`) gehört:

```bash
mkdir -p "$HOME/my-app-deploy/storage"
cd "$HOME/my-app-deploy"
sudo chown 1000:1000 . storage
```

Erzeugen Sie `config.yml` und setzen Sie das initiale Admin-Passwort, ohne es in der Shell-Historie zu hinterlassen:

```bash
docker run --rm \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config init \
  --dialect sqlite \
  --config /config/config.yml

read -r -s -p 'Initial admin password: ' MY_APP_ADMIN_PASSWORD
export MY_APP_ADMIN_PASSWORD

docker run --rm \
  -e MY_APP_ADMIN_PASSWORD \
  -e APP_CONFIG_FILE=/config/config.yml \
  --mount "type=bind,src=$PWD,dst=/config" \
  my-app:1 \
  node dist/cli/index.js config set \
  --from-env users.initialAdmin.password=MY_APP_ADMIN_PASSWORD

unset MY_APP_ADMIN_PASSWORD
```

Der Standard-Admin-Benutzername lautet `nocobase` (wird nur bei leerer Benutzertabelle angelegt). Beschränken Sie den Zugriff auf `config.yml` und sichern Sie die enthaltenen `secrets.keys` zusammen mit Ihrer Datenbank; führen Sie bei Updates niemals erneut `config init` aus.

### Docker Compose konfigurieren und starten

Erstellen Sie `docker-compose.yml` im Deployment-Verzeichnis (ersetzen Sie `YOUR_SERVER_IP`):

```bash
sudo tee docker-compose.yml > /dev/null <<'YAML'
services:
  app:
    image: my-app:1
    init: true
    restart: unless-stopped
    ports:
      - '13000:13000'
    environment:
      APP_BASE_PATH: /main
      APP_PUBLIC_ORIGIN: http://YOUR_SERVER_IP:13000
      APP_SAMPLE_DATA: 'false'
    volumes:
      - type: bind
        source: ./config.yml
        target: /app/config.yml
        read_only: true
        bind:
          create_host_path: false
      - type: bind
        source: ./storage
        target: /app/storage
        bind:
          create_host_path: false
YAML
```

- `config.yml` wird schreibgeschützt gemountet, während `storage/` SQLite-Daten und Uploads persistent ablegt; `create_host_path: false` bricht sofort ab, falls Pfade fehlen, statt versehentlich leere Verzeichnisse anzulegen.
- `APP_PUBLIC_ORIGIN` enthält Schema, Host und Port ohne `/main`. Hinter einem lokalen Reverse-Proxy binden Sie `127.0.0.1:13000:13000` und folgen [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md).

Validieren Sie Konfiguration und Konnektivität, starten Sie anschließend den Container und warten Sie auf den Health-Check:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
```

### Zugriff und Persistenz verifizieren

Prüfen Sie, ob `/main/api/healthz` `ok: true` liefert:

```bash
curl --fail http://YOUR_SERVER_IP:13000/main/api/healthz
```

Melden Sie sich unter `http://YOUR_SERVER_IP:13000/main/` als `nocobase` an, legen Sie einen Datensatz an, laden Sie eine Datei hoch und erzwingen Sie anschließend ein Neuerstellen des Containers, um sicherzustellen, dass nichts verloren geht:

```bash
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

Melden Sie sich erneut an und prüfen Sie, ob Datensatz, Datei und Berechtigungen unverändert vorhanden sind.

## Manuelles Release-Update

### Neues Image bauen und Daten sichern

Bauen Sie das neue Image-Tag (z. B. `my-app:2`) und übertragen Sie es auf den Server. Stoppen Sie den laufenden Container und sichern Sie Konfiguration sowie den lokalen Speicher (sichern Sie externe Datenbanken und Objektspeicher zum selben Zeitpunkt):

```bash
cd "$HOME/my-app-deploy"
docker compose -p my-app stop

mkdir -p "$HOME/my-app-backups"
chmod 700 "$HOME/my-app-backups"

sudo tar -czf \
  "$HOME/my-app-backups/my-app-$(date +%Y%m%d-%H%M%S).tar.gz" \
  config.yml storage docker-compose.yml
```

### Migrationen prüfen und Version umschalten

Ändern Sie `image: my-app:1` in `docker-compose.yml` auf `image: my-app:2` (bestehende Mounts und `config.yml` bleiben unverändert), führen Sie Prüfungen und Migrationen im Dry-Run aus und starten Sie anschließend die neue Version:

```bash
docker compose -p my-app config --quiet

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --dry-run --json

docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db repair --dry-run --json
```

Sobald der Migrationsplan stimmig ist (lesen Sie stets die Release Notes, bevor Sie `repair` jemals ohne `--dry-run` ausführen), fahren Sie das neue Release hoch und prüfen die Logs:

```bash
docker compose -p my-app up -d --wait --wait-timeout 180
docker compose -p my-app ps
docker compose -p my-app logs --tail=100 app
```

### Rollback und Datenwiederherstellung

Das Zurücksetzen von `image` auf `my-app:1` tauscht ausschließlich den Code aus – bereits angewendete Datenbankmigrationen werden dadurch nicht rückgängig gemacht. Hat das neue Release das Schema geändert oder inkompatible Daten geschrieben, stoppen Sie den Container und stellen Sie gemeinsam die Vor-Release-Datenbank, Dateien, Konfiguration und das alte Image wieder her (Schreibvorgänge nach dem Backup gehen dabei verloren).

## Täglicher Betrieb und Fehlerbehebung

```bash
# Container stoppen und entfernen; config.yml und storage/ auf dem Host bleiben erhalten
docker compose -p my-app down

# Erneut starten
docker compose -p my-app up -d --wait --wait-timeout 180

# Änderungen an config.yml oder Compose-ENV durch Neuerstellen des Containers übernehmen
docker compose -p my-app up -d --force-recreate --wait --wait-timeout 180
```

> Ein einfaches `docker restart` übernimmt keine geänderten Compose-Umgebungsvariablen und kann nach dem Ersetzen einer Bind-Mount-Datei am alten Inode festhalten – nutzen Sie nach Konfigurationsänderungen stets `up -d --force-recreate`.

| Symptom | Was zu prüfen ist |
| --- | --- |
| `permission denied` / `EACCES` | Sicherstellen, dass Deployment-Verzeichnis und `storage/` auf dem Host für UID `1000` les- und beschreibbar sind |
| Fehlende Konfigurationsdatei oder Speicherpfad | Prüfen, ob `config.yml` initialisiert wurde und `storage/` im Deployment-Verzeichnis existiert |
| Container „unhealthy“ oder Timeout | `docker compose -p my-app logs --tail=100 app` auf DB-Verbindungs-, Treiber- oder Migrationsfehler prüfen |
| Falsche Weiterleitung oder Origin-Fehler bei Anmeldung | `APP_PUBLIC_ORIGIN` und `APP_BASE_PATH` an die Browser-URL angleichen und Container neu erstellen |
| Host-Port bereits belegt | Linke Seite von `ports` ändern und bei direktem Zugriff `APP_PUBLIC_ORIGIN` anpassen |

## Weiterführende Dokumentation

- Deployment-Überblick und Vergleich: [Überblick über das Produktions-Deployment](overview.md)
- Domain, HTTPS und WebSocket-Proxy: [Reverse-Proxy und HTTPS konfigurieren](reverse-proxy.md)
- Konfigurationsebenen, Laufzeitspeicher und Master-Keys: [Anwendungskonfiguration](../configuration.md)
- Multi-Instanz-Skalierung und Kubernetes: [Überblick über Cluster-Deployments](../cluster/overview.md)
