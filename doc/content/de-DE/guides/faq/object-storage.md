---
title: "Können Dateien in Alibaba Cloud OSS oder einem anderen Objektspeicher abgelegt werden?"
deprecated: true
---

Ja. Die Speicherbibliothek von Core stellt einen nativen `oss`-Treiber sowie einen `s3`-Treiber für S3-kompatible Dienste bereit. Das Datei-Plugin ergänzt darauf aufbauend Dateidatensätze, Uploads, Downloads und Zugriffskontrolle. Siehe [Dateispeicher und Treiber](../../core/framework/file-storage.md) und [Dateiverwaltung](../../core/using-plugins/data-and-files/file-management.md).

Für Alibaba Cloud OSS fügen Sie unter `drive.disks` einen Datenträger mit `driver: oss` hinzu, konfigurieren Bucket, Region und serverseitige Zugangsdaten und wählen ihn über `drive.default` oder die Dateikonfiguration der jeweiligen Geschäftsfunktion aus. Nutzen Sie AccessKey-Zugangsdaten oder eine ECS RAM Role, sofern die Laufzeitumgebung deren Voraussetzungen erfüllt. Konfigurationsfelder und Netzwerkanforderungen finden Sie in der [Konfiguration des OSS-Treibers](https://github.com/nocobase/nocobase/blob/2d79f24347b38e9286ffc5eac0ba451d7dae2841/packages/libs/drive/skills/nocobase-drive/references/oss.md).

Bewahren Sie Schlüssel ausschließlich in der serverseitigen Konfiguration auf. Konfigurieren Sie Bucket-Zugriffsrichtlinien und Dateiberechtigungen der Anwendung getrennt voneinander und testen Sie anschließend Uploads, Downloads sowie Zugriffsversuche unberechtigter Benutzer. Eine Änderung des Standarddatenträgers wirkt sich nur auf neue Dateioperationen aus, die diesen Standard verwenden; bestehende Objekte werden weder verschoben noch werden Dateidatensätze aktualisiert. Eine Migration erfordert zusätzlich das Kopieren der Objekte und das Aktualisieren der Datensätze.
