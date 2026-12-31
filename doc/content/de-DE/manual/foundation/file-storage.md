---
title: Dateispeicher
metaDescription: Erfahren Sie, was der NocoBase-Dateispeicher leistet, welche Speicher-Backends unterstützt werden (lokaler Datenträger, S3-kompatibel, Alibaba Cloud OSS), wie Anhang-Isolierung und Browser-Vorschau funktionieren und wie Sie Datenträger in den Systemeinstellungen verwalten und prüfen.
---

Der **Dateispeicher** verwaltet Speicherung, Download-Autorisierung und Browser-Vorschau für sämtliche Geschäftsanhänge, Marken-Assets und Exporte Ihrer Anwendung. Ihr Geschäftscode spricht eine einheitliche Dateischnittstelle statt eines konkreten Anbieters an – Sie entwickeln lokal auf der Festplatte und wechseln in Produktion allein per Konfiguration auf S3 oder Alibaba Cloud OSS.

## Unterstützte Speicher-Backends

Administratoren fügen Datenträger unter **System settings › File storage** hinzu und ändern sie dort; Änderungen werden direkt nach dem Speichern ohne Neustart wirksam. Alternativ können Sie Datenträger unter `drive` in `config.yml` deklarieren; diese Änderungen erfordern einen Neustart:

| Backend | Ideal für | Zentrale Einstellungen |
| --- | --- | --- |
| **Lokales Dateisystem (`fs`)** | Lokale Entwicklung, Einzelknoten-Server oder gemeinsam genutzte Volumes (integrierter Standarddatenträger `local`) | `visibility` (private / public). Ein auf der Seite hinzugefügter lokaler Datenträger liegt immer unter `storage/uploads/<name>`; um ein anderes Verzeichnis oder ein gemountetes Volume zu verwenden, setzen Sie `location` in `config.yml` |
| **S3-kompatibel (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS und weitere S3-kompatible Dienste | `bucket`, `region`, optional `endpoint` / `forcePathStyle`, Zugangsdaten (oder IAM-Rolle) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), optionale HTTPS-`domain`, AccessKey oder ECS RAM Role (nicht beides) |

> [!TIP] Multi-Instanz-Deployments
> Containerisierte und geclusterte Knoten besitzen isolierte lokale Datenträger. Verwenden Sie in Multi-Instanz-Produktionsclustern `s3`, `oss` oder ein gemeinsam genutztes Volume; siehe [Cluster-Deployment](../operations/cluster/overview.md).

## Berechtigungsisolierung, Browser-Vorschau und Textextraktion

- **Berechtigungsisolierung auf Datensatzebene**: NocoBase verzichtet bewusst auf einen globalen Dateibrowser, der Anhänge aus allen Modulen in einen Ordner wirft. Jede Geschäftstabelle kann Dateien anhängen (mit integriertem Upload-Fortschritt, Wiederholung und Abbruch), und Downloads prüfen die Datensatzberechtigung über kurzlebige signierte URLs. Schlägt ein geschäftlicher Schreibvorgang fehl, werden hochgeladene Dateien automatisch bereinigt, um verwaiste Objekte zu vermeiden; verwaltete Dateien sind zudem Teil einheitlicher Backup-Archive.
- **Integrierte Browser-Vorschau & lokale Textextraktion**: Gängige Bilder, PDFs, Klartext/Markdown, Audio/Video sowie **DOCX, XLSX, PPTX** werden direkt im Browser dargestellt – auch bei privaten, authentifizierten Dateien (ältere Formate `.doc/.xls/.ppt` nutzen nur bei öffentlichen Links eine externe Vorschau; HTML, SVG und XML werden aus Sicherheitsgründen niemals inline gerendert). Text aus PDF- und Office-Dokumenten lässt sich zudem lokal in einem isolierten Serverprozess extrahieren (ohne Versand an externe Dienste) – für die [Wissensdatenbank](knowledge.md) und die Geschäftssuche.

## Datenträger verwalten

