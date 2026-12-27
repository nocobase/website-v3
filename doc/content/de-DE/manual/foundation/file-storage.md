---
title: Dateispeicher
metaDescription: Erfahren Sie, was der NocoBase-Dateispeicher leistet, welche Speicher-Backends unterstützt werden (lokaler Datenträger, S3-kompatibel, Alibaba Cloud OSS), wie Anhang-Isolierung und Browser-Vorschau funktionieren und wie Sie Datenträger in den Systemeinstellungen prüfen.
---

Der **Dateispeicher** verwaltet Speicherung, Download-Autorisierung und Browser-Vorschau für sämtliche Geschäftsanhänge, Marken-Assets und Exporte Ihrer Anwendung. Ihr Geschäftscode spricht eine einheitliche Dateischnittstelle statt eines konkreten Anbieters an – Sie entwickeln lokal auf der Festplatte und wechseln in Produktion allein per Konfiguration auf S3 oder Alibaba Cloud OSS.

## Unterstützte Speicher-Backends

Deklarieren Sie Datenträger unter `drive` in `config.yml` (oder per Umgebungsvariablen) und starten Sie anschließend neu oder rollen Sie neu aus:

| Backend | Ideal für | Zentrale Einstellungen |
| --- | --- | --- |
| **Lokales Dateisystem (`fs`)** | Lokale Entwicklung, Einzelknoten-Server oder gemeinsam genutzte Volumes (integrierter Standarddatenträger `local`) | `location` (Standard: `storage/`), `visibility` (private / public) |
| **S3-kompatibel (`s3`)** | AWS S3, MinIO, Cloudflare R2, Tencent COS und weitere S3-kompatible Dienste | `bucket`, `region`, optional `endpoint` / `forcePathStyle`, Zugangsdaten (oder IAM-Rolle) |
| **Alibaba Cloud OSS (`oss`)** | Alibaba Cloud OSS | `bucket`, `region` (`oss-<region>`), optionale HTTPS-`domain`, AccessKey oder ECS RAM Role (nicht beides) |

> [!TIP] Multi-Instanz-Deployments
> Containerisierte und geclusterte Knoten besitzen isolierte lokale Datenträger. Verwenden Sie in Multi-Instanz-Produktionsclustern `s3`, `oss` oder ein gemeinsam genutztes Volume; siehe [Cluster-Deployment](../operations/cluster/overview.md).

## Berechtigungsisolierung, Browser-Vorschau und Textextraktion

- **Berechtigungsisolierung auf Datensatzebene**: NocoBase verzichtet bewusst auf einen globalen Dateibrowser, der Anhänge aus allen Modulen in einen Ordner wirft. Jede Geschäftstabelle kann Dateien anhängen (mit integriertem Upload-Fortschritt, Wiederholung und Abbruch), und Downloads prüfen die Datensatzberechtigung über kurzlebige signierte URLs. Schlägt ein geschäftlicher Schreibvorgang fehl, werden hochgeladene Dateien automatisch bereinigt, um verwaiste Objekte zu vermeiden; verwaltete Dateien sind zudem Teil einheitlicher Backup-Archive.
- **Integrierte Browser-Vorschau & lokale Textextraktion**: Gängige Bilder, PDFs, Klartext/Markdown, Audio/Video sowie **DOCX, XLSX, PPTX** werden direkt im Browser dargestellt – auch bei privaten, authentifizierten Dateien (ältere Formate `.doc/.xls/.ppt` nutzen nur bei öffentlichen Links eine externe Vorschau; HTML, SVG und XML werden aus Sicherheitsgründen niemals inline gerendert). Text aus PDF- und Office-Dokumenten lässt sich zudem lokal in einem isolierten Serverprozess extrahieren (ohne Versand an externe Dienste) – für die [Wissensdatenbank](knowledge.md) und die Geschäftssuche.

## Datenträger prüfen und verifizieren

Öffnen Sie **System settings › File storage** (`/main/settings/file-storage`) für eine schreibgeschützte Übersicht der konfigurierten Datenträger und registrierten Funktionen (es werden ausschließlich geschwärzte Pfadangaben gezeigt, niemals Secrets im Klartext):

