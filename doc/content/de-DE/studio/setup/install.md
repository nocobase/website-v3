---
title: Produktivbereitstellung
metaDescription: Stellen Sie NocoBase Studio auf dem Server Ihres Teams mit einem lokalen Coding-Agenten oder Docker Compose bereit, richten Sie einen HTTPS-Reverse-Proxy ein und prüfen Sie die erste Anmeldung.
---

Für den Einsatz im Team stellen Sie den Studio-Server und die Runner-Hosts auf getrennten Maschinen hinter einem HTTPS-Reverse-Proxy bereit. Sie können Installation und Überprüfung per SSH an einen lokalen Coding-Agenten delegieren oder manuell mit Docker Compose durchführen.

Wenn Sie Studio zunächst einfach auf Ihrem eigenen Laptop ausprobieren möchten, sehen Sie sich den [schnellen lokalen Test](quick-try.md) an. Teammitglieder, die bereits eine Einladung erhalten haben, können die Bereitstellung überspringen und direkt zu [Mitglieder und Rollen](../admin/members-and-roles.md) wechseln.

## Voraussetzungen

- **Server-Dimensionierung**: Beginnen Sie mit mindestens 4 vCPU, 16 GB RAM und 100 GB+ Speicher für den Studio-Server sowie 16 vCPU, 32 GB RAM und 200 GB+ Speicher pro Runner-Host. Siehe [Hardware- und Kapazitätsplanung](hardware.md).
- **Basissoftware**: Docker und Docker Compose sind auf dem Zielserver installiert. Die Images unterstützen Linux `amd64` und `arm64`, und eine Einzelinstanz benötigt kein Redis. Vorhandene PostgreSQL-, Reverse-Proxy-, Objektspeicher- oder E-Mail-Dienste lassen sich wiederverwenden.
- **Domain und HTTPS**: Eine Domain für Ihr Team und ein Reverse-Proxy mit Unterstützung für WebSocket-Weiterleitung.
- **Standard-Image**: Die Community Edition nutzt `nocobase/studio-ce:latest` (laden Sie in Offline-Umgebungen zuvor das Image-Archiv mit `docker load -i <archive>`).

<span id="start-the-services"></span>

## Installieren und starten

Wählen Sie entweder die automatisierte Bereitstellung über einen lokalen Coding-Agenten oder die manuelle Einrichtung mit Docker Compose.

### Mit einem lokalen Coding-Agenten bereitstellen (empfohlen)

Kann Ihr lokaler Coding-Agent den Zielserver per SSH erreichen, übergeben Sie ihm die Bereitstellung direkt:

```prompt
Lies https://docs.nocobase.com/de-DE/studio/setup/install/ und stelle NocoBase Studio auf dem Server <SSH-Alias oder Host> mit Docker Compose bereit:
1. Prüfe Docker und Compose, lege das Bereitstellungsverzeichnis an und extrahiere die config.yml-Vorlage.
2. Erzeuge einen zufälligen Verschlüsselungsschlüssel und ein Datenbankpasswort, deaktiviere PostgreSQL-JIT wie dokumentiert und setze die Dateiberechtigungen für UID 1000.
3. Konfiguriere einen HTTPS-Reverse-Proxy mit WebSocket-Unterstützung für https://<ihre-domain>.
4. Starte die Dienste und prüfe Health-Check sowie Anmeldeseite. Zeige mir vor dem Ausführen von Änderungen eine Zusammenfassung der geplanten Konfiguration zur Bestätigung.
```

### Manuell mit Docker Compose bereitstellen

Das folgende Beispiel stellt die Studio Community Edition zusammen mit einem neuen PostgreSQL-Container bereit.

**1. Verzeichnisse und Konfiguration vorbereiten**

```bash
mkdir -p studio/storage
cd studio

docker run --rm --entrypoint cat nocobase/studio-ce:latest \
  /app/config.example.yml > config.yml

openssl rand -hex 32
```

