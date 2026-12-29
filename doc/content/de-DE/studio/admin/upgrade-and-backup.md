---
title: Upgrade und Backup
metaDescription: Sichern Sie Studio-Datenbanken, Konfigurationen, Verschlüsselungsschlüssel und Speicherdateien, aktualisieren Sie Server, Runner und CLI sicher und verifizieren Sie konsistente Rollbacks.
---

Konsistente Backups und disziplinierte Upgrades sorgen dafür, dass Sie neue Studio-Funktionen und Sicherheitskorrekturen zeitnah einspielen können, während Aufgaben, verschlüsselte Zugangsdaten und Build-Artefakte jederzeit vollständig wiederherstellbar bleiben. Erstellen Sie vor jedem Upgrade ein konsistentes Backup.

## Backup-Strategie

Ein vollständiges Backup muss alle vier Komponenten gemeinsam umfassen – keine darf fehlen:

| Komponente | Umfang | Hinweise |
| --- | --- | --- |
| Datenbank | PostgreSQL-Dump oder Snapshot einer verwalteten Datenbank | Speichert Projekte, Aufgaben, Berechtigungen, Laufhistorien und Metadaten |
| Konfiguration | `config.yml`, Compose-Dateien und Reverse-Proxy-Konfigurationen | Stellt Laufzeiteinstellungen und Integrationsendpunkte wieder her |
| Verschlüsselungsschlüssel | `secrets.keys` und `push.privateKey` aus `config.yml` | Ein Verlust verhindert das Entschlüsseln gespeicherter Zugangsdaten und macht Push-Abonnements ungültig |
| Dateien und Artefakte | Lokales `storage`-Verzeichnis oder S3-/OSS-Anhänge, Skills und Artefakte | Sichern Sie die Datenbanken Ihrer Geschäftsanwendungen separat gemäß Ihrem Anwendungs-Backup-Plan |

Am Beispiel des Docker-Compose- und PostgreSQL-Setups aus [Studio bereitstellen](../setup/install.md) erstellen Sie im Deployment-Verzeichnis einen logischen Datenbank-Dump:

```bash
mkdir -p backup
BACKUP_FILE="backup/studio-$(date +%F-%H%M%S).dump"
docker compose exec -T postgres pg_dump -U studio -Fc studio > "$BACKUP_FILE"
printf '%s\n' "$BACKUP_FILE"
```

Passen Sie Datenbankbenutzer und Datenbankname an Ihre Umgebung an. Um Konsistenz zwischen Datenbankeinträgen und gespeicherten Dateien sicherzustellen, pausieren Sie Schreibvorgänge während des Backup-Zeitfensters oder nutzen Sie einen Speicherdienst mit konsistenten Snapshots.

## Studio aktualisieren

Die Compose-Datei verwendet standardmäßig das Tag `latest` (siehe [Studio bereitstellen](../setup/install.md)); für ein Upgrade laden Sie das Image einfach neu:

1. Erstellen Sie ein vollständiges Backup von Datenbank, Konfiguration, Verschlüsselungsschlüsseln und persistenten Dateien und notieren Sie die aktuelle Studio-Version für ein mögliches Rollback.
2. Prüfen Sie, ob `services.studio.image` in Ihrer Compose-Datei das Tag `latest` verwendet. Verwenden Sie ein Versions-Tag nur, wenn Sie eine bestimmte Version benötigen, etwa wenn der Upgrade-Zeitraum Ihrer kommerziellen Lizenz abgelaufen ist.
3. Laden Sie das neue Image herunter und erstellen Sie den Studio-Container neu:

```bash
docker compose pull studio
docker compose up -d studio
docker compose ps
docker compose logs --tail=100 studio
```

Studio führt erforderliche Datenbankmigrationen beim Start automatisch aus. Sobald der Container fehlerfrei läuft, prüfen Sie Anmeldung, Projektaufgabenlisten, Download von Anhängen, Git-Verbindungen sowie den Online-Status der Runtimes.

## Runner und CLI aktualisieren

Nach dem Upgrade des Studio-Servers beziehen sowohl Runner als auch die lokale CLI die passende Version direkt von Ihrer verbundenen Studio-Instanz – externe Registries sind dafür nicht erforderlich:

- **Runner (`nocobase-runner`)**: Über das Installationsskript eingerichtete Runner haben automatische Updates standardmäßig aktiviert und aktualisieren sich zwischen einzelnen Aufgaben. Alternativ lösen Sie das Update auf dem Runner manuell mit `nocobase-runner update` aus (übergeben Sie `--server`, wenn der Runner mit mehreren Studio-Instanzen verbunden ist). Siehe [nocobase-runner CLI-Referenz](../reference/runner.md).
- **Lokale CLI (`nb-studio`)**: Führen Sie `nb-studio update` aus, um die CLI zu aktualisieren und registrierte Skills lokaler Coding-Tools automatisch auf den neuesten Stand zu bringen. Siehe [nb-studio CLI-Referenz](../reference/cli.md).

Ist eine Runner- oder CLI-Version mit dem Server inkompatibel, weisen sowohl die Runtimes-Seite in Studio als auch die CLI-Ausgabe im Terminal auf das erforderliche Update hin.

## Rollback und Verifizierung

Treten nach einem Upgrade unerwartete Probleme auf oder ist eine Notfallwiederherstellung nötig, setzen Sie strikt auf einen einzigen konsistenten Backup-Zeitpunkt zurück:

1. Stoppen Sie den aktuellen Studio-Dienst und sichern Sie eine isolierte Kopie des aktuellen Zustands.
2. Stellen Sie `config.yml` (insbesondere die vollständigen Einträge `secrets.keys` und `push.privateKey`), gespeicherte Dateien und die Datenbank aus demselben Backup-Zeitpunkt wieder her.
3. Starten Sie die zu diesem Backup-Zeitpunkt passende Studio-Image-Version.
4. Verifizieren Sie Anmeldung, Aufgabendetails, Download von Anhängen, Git-Konnektivität und Runner-Heartbeats.

Einen logischen PostgreSQL-Dump spielen Sie in eine **leere Datenbank** ein (ersetzen Sie Backup-Pfad, Benutzer und Datenbankname durch Ihre eigenen Werte):

```bash
BACKUP_FILE="backup/studio-2026-12-18-093000.dump"
docker compose exec -T postgres pg_restore -U studio -d studio < "$BACKUP_FILE"
```

> [!WARNING] Einschränkungen bei Rollback und Migration
> - Spielen Sie ein Backup niemals direkt über eine Datenbank ein, die bereits Daten enthält. Leeren Sie sie zuvor oder wechseln Sie gemäß Ihrem Wiederherstellungsverfahren auf eine frische leere Datenbank, um Datensatzkonflikte zu vermeiden.
> - Hat eine neuere Version nicht umkehrbare Schema- oder Datenmigrationen ausgeführt, setzen Sie nicht einfach nur das Image-Tag zurück. Stellen Sie zuerst Datenbank und Dateien aus dem Stand vor dem Upgrade wieder her und starten Sie erst danach das passende ältere Image.
> - Behalten Sie bei jeder Wiederherstellung unbedingt die ursprünglichen `secrets.keys` bei – andernfalls lassen sich verschlüsselte Git-Zugangsdaten, Runtime-Variablen und Push-Abonnements nicht mehr entschlüsseln.
