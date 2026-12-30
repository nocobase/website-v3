---
title: Speicherkonfiguration
metaDescription: Konfigurieren Sie lokalen Speicher, S3-kompatiblen Objektspeicher oder Alibaba Cloud OSS für Aufgabenanhänge, Skills und Release-Artefakte in Studio samt Upload-Größenlimits.
---

Studio kann Aufgaben- und Konversationsanhänge, Dateien der Skill-Bibliothek sowie Release-Build-Artefakte auf lokalem Speicher, in S3-kompatiblem Objektspeicher oder in Alibaba Cloud OSS ablegen. Sie können Benutzer-Uploads und Build-Artefakte passend zu Ihrer Bereitstellungsarchitektur trennen und Dateigrößenlimits pro Disk unabhängig festlegen.

Allgemeine Regeln zum Bearbeiten, Zusammenführen und Neuerstellen von Containern nach Änderungen an `config.yml` finden Sie in der [Konfigurationsreferenz](config.md). Nachfolgend sehen Sie die unterstützten Speichertreiber und direkt einsetzbare Konfigurationsbeispiele:

| Treiber (`driver`) | Zielspeicher | Anhangs-Uploads | Release-Artefakte |
| --- | --- | --- | --- |
| `fs` | Lokaler persistenter Speicher oder gemeinsamer Mount | Unterstützt | Unterstützt |
| `s3` | Amazon S3 und S3-kompatible Dienste (MinIO, R2 usw.) | Unterstützt | Unterstützt |
| `oss` | Native Alibaba Cloud OSS-API | Unterstützt | Noch nicht per Disk-Namen-Verweis unterstützt |

## Lokaler Festplattenspeicher

Standardmäßig verwendet Studio das lokale Dateisystem (`driver: fs`). Binden Sie bei Docker-Bereitstellungen stets `/app/storage` in ein persistentes Host-Verzeichnis ein und stellen Sie sicher, dass der Studio-Prozess Lese- und Schreibrechte besitzt:

```yaml
drive:
  default: local
  disks:
    local:
      driver: fs
      location: /app/storage
      visibility: private
```

Setzen Sie `location` bei Bereitstellungen ohne Docker auf Ihr persistentes Speicherverzeichnis.

## S3-kompatibler Objektspeicher

Für Amazon S3, MinIO, Cloudflare R2 und andere S3-kompatible Dienste konfigurieren Sie `driver: s3` mit privater Sichtbarkeit:

```yaml
drive:
  default: s3
  disks:
    s3:
      driver: s3
      bucket: example-studio-files
      region: us-east-1
      supportsACL: false
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        secretAccessKey: replace-with-access-key-secret
```

| Feld | Beschreibung |
| --- | --- |
| `bucket` / `region` | Bucket-Name und Region |
| `endpoint` | Dienst-Endpunkt-URL für MinIO, Cloudflare R2 oder andere S3-kompatible Dienste; bei Amazon S3 weglassen |
| `forcePathStyle` | Auf `true` setzen, wenn der Dienst pfadbasierte Bucket-URLs erfordert |
| `supportsACL` | Auf `false` setzen für Buckets mit deaktivierten Objekt-ACLs |
| `credentials` | Zugriffsschlüsselpaar; auf `{}` setzen, um die Standard-Anmeldekette des AWS SDK (z. B. eine IAM-Rolle) zu verwenden |

Stellen Sie sicher, dass der Bucket in Ihrer Cloud-Konsole selbst als privat konfiguriert ist – `visibility: private` ändert nicht die Bucket-Richtlinie beim Anbieter.

## Alibaba Cloud OSS

Alibaba Cloud OSS nutzt den nativen Treiber `driver: oss`. Beachten Sie, dass das Feld für den geheimen Schlüssel hier `accessKeySecret` heißt (anders als `secretAccessKey` bei S3):

```yaml
drive:
  default: oss
  disks:
    oss:
      driver: oss
      bucket: example-studio-files
      region: oss-cn-hangzhou
      visibility: private
      credentials:
        accessKeyId: replace-with-access-key-id
        accessKeySecret: replace-with-access-key-secret
```