Bearbeiten Sie `config.yml` und führen Sie die folgenden Abschnitte in die entsprechenden Blöcke der extrahierten Vorlage ein (legen Sie keine doppelten Top-Level-Schlüssel an und behalten Sie die übrigen Standardwerte bei):

```yaml
app:
  publicOrigin: http://localhost:13000
  sampleData: false

i18n:
  defaultLocale: en-US

users:
  initialAdmin:
    username: admin
    email: admin@example.com
    password: replace-with-admin-password

secrets:
  keys:
    - version: 1
      key: replace-with-generated-key

auth:
  passwordReset:
    enabled: false
  emailAndPassword:
    enabled: true
    autoSignIn: false
    disableSignUp: true

database:
  default: main
  connections:
    main:
      dialect: postgres
      host: postgres
      port: 5432
      database: replace-with-database-name
      username: replace-with-database-user
      password: replace-with-database-password
      schemaManagement: managed
      migrations:
        autoRun: true
      seeds:
        autoRun: true
```

- Setzen Sie `app.publicOrigin` auf Schema, Host und Port, über die Browser auf Studio zugreifen (ohne abschließendes `/main`).
- `users.initialAdmin` greift nur beim ersten Start mit einer leeren Datenbank.
- Um eine bestehende PostgreSQL-Instanz anzubinden, passen Sie `database.connections.main` an und entfernen Sie den Dienst `postgres`, `depends_on` sowie das zugehörige Volume aus der Compose-Datei unten.

> [!NOTE] Sichern Sie Ihren Verschlüsselungsschlüssel
> `secrets.keys` verschlüsselt in Studio gespeicherte Zugangsdaten. Bewahren Sie den Schlüssel über Upgrades und Migrationen hinweg auf und sichern Sie ihn gemeinsam mit Ihrer Datenbank.