Öffnen Sie **System settings › File storage** (`/main/settings/file-storage`), um Speicher-Datenträger zu verwalten und einzusehen, welche Funktionen Dateien speichern. Gespeicherte Secrets werden auf dieser Seite niemals angezeigt.

- **Speicher hinzufügen**: Wählen Sie einen lokalen Datenträger, S3-kompatiblen Speicher, Alibaba Cloud OSS oder einen von einem Plugin bereitgestellten Typ und füllen Sie die Einstellungen aus. Vor dem Speichern schreibt, liest, verlinkt und löscht der Server eine temporäre Datei mit diesen Einstellungen. Schlägt ein Schritt fehl, wird nichts gespeichert.
- **Bearbeiten**: Typ, Verzeichnis eines lokalen Datenträgers sowie Bucket und Region von S3 und OSS lassen sich nach dem Anlegen nicht mehr ändern; legen Sie stattdessen einen neuen Datenträger an. Enthält der Datenträger bereits Dateien, liest der Server vor dem Speichern zusätzlich eine davon, damit bestehende Dateien durch eine Änderung nicht unlesbar werden.
- **Als Standard festlegen**: Der Datenträger wird zuerst geprüft; schlägt die Prüfung fehl, bleibt der bisherige Standard unverändert. Nach dem Wechsel landen neue Uploads, die dem Standard folgen, auf dem neuen Datenträger. Bestehende Dateien bleiben an ihrem bisherigen Ort und sind weiterhin herunterladbar. Nur ein privater Datenträger kann als Standard festgelegt werden.
- **Sichtbarkeit ändern**: Alle Datenträger außer dem Standarddatenträger und dem integrierten Datenträger `local` können zwischen privat und öffentlich wechseln. Der Wechsel aktualisiert nicht automatisch die Berechtigungen bestehender Dateien, beeinflusst aber, wer sie öffnen kann: Nach dem Wechsel auf öffentlich können alte private Dateien exponiert sein, und neue Uploads sind ebenfalls öffentlich. Nach dem Wechsel auf privat funktionieren alte öffentliche Links möglicherweise nicht mehr, und die öffentliche Adresse eines lokalen Datenträgers wird nicht mehr ausgeliefert. Stellen Sie vor dem Veröffentlichen sicher, dass der Datenträger nichts enthält, das privat bleiben muss.
- **Integrierter Datenträger `local`**: Unabhängig davon, ob er als Standard dient oder nicht, lässt sich nur seine maximale Dateigröße ändern; löschen lässt er sich nicht.
- **Deployment-Einstellungen wiederherstellen**: Setzt einen aus dem Deployment stammenden und auf dieser Seite geänderten Datenträger auf die bereitgestellten Einstellungen zurück. Auch hier wird der Datenträger zuvor geprüft.

![System settings › File storage: 1 Schaltflächen zum Prüfen aller Datenträger und zum Hinzufügen von Speicher, 2 Prüfergebnis je Datenträger, 3 Zeilenmenü mit den Aktionen für einen Datenträger](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v3.webp)

### Prüfen, ob ein Datenträger funktioniert

Wenn jemand mit der Berechtigung **Check storage** die Seite öffnet, wird jeder vollständig konfigurierte Datenträger ohne Ergebnis einmal automatisch geprüft. Sie können außerdem jederzeit im Zeilenmenü eines Datenträgers auf **Check storage** oder oben auf **Check all disks** klicken. Eine Prüfung schreibt, liest und löscht lediglich eine temporäre Datei im Verzeichnis `nocobase-check/` des Datenträgers, tastet keine Geschäftsdateien an und wird in den [Audit-Protokollen](audit-logs.md) festgehalten. Bei mehreren Instanzen wird nur die antwortende Instanz geprüft.

### Datenträger, die nicht gelöscht werden können

Integrierte Datenträger sowie Datenträger aus dem Anwendungscode oder aus `config.yml` bieten keine Aktion **Delete**.

Bei einem über die Seite hinzugefügten Datenträger ist **Delete** nicht verfügbar (die Seite zeigt den Grund an), wenn:

- er der Standarddatenträger ist;
- eine Einstellung ihn benennt, zum Beispiel der Datenträger für Build-Artefakte oder Backups beim Anwendungs-Hosting;
- eine Funktion neue Dateien darauf speichert oder noch Dateien darauf liegen;
- die Dateien einer Funktion nicht gezählt werden konnten.

Das Löschen eines Datenträgers entfernt nur seine Konfiguration; Dateien werden nicht verschoben.

### Sehen, welche Funktionen Dateien speichern

Der Tab **Features** listet jede Funktion auf, die Dateien speichert, den verwendeten Datenträger, ob Downloads Anmeldung und Berechtigung erfordern sowie Anzahl und Gesamtgröße der Dateien. Sind die entsprechenden Plugins aktiviert, erscheinen hier auch Audit-Exporte und Build-Artefakte des Anwendungs-Hostings.

![System settings › File storage › Features: 1 Tab Features, 2 verwendeter Datenträger je Funktion, 3 Download-Methode, 4 Anzahl und Gesamtgröße der Dateien](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-features-v3.webp)

## Betriebliche Rahmenbedingungen

- **Wechsel des Standarddatenträgers lässt bestehende Dateien unberührt**: Nur neue Uploads gelangen auf den neuen Datenträger. Bestehende Dateien werden weiterhin von dem Datenträger gelesen, der sie enthält – deshalb löscht die Seite keinen Datenträger, auf dem noch Dateien liegen. In `config.yml` deklarierte Datenträger haben diesen Schutz nicht; entfernen Sie keinen davon von Hand, solange er noch genutzt wird.
- **Proxy-Body-Limits abgleichen**: Jeder Datenträger erzwingt `maxFileSizeMb` (Standard: `20 MB`). Heben Sie beim Erhöhen auch die Limits in Nginx bzw. Ingress (z. B. `client_max_body_size`) entsprechend an.
- **Datensatzlöschung behält physische Dateien standardmäßig bei**: Beim Entfernen eines Anhang-Datensatzes werden zunächst nur die Metadaten gelöscht, um versehentlichen Datenverlust zu verhindern; eine gezielte Objektbereinigung erfolgt bei Bedarf je Funktion.
- **Administratorberechtigungen**: Unter [Rollen und Berechtigungen](roles-and-permissions.md) erfordert das Öffnen dieser Seite den Seitenzugriff **File storage** und **View**. Das Prüfen eines Datenträgers erfordert **Check storage**. Das Hinzufügen, Ändern oder Löschen von Datenträgern sowie die Auswahl des Standards erfordert **Configure storage** – eine sensible Berechtigung, die nur an Administratoren im Systembetrieb vergeben werden sollte.

## Speicher konfigurieren oder Anhänge mit dem Coding-Agenten hinzufügen

Sie können dies direkt auf der Seite erledigen. Wenn Sie die Speichereinstellungen stattdessen zusammen mit Ihrem Deployment verwalten möchten, bitten Sie Ihren Coding-Agenten, `config.yml` zu bearbeiten:

```prompt
Füge einen Alibaba-Cloud-OSS-Datenträger als Standardspeicher in config.yml hinzu (mit Platzhalter-Zugangsdaten und oss-cn-hangzhou), erhöhe das Limit pro Datei auf 50 MB und behalte den bestehenden lokalen Datenträger bei, damit alte Dateien weiterhin zugänglich bleiben.
```

```prompt
Ergänze auf der Detailseite von Verträgen privaten Anhang-Upload, eine Dateiliste und Browser-Vorschau über den Standarddatenträger unter contracts/, sodass Downloads ausschließlich für Mitglieder möglich sind, die den jeweiligen Vertrag einsehen dürfen.
```

## Weiterführende Dokumentation

- Berechtigungen und Audit-Chronik: [Rollen und Berechtigungen](roles-and-permissions.md) · [Audit-Protokolle](audit-logs.md)
- Cluster & Konfiguration: [Cluster-Deployment](../operations/cluster/overview.md) · [Konfiguration](../operations/configuration.md)
- Entwicklerreferenz: [Entwickeln › Dateispeicher](../../develop/app/server/file-storage.md)
