---
title: Audit-Protokolle
metaDescription: Vergleichen Sie das Open-Source-Datei-Auditing und die Enterprise-Konsole für Audit-Protokolle, durchsuchen und filtern Sie Ereignisse, prüfen Sie geschwärzte Snapshots, exportieren Sie Excel-Berichte und steuern Sie die Aufbewahrungsdauer.
minimumEdition: enterprise
---

**Audit-Protokolle** führen eine unveränderliche Chronik aller kritischen Aktionen in Ihrer Anwendung – wer wann, von wo, an welchen Datensätzen welche Aktion ausgeführt hat und mit welchem Ergebnis. Einträge lassen sich weder über die Oberfläche noch über die API bearbeiten oder löschen.

- **Zugang für Administratoren**: **System settings › Audit logs** (`/main/settings/system/audit-logs`)

## Open-Source-Datei-Audit vs. Enterprise-Konsole

Das Open-Source-Datei-Audit und die Enterprise-Audit-Konsole teilen sich dieselbe Erfassungs- und Schwärzungs-Engine und lassen sich einzeln oder kombiniert unter `audit.transports` in `config.yml` konfigurieren:

| Funktion | Open-Source-Vorlage | Enterprise-Plugin |
| --- | --- | --- |
| **Speicherziel** | Lokale rotierende `.jsonl`-Dateien (`driver: file`) | Anwendungsdatenbank (`driver: database`, kombinierbar mit `file`) |
| **UI & Export** | Keine – Weiterleitung der Dateien an externe Log-Kollektoren | Such- und Filterkonsole, Detail-Drawer, Excel-Export im Hintergrund, Online-Aufbewahrungsregeln |

> [!NOTE]
> Solange `audit.transports` nicht konfiguriert ist, werden keine Audit-Ereignisse aufgezeichnet. Für die Enterprise-Konsole müssen das Audit-Logs-Plugin aktiviert, dessen Migration ausgeführt und ein Transport mit `driver: database` konfiguriert sein.

Authentifizierung, Benutzer, Berechtigungen, API-Schlüssel, Konfigurationsänderungen, Zeitpläne, Benachrichtigungen, E-Mail, Freigaben, Dateien, Agentenläufe, Audit-Exporte sowie reguläre Datenänderungen werden automatisch protokolliert (reine Leseabfragen sind ausgenommen). Ereignisse unterscheiden vier Akteurstypen (**User, API key, Agent run, Anonymous**) sowie drei Ergebnisse (**Succeeded, Failed, Denied**) und nutzen eine nicht-blockierende Zustellung, damit Audit-Fehler den Geschäftsbetrieb niemals aufhalten.

## Suche, geschwärzte Snapshots und Excel-Export

![System settings › Audit logs beim Filtern von Vorgängen nach Zeitraum, Aktion, Ressource, Akteurstyp und Ergebnis](https://static-docs.nocobase.com/v3/manual/foundation/audit-logs-list.webp)

- **Filterung, Vorher-/Nachher-Diff und Anfrage-Korrelation**: Filtern Sie nach Zeitraum, Aktion, Ressource, Ergebnis, Akteurstyp (wobei sowohl **Akteur als auch Vertretener** erfasst werden, wenn ein Agent oder API-Schlüssel im Namen einer Person handelt), Benutzer-ID, IP oder Request-ID (bis zu `10.000` Zeilen direkt in der Liste durchsuchbar; für ältere Zeiträume Filter eingrenzen oder exportieren). Öffnen Sie eine Zeile, um betroffene Tabellen, Schlüssel und **feldgenaue Vorher-/Nachher-Diffs** einzusehen und zu allen Ereignissen mit derselben `requestId` zu springen.
- **Automatische Schwärzung**: Request-/Response-Bodies sind standardmäßig deaktiviert; bei Aktivierung werden Passwörter, Tokens, Secrets, JWTs und Webhook-Zugangsdaten vor der Speicherung automatisch durch `******` ersetzt (ab `16 KB` abgeschnitten).
- **Excel-Export im Hintergrund**: Benutzer mit der Berechtigung **Export logs** können alle passenden Einträge als `.xlsx` exportieren (ohne 10.000-Zeilen-Limit, ohne Body-Snapshots, geschützt gegen Formel-Injektion). Ein 24 Stunden gültiger Download-Link landet im [Posteingang](notifications.md), ist ausschließlich für die anfordernde Person zugänglich und liegt auf einem privaten Datenträger im [Dateispeicher](file-storage.md).

## Aufbewahrung, Berechtigungen und Cluster

- **Aufbewahrungsdauer**: Passen Sie die Datenbank-Aufbewahrung online unter **Settings** an (`7–3.650` Tage, Standard: `180`); ein integrierter [geplanter Job](schedules.md) bereinigt abgelaufene Einträge und Exporte täglich um `03:00 UTC`.
- **Funktionstrennung**: [Rollen und Berechtigungen](roles-and-permissions.md) trennt den Seitenzugriff von **View logs**, **Export logs** (sensibel) und **Configure audit logs** (kritisch, ausschließlich per menschlicher Browser-Sitzung).
- **Cluster-Deployments**: Nutzen Sie `driver: database` (oder externe Log-Shipper), einen gemeinsam genutzten privaten S3-/OSS-Bucket für Exporte sowie eine gemeinsame Redis-Job-Queue für Exporte und die tägliche Bereinigung.

## Benutzerdefinierte Geschäftsaktionen mit dem Coding-Agenten protokollieren

```prompt
Füge Audit-Protokollierung für Kunden und Aufträge hinzu: Protokolliere Kreditlimit-Änderungen, Auftragsstornierungen und Erstattungen mit Akteur, Datensatznummer und Ergebnis, sodass sie in den Audit-Protokollen filterbar sind. Überspringe reine Listenabfragen und schreibe niemals Telefonnummern, Ausweisnummern oder Zahlungsschlüssel von Kunden ins Protokoll.
```

## Weiterführende Dokumentation

- Lese-, Export- und Konfigurationsrechte vergeben: [Rollen und Berechtigungen](roles-and-permissions.md)
- Privater Datenträger für Audit-Exporte: [Dateispeicher](file-storage.md)
- Cluster- und Queue-Einrichtung: [Anwendungskonfiguration](../operations/configuration.md), [Überblick über Cluster-Deployments](../operations/cluster/overview.md)
- Entwicklerreferenz: [Entwickeln › Audit-Protokolle](../../develop/app/server/audit-logs.md)
