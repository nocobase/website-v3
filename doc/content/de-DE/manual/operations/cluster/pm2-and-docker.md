---
title: "PM2-Cluster und Docker Compose"
metaDescription: "Mehrere Instanzen einer angepassten NocoBase-3-Enterprise-Anwendung im PM2-Cluster-Modus oder mit Docker-Compose-Replikaten betreiben, einmalige Migrationen ausführen, hoch- und herunterskalieren sowie Reverse-Proxy-Load-Balancing einrichten."
---

Nachdem gemeinsame Datenbank, Redis (sowie bei Bedarf RabbitMQ), Objektspeicher und die verteilten Enterprise-Plugins eingerichtet sowie `migrations.autoRun` und `seeds.autoRun` in der produktiven `config.yml` deaktiviert wurden (siehe [Überblick über Cluster-Deployments](overview.md)), können Sie mehrere Anwendungsreplikate im **PM2-Cluster-Modus** oder mit **Docker Compose** betreiben.

> [!NOTE]
> PM2-Cluster-Worker oder Docker-Compose-Replikate auf einem einzelnen Host nutzen mehrere CPU-Kerne aus und überstehen einzelne Prozessneustarts, schützen jedoch nicht vor einem vollständigen Host-Ausfall. Für Multi-Host-Ausfallsicherheit deployen Sie auf getrennten Servern hinter einem hochverfügbaren Load Balancer oder nutzen [Deployment mit Kubernetes und Helm](kubernetes.md).

## Gemeinsame vs. instanzspezifische Bestandteile

Beide Werkzeuge verwalten Prozesse unterschiedlich, teilen aber exakt dieselben Laufzeitgrenzen (die folgenden Beispiele nutzen zwei Instanzen unter `https://apps.example.com/main/`):

| Bestandteil | Beziehung zwischen den Instanzen |
| --- | --- |
| **Anwendungs-Build / Image** | Exakt dieselbe Build-Version, Plugins und Geschäftslogik |
| **Datenbank, Redis und RabbitMQ** | Verbindung zu denselben gemeinsamen Diensten mit identischen Namespaces, `keyPrefix` und vhost |
| **Geschäftsdateien** | Ablage im gemeinsamen Objektspeicher (S3, OSS) oder auf einem gemeinsamen Dateisystem; das instanzspezifische `storage/` ist kein gemeinsamer Upload-Ordner |
| **Produktionskonfiguration und Secrets** | Gemeinsame `config.yml` (`secrets.keys`, `app.publicOrigin`, `APP_BASE_PATH`) |
| **Instanzlokale Einstellungen** | Eigenes lokales Arbeitsverzeichnis (`APP_STORAGE_DIR`) und eigene Knotenkennung; automatisches Snowflake (`mode: auto`) oder eindeutige `SNOWFLAKE_WORKER_ID` pro Instanz |

## Deployment im PM2-Cluster-Modus

Installieren Sie Node.js 24+ und PM2 global (`npm install -g pm2`) auf dem Linux-Server und führen Sie alle Befehle unter demselben Dienstkonto aus. Der PM2-Modus `cluster` teilt einen lokalen Port (`127.0.0.1:13000`) über alle Worker hinweg, sodass das Ziel Ihres Reverse-Proxys beim Hoch- oder Herunterskalieren unverändert bleibt.

### Verzeichnis, Einstiegspunkt und Ecosystem-Konfiguration

Bauen Sie das zielarchitekturpassende Archiv auf Ihrer Entwicklungsmaschine, laden Sie es hoch (siehe [Deployment mit PM2](../deployment/pm2.md)) und entpacken Sie es auf dem Server:

```bash
mkdir -p /srv/my-app
cd /srv/my-app
tar -xzf /tmp/my-app.tar.gz
mkdir -p storage/cli logs
```

Legen Sie Ihre produktive `config.yml` (mit konfigurierten gemeinsamen Backends und deaktivierten automatischen Migrationen) unter `/srv/my-app/config.yml` ab und schränken Sie die Zugriffsrechte ein (`chmod 600 config.yml`).

Erstellen Sie `pm2-entry.cjs`, um das lokale `APP_STORAGE_DIR` und die `APP_CONFIG_NODE_ID` jedes Workers anhand von PM2s `NODE_APP_INSTANCE` zu isolieren:

```js title="pm2-entry.cjs"
const { mkdirSync } = require('node:fs');
const path = require('node:path');

const worker = process.env.NODE_APP_INSTANCE ?? '0';
process.env.APP_STORAGE_DIR = path.join(__dirname, 'storage', `worker-${worker}`);
process.env.APP_CONFIG_NODE_ID = process.env.APP_CONFIG_NODE_ID || `worker-${worker}`;
mkdirSync(process.env.APP_STORAGE_DIR, { recursive: true });

import('./dist/server/standalone.js')
  .then(({ startServer }) => startServer())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
```

Erstellen Sie `ecosystem.config.cjs` mit Ihrer tatsächlichen Domain und Ihrem Mount-Pfad:

```js title="ecosystem.config.cjs"
module.exports = {
  apps: [
    {
      name: 'my-app',
      cwd: __dirname,
      script: './pm2-entry.cjs',
      exec_mode: 'cluster',
      instances: 2,
      autorestart: true,
      kill_timeout: 60000,
      time: true,
      out_file: './logs/app.out.log',
      error_file: './logs/app.err.log',
      env: {
        NODE_ENV: 'production',
        NOCOBASE_STRICT_STARTUP: 'true',
        APP_CONFIG_FILE: `${__dirname}/config.yml`,
        APP_SERVER_HOST: '127.0.0.1',
        APP_SERVER_PORT: '13000',
        APP_PUBLIC_ORIGIN: 'https://apps.example.com',
        APP_BASE_PATH: '/main',
        APP_SAMPLE_DATA: 'false',
      },
    },
  ],
};
```

> [!TIP]
> PM2s `NODE_APP_INSTANCE` trennt lokale Arbeitsverzeichnisse und Knotenbezeichnungen – es setzt **nicht** die Snowflake-`workerId`. Aktivieren Sie `@nocobase/app-plugin-snowflake-worker` (`mode: auto`), damit jeder Worker automatisch eine eindeutige ID bezieht.

### Konfiguration prüfen, einmalig migrieren und starten

Exportieren Sie im Deployment-Verzeichnis die passenden Laufzeitvariablen, prüfen Sie die Konnektivität und führen Sie die Datenbankmigration einmalig aus:

```bash
export NODE_ENV=production
export APP_CONFIG_FILE="$PWD/config.yml"
export APP_STORAGE_DIR="$PWD/storage/cli"
export APP_PUBLIC_ORIGIN=https://apps.example.com
export APP_BASE_PATH=/main
export APP_SAMPLE_DATA=false

node dist/cli/index.js config check --connect
node dist/cli/index.js db apply --connection main --json
```

Starten Sie den PM2-Cluster und prüfen Sie Status und Gesundheit:

```bash
pm2 start ecosystem.config.cjs
pm2 status
curl --fail http://127.0.0.1:13000/main/api/healthz
```

Vergewissern Sie sich, dass beide `my-app`-Worker `online` sind und `/api/healthz` `ok: true` liefert, und binden Sie anschließend Ihren Reverse-Proxy an.

### Skalierung und Autostart nach Neustarts

Skalieren Sie die Worker-Anzahl im laufenden Betrieb mit `pm2 scale`:

```bash
pm2 scale my-app 4
pm2 status
```

Passen Sie `instances` in `ecosystem.config.cjs` entsprechend an und führen Sie `pm2 save` aus. Für den automatischen Start nach Server-Neustarts führen Sie einmalig `pm2 startup` aus, starten den ausgegebenen Systembefehl und sichern den Zustand mit `pm2 save`. Beim Herunterskalieren werden WebSocket-Verbindungen gestoppter Worker getrennt; Clients sollten sich automatisch neu verbinden und den Zustand aktualisieren.

## Replikate mit Docker Compose betreiben

Stellen Sie sicher, dass Docker und Docker Compose (mit `--wait`-Unterstützung) auf dem Server installiert sind. Alle Replikate starten aus demselben Image und mounten dieselbe `config.yml` schreibgeschützt.

### Image, Produktionskonfiguration und gemeinsamer Speicher

Bauen und übertragen Sie das Produktions-Image nach der Registrierung der verteilten Enterprise-Plugins (siehe [Deployment mit Docker](../deployment/docker.md)):

```bash
pnpm build --target linux-x64 --node-version 24
docker build --platform linux/amd64 --build-arg DIST=prebuilt -t my-app:cluster .
```