| Feld | Beschreibung |
| --- | --- |
| `region` | Regionskennung mit dem Präfix `oss-`, z. B. `oss-cn-hangzhou` |
| `internal` | Auf `true` setzen für Verbindungen über den internen Alibaba-Cloud-Endpunkt (erfordert Netzwerkerreichbarkeit) |
| `domain` | Eigene HTTPS-Domain, die an den Bucket gebunden ist (ohne Pfad) |
| `timeout` | Anfrage-Timeout in Millisekunden (Standard: `600000`) |
| `supportsACL` | Legt fest, ob der Objektzugriff über ACLs gesteuert wird |

Läuft Studio auf einer Alibaba-Cloud-ECS-Instanz mit zugewiesener RAM-Rolle, nutzen Sie die Instanzrollen-Authentifizierung statt statischer Schlüssel (kombinieren Sie keine statischen Schlüssel mit `provider`):

```yaml
credentials:
  provider: aliyun-ecs-ram-role
  # roleName: studio-storage # Optional; wird ohne Angabe automatisch aus den Instanzmetadaten ermittelt
```

## Größenlimits

### Limit pro Einzelanhang

Größenlimits für Anhänge in Aufgaben, Kommentaren und Agenten-Konversationen werden je Ziel-Disk über `maxFileSizeMb` gesteuert (positive Ganzzahl in MiB; Standard: `20`):

```yaml
drive:
  disks:
    local:
      maxFileSizeMb: 50
```

- Jede Disk kann ein eigenes Limit definieren; eine nicht-positive Ganzzahl auf einer beliebigen Disk verhindert den Start von Studio.
- Wenn Sie das Upload-Limit erhöhen, passen Sie auch das Request-Body-Limit Ihres Reverse-Proxys (z. B. `client_max_body_size` in Nginx) sowie `api.bodyLimit` in `config.yml` (falls aktiviert) an und planen Sie Puffer für die Multipart-Formularkodierung ein. Starten Sie Studio nach den Änderungen neu und laden Sie den Browser neu.

### Speicher und Größenlimit für Release-Artefakte

Release-Build-Artefakte werden unabhängig von Benutzer-Uploads konfiguriert: Eine Änderung von `drive.default` verschiebt Artefakte nicht (Standardpfad: `/app/storage/releases/artifacts`). Um Artefakte im Objektspeicher abzulegen, verweisen Sie unter `releases.artifact` auf eine vorhandene private `fs`- oder `s3`-Disk:

```yaml
releases:
  maxArtifactSizeMB: 256 # Limit pro Build-Artefakt in MiB (Standard: 256)
  artifact:
    disk: s3
    prefix: releases/artifacts
```

- **Erreichbarkeit aus beiden Ebenen**: Sowohl der Studio-Server als auch der Dienst für gehostete Vorschauen müssen den Artefaktspeicher lesen können. Gibt eine Datei-Disk direkte Download-URLs an den Browser aus, muss diese Speicher-Domain ebenfalls aus den Browsern der Benutzer erreichbar sein.
- **Keine automatische Migration**: Ein Disk-Wechsel oder eine Änderung von `prefix` kopiert vorhandene Dateien oder Artefakte nicht automatisch. Kopieren Sie bestehende Objekte unter Beibehaltung ihrer Schlüssel, bevor Sie `config.yml` aktualisieren. Belassen Sie das `storage`-Verzeichnis des Studio-Containers auch dann dauerhaft gemountet, wenn sämtliche Dateien im Objektspeicher liegen.

Prüfen Sie nach einem Speicherwechsel den End-to-End-Zugriff in drei Schritten:

1. Laden Sie eine Testdatei in eine Aufgabe oder einen Eintrag der Wissensdatenbank hoch, laden Sie die Seite neu und laden Sie die Datei wieder herunter.
2. Führen Sie einen Anwendungs-Build aus und bestätigen Sie, dass das Artefakt erfolgreich hochgeladen wird.
3. Öffnen Sie die zugehörige PR-Vorschau oder Test-App und prüfen Sie, ob der Dienst für gehostete Vorschauen das Artefakt herunterlädt und sauber startet.