![System settings › File storage mit konfigurierten Datenträgern, Sichtbarkeit, Größenlimit, Funktionsanzahl und der Aktion Check](https://static-docs.nocobase.com/v3/manual/foundation/file-storage-disks-v2.webp)

- **Speicher- und Verbindungsprüfungen**: Prüfen Sie Sichtbarkeit, Größenlimit pro Datei, Nutzungsanzahl und Konfigurationsquelle jedes Datenträgers. Klicken Sie auf **Check** oder **Check all disks**, um eine vierstufige Prüfung im Unterverzeichnis `nocobase-check/` auszuführen (temporäre Datei schreiben → zurücklesen und prüfen → Download-URL erzeugen → temporäre Datei löschen), ohne Geschäftsdateien anzutasten; jede Prüfung wird in den [Audit-Protokollen](audit-logs.md) festgehalten.
- **Registrierte Funktionen**: Wechseln Sie zu **Features**, um nachzuvollziehen, welche Plugins und Module Dateitabellen besitzen, auf welchen Datenträger sie schreiben, ob Downloads eine Anmeldung verlangen oder öffentliche Links nutzen sowie wie viele Dateien und Bytes dort liegen.

![System settings › File storage › Features mit Liste der registrierten Anhangtabellen, Zieldatenträger und Zugriffsrichtlinien](https://static-docs.nocobase.com/v3/manual/agent/verify-file-storage-v2.webp)

## Betriebliche Rahmenbedingungen

- **Wechsel des Standarddatenträgers erhält den Bestand**: Eine Änderung von `drive.default` gilt nur für neue Uploads; belassen Sie ältere Einträge unter `drive.disks`, damit bestehende Dateien lesbar bleiben.
- **Proxy-Body-Limits abgleichen**: Jeder Datenträger erzwingt `maxFileSizeMb` (Standard: `20 MB`). Heben Sie beim Erhöhen auch die Limits in Nginx bzw. Ingress (z. B. `client_max_body_size`) entsprechend an.
- **Datensatzlöschung behält physische Dateien standardmäßig bei**: Beim Entfernen eines Anhang-Datensatzes werden zunächst nur die Metadaten gelöscht, um versehentlichen Datenverlust zu verhindern; eine gezielte Objektbereinigung erfolgt bei Bedarf je Funktion.
- **Administratorberechtigungen**: Unter [Rollen und Berechtigungen](roles-and-permissions.md) erfordert das Aufrufen dieser Ansicht den Seitenzugriff **File storage** sowie **View**; das Ausführen von Prüfungen benötigt zusätzlich **Check storage**.

## Speicher konfigurieren oder Anhänge mit dem Coding-Agenten hinzufügen

```prompt
Füge einen Alibaba-Cloud-OSS-Datenträger als Standardspeicher in config.yml hinzu (mit Platzhalter-Zugangsdaten und oss-cn-hangzhou), erhöhe das Limit pro Datei auf 50 MB und behalte den bestehenden lokalen Datenträger bei, damit alte Dateien weiterhin zugänglich bleiben.
```

```prompt
Ergänze auf der Detailseite von Verträgen privaten Anhang-Upload, eine Dateiliste und Browser-Vorschau über den Standarddatenträger unter contracts/, sodass Downloads ausschließlich für Mitglieder möglich sind, die den jeweiligen Vertrag einsehen dürfen.
```

## Weiterführende Dokumentation

- FAQ zum Objektspeicher: [Können Dateien in Alibaba Cloud OSS oder S3 gespeichert werden?](../../guides/faq/object-storage.md)
- Berechtigungen und Audit-Chronik: [Rollen und Berechtigungen](roles-and-permissions.md) · [Audit-Protokolle](audit-logs.md)
- Cluster & Konfiguration: [Cluster-Deployment](../operations/cluster/overview.md) · [Konfiguration](../operations/configuration.md)
- Entwicklerreferenzen: [Entwickeln › Dateispeicher](../../core/framework/file-storage.md) · [Dateiverwaltung](../../core/using-plugins/data-and-files/file-management.md)