Bereiten Sie `/srv/my-app` auf dem Server vor und weisen Sie `config.yml` dem Container-Benutzer (UID `1000`) zu:

```bash
mkdir -p /srv/my-app
cd /srv/my-app
sudo chown 1000:1000 config.yml
sudo chmod 600 config.yml
```

`/app/storage` in jedem Container dient ausschließlich als flüchtiger lokaler Arbeitsbereich. Uploads, Audit-Exporte und Job-Anhänge müssen im gemeinsamen Objektspeicher (oder einem explizit gemounteten Multi-Node-Volume) abgelegt werden.

### Skalierbare Compose-Definition

Erstellen Sie `compose.yml` unter `/srv/my-app`:

```yaml title="compose.yml"
services:
  app:
    image: my-app:cluster
    init: true
    restart: unless-stopped
    stop_grace_period: 60s
    environment:
      APP_CONFIG_FILE: /app/config.yml
      APP_STORAGE_DIR: /app/storage
      APP_SERVER_HOST: 0.0.0.0
      APP_SERVER_PORT: '13000'
      APP_PUBLIC_ORIGIN: https://apps.example.com
      APP_BASE_PATH: /main
      APP_SAMPLE_DATA: 'false'
      NOCOBASE_STRICT_STARTUP: 'true'
    ports:
      - target: 13000
        host_ip: 127.0.0.1
    volumes:
      - ./config.yml:/app/config.yml:ro
```

Durch den Verzicht auf einen festen Host-Port weist Docker jedem Replikat einen eigenen Loopback-Port auf `127.0.0.1` für lokales Reverse-Proxy-Load-Balancing zu. Validieren Sie die Datei:

```bash
docker compose -p my-app config --quiet
```

### Einmalige Migration, Replikate starten und skalieren

Führen Sie Konfigurationsprüfung und Datenbankmigration einmalig in einem temporären Container aus:

```bash
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js config check --connect
docker compose -p my-app run --rm --no-deps app \
  node dist/cli/index.js db apply --connection main --json
```

Starten Sie zwei Replikate und warten Sie, bis beide die Health-Checks bestehen:

```bash
docker compose -p my-app up -d --scale app=2 --wait --wait-timeout 180
docker compose -p my-app ps
```

In der Spalte `PORTS` von `docker compose ps` sehen Sie den jeweils zugewiesenen Loopback-Port jedes Replikats. Zum Hochskalieren auf vier Replikate oder Herunterskalieren auf zwei führen Sie `up -d` erneut mit `--scale app=<count>` aus.

## Reverse-Proxy anbinden und verifizieren

- **Load-Balancer-Upstream**: Leiten Sie Nginx oder Ihren Reverse-Proxy im PM2-Cluster-Modus an `127.0.0.1:13000` weiter, oder tragen Sie bei Docker Compose jeden Loopback-Port der Replikate in einen `upstream`-Block ein (alternativ betreiben Sie den Proxy im selben Docker-Netzwerk). Nach dem Skalieren oder Neuerstellen von Compose-Containern aktualisieren Sie die Upstream-Portliste und laden den Proxy neu. Behalten Sie das Pfadpräfix `/main` bei und aktivieren Sie WebSocket-Upgrades (siehe [Reverse-Proxy und HTTPS konfigurieren](../deployment/reverse-proxy.md)).
- **Zwei-Instanzen-Verifizierung**: Öffnen Sie `https://apps.example.com/main/settings/distributed`, um sicherzustellen, dass keine **Must fix**-Punkte mehr offen sind, und arbeiten Sie anschließend alle Punkte der [Abnahme-Checkliste für zwei Instanzen](overview.md#two-instance-acceptance-checklist) ab.

## Weiterführende Dokumentation

- Cluster-Readiness-Prüfungen, Auswahl verteilter Backends und Zwei-Instanzen-Verifizierung: [Überblick über Cluster-Deployments](overview.md)
- Multi-Node-Container-Orchestrierung und Helm-Charts: [Deployment mit Kubernetes und Helm](kubernetes.md)
- Einzelinstanz-Grundlagen und Reverse-Proxy-Einrichtung: [Deployment mit PM2 (app-installer)](../deployment/pm2.md), [Deployment mit Docker](../deployment/docker.md), [Reverse-Proxy und HTTPS konfigurieren](../deployment/reverse-proxy.md)