Die lokale Dateispeicherung funktioniert sofort mit einem Standardlimit von 20 MiB pro Datei. Wie Sie auf Amazon S3 oder S3-kompatiblen Objektspeicher umstellen, lesen Sie unter [Datei- und Artefaktspeicher](../reference/storage.md). Hinweise zu Einladungs- und Passwort-Reset-E-Mails finden Sie unter [Benachrichtigungen und Push](../admin/notifications.md#invitation-email), und alle weiteren Optionen in der [Konfigurationsreferenz](../reference/config.md).

**2. Compose-Datei anlegen und Studio starten**

Erstellen Sie `docker-compose.yml` im Verzeichnis `studio/` mit denselben Datenbank-Zugangsdaten wie in `config.yml`:

```yaml
services:
  studio:
    image: nocobase/studio-ce:latest
    init: true
    restart: unless-stopped
    depends_on:
      postgres:
        condition: service_healthy
    ports:
      - "127.0.0.1:13000:13000"
    volumes:
      - ./config.yml:/app/config.yml:ro
      - ./storage:/app/storage

  postgres:
    image: postgres:16
    command: ["postgres", "-c", "jit=off"]
    restart: unless-stopped
    environment:
      POSTGRES_DB: replace-with-database-name
      POSTGRES_USER: replace-with-database-user
      POSTGRES_PASSWORD: replace-with-database-password
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $$POSTGRES_USER -d $$POSTGRES_DB"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  postgres-data:
```

> [!TIP] PostgreSQL-JIT deaktivieren
> Studio führt zahlreiche kurze Abfragen aus, bei denen die JIT-Kompilierung von PostgreSQL Latenz hinzufügt, statt Zeit zu sparen. Der obige `command`-Eintrag deaktiviert JIT für den mitgelieferten Container. Bei einer externen PostgreSQL-Datenbank führen Sie `ALTER DATABASE "your_studio_database" SET jit = off;` aus, verbinden sich neu und prüfen, ob `SHOW jit;` `off` zurückgibt.

Der Studio-Container läuft unter **UID 1000**. Setzen Sie vor dem Start Eigentümer und Berechtigungen und prüfen Sie den Health-Endpunkt:

```bash
sudo chown 1000:1000 config.yml storage
sudo chmod 600 config.yml

docker compose config --quiet
docker compose up -d
docker compose ps
curl -fsS http://localhost:13000/main/api/healthz
```

Warten Sie, bis der Container `healthy` meldet und der Health-Endpunkt `"ok": true` zurückgibt.

## Reverse-Proxy und HTTPS

Die obige Port-Freigabe bindet Port `13000` ausschließlich an Localhost. Schalten Sie für den Team-Zugriff einen HTTPS-Reverse-Proxy mit **WebSocket**-Weiterleitung davor (und erhöhen Sie das Request-Body-Limit des Proxys, falls Sie das Anhangsgrößenlimit von Studio anheben). Mit Caddy auf demselben Host genügt:

```text
studio.example.com {
    reverse_proxy 127.0.0.1:13000
}
```

Sobald Ihre Domain eingerichtet ist, aktualisieren Sie `app.publicOrigin` in `config.yml` auf `https://studio.example.com` und erstellen Sie den Container neu:

```bash
docker compose up -d --force-recreate studio
```

## Erste Anmeldung prüfen

Öffnen Sie `https://<your-domain>/main/` und melden Sie sich mit den Zugangsdaten aus `users.initialAdmin` an.

![Anmeldung bei Studio mit dem ersten Administratorkonto](https://static-docs.nocobase.com/studio-en-login-20261111-normal-2x.webp)

Sie sollten eine leere Projektliste sehen, und auf der Anmeldeseite darf kein öffentlicher Registrierungslink erscheinen. Wenn Sie später Runner und die `nb-studio`-CLI verbinden, verwenden Sie immer die vollständige URL einschließlich `/main`.

![Leere Projektliste nach der ersten Anmeldung](https://static-docs.nocobase.com/studio-en-ce-empty-projects-20261119-7bcc68297d.webp)

Führen Sie vor dem Einladen des übrigen Teams eine kurze Funktionsprüfung durch:

- Laden Sie einen Anhang in einer Aufgabe oder einem Kommentar hoch, laden Sie die Seite neu und laden Sie ihn wieder herunter.
- Falls E-Mail konfiguriert ist, versenden Sie eine Testeinladung und öffnen Sie den Link.
- Falls Passwort-Reset aktiviert ist, testen Sie den Ablauf **Forgot password**.

Richten Sie als Nächstes [Studio mit einem lokalen Agenten betreiben](../admin/local-agent-ops.md) ein und fahren Sie danach mit [Ihr erstes Projekt vorbereiten](new-project.md) fort, um einen Git-Anbieter anzubinden, eine gemeinsame Runtime online zu bringen und Ihr erstes Projekt zu initialisieren (oder binden Sie GitHub, GitLab, Gitea bzw. Gitee direkt unter [Git-Plattform-Integrationen](../configure/git.md) an). Informationen zum laufenden Betrieb finden Sie unter [Upgrade und Backup](../admin/upgrade-and-backup.md).

## Fehlerbehebung

| Symptom | Was zu prüfen ist |
| --- | --- |
| Image-Pull läuft in einen Timeout oder liefert Unauthorized | Prüfen Sie Docker-Proxy-Einstellungen, ausgehenden Netzwerkzugriff und Registry-Zugangsdaten. |
| Container startet wiederholt neu | Führen Sie `docker compose logs --tail=100 studio` aus, um Datenbankverbindung und YAML-Syntax zu prüfen. |
| Konfiguration nicht lesbar oder `storage` nicht beschreibbar | Vergewissern Sie sich, dass `./config.yml` eine Datei ist (kein automatisch angelegtes Verzeichnis) und führen Sie `sudo chown 1000:1000 config.yml storage` aus. |
| Seite lädt nicht oder Anmelde-Callback schlägt fehl | Prüfen Sie, ob die URL `/main/` enthält, `app.publicOrigin` zur Browser-Adresse passt und Ihr Reverse-Proxy WebSockets weiterleitet. |
