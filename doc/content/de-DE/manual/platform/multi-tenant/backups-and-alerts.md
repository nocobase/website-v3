---
title: "Backups & Alarme"
metaDescription: "Datensicherheit und Betriebsstabilität in der NocoBase Multi-Tenant-Plattform gewährleisten: Plattform-Backups und Offline-Wiederherstellung, automatische Mandanten-Backups mit Rücksynchronisation, Datenbank-Backup-Tools, Erfassung externer Backups sowie ursachengruppierte Alarme und Stummschaltungen."
minimumEdition: enterprise
---

Betriebsteams sichern Datenbestand und Dienstverfügbarkeit durch **zweistufige Backups** und **ursachengruppierte Alarme**. Alle geplanten Backups richten sich nach der **Plattform-Zeitzone** unter **System settings › Basic info**.

## Zweistufige Backups und Wiederherstellung

Backups sind in zwei sauber getrennte Ebenen gegliedert: **Plattform-Backups** sichern Mandantenbestand, Lizenzen, Konten und Einstellungen der Steuerungsebene (ohne Versionspakete und Kundengeschäftsdaten); **Mandanten-Backups** sichern Datenbank und hochgeladene Dateien jedes gehosteten Mandanten.

### Plattform-Backups

- Listen Sie zulässige private Backup-Datenträger unter `platformBackup.disks` in `config.yml` (mit Verweis auf `drive.disks`) und aktivieren Sie dann **Daily automatic platform backup** unter **System settings › Backup** mit einem Zeitpunkt außerhalb der Spitzenlast, Aufbewahrungsdauer (`1–365` Tage) und Zielspeicher; Sie können jederzeit **Back up now** auslösen oder Archive herunterladen.
- **Erkennung unterbrochener Backups**: Laufende Backups senden jede Minute einen Heartbeat. Unterbricht ein Absturz einen Lauf für mehr als 30 Minuten, markiert die Plattform ihn als unterbrochen, gibt die Sperre frei und löst einen Alarm aus, sodass Sie sofort neu starten können.
- **Offline-Wiederherstellung**: Stoppen Sie zum Wiederherstellen der Plattform sämtliche Plattformprozesse und folgen Sie den **Offline CLI restore**-Anweisungen auf der Seite, um das Backup vor dem Neustart zu prüfen und einzuspielen.

### Mandanten-Backups und Backup-Tools

| Mandantentyp | Backup-Verhalten | Betriebshinweise |
| --- | --- | --- |
| **Plattformgestützte gehostete Mandanten** (SQLite, PostgreSQL, KingbaseES oder MySQL auf lokalen oder Remote-Knoten) | Automatisches tägliches Backup um `03:00` (30 Tage Aufbewahrung), automatische Backups vor Upgrades und Wiederherstellungen sowie automatische Wiederherstellung bei fehlgeschlagenen Upgrades | Erfordert passende Datenbank-CLI-Tools auf dem Knoten (siehe unten); Backups von Remote-Knoten werden standardmäßig zurück in den Plattformspeicher synchronisiert (für Download oder Offline-Wiederherstellung); Zeitplan, Aufbewahrung (`1–365` Tage), **Back up now** oder **Restore** (erstellt vorab ein Sicherheits-Backup) unter **Backup & restore** anpassbar |
| **Gehostete Mandanten mit anderen externen Datenbanken** (SQL Server, Oracle, Dameng, OceanBase usw.) | Keine automatischen Plattform-Backups und keine automatische Wiederherstellung bei fehlgeschlagenen Upgrades | Backups extern auf Datenbankseite pflegen und vor Upgrades **externe Backups erfassen** |
| **Private-Deployment-Mandanten** | Verwaltung durch den Kunden auf eigenen Servern | Werden nicht auf der Plattform gespeichert |

Wenn ein Deployment-Knoten (lokal oder remote) PostgreSQL-, KingbaseES- oder MySQL-Mandanten betreibt, installieren Sie die passenden CLI-Tools auf dem Knoten (fehlende Tools werden in der Tabelle **Deployment nodes** markiert):
- **PostgreSQL / KingbaseES**: `pg_dump`, `pg_restore`, `psql`
- **MySQL**: `mysqldump`, `mysql`

<span id="record-external-backups"></span>
### Externe Backups erfassen

Bei gehosteten Mandanten mit anderen externen Datenbanken (wie SQL Server, Oracle, Dameng oder OceanBase) öffnen Sie nach einem erfolgreich abgeschlossenen externen Backup den Tab **Backup & restore** und klicken auf **Record external backup**, um Zeitstempel und Notizen festzuhalten (wird im Activity log protokolliert). Fehlen Einträge seit dem letzten Upgrade, warnt die Plattform sowohl auf der Seite als auch in den Vorab-Prüfungen vor Upgrades.

## Ursachengruppierte Alarme und Stummschaltungen

Die Plattform prüft jede Minute Knoten, Instanzen, Ressourcen, Lizenzsynchronisation und Backups und meldet Auffälligkeiten unter **Operations monitor › Alerts**. Zusammenhängende Symptome werden automatisch nach ihrer **Ursache (Root Cause)** gebündelt – ein einzelner ausgefallener Knoten erzeugt genau einen gruppierten Vorfall statt Dutzender doppelter Mandantenalarme:

![Operations monitor › Alerts mit ursachengruppierten Zusammenfassungen und detaillierter Alarmliste links sowie Empfängern, Eskalation, Standard-Schwellenwerten und aktiven Stummschaltungen rechts](https://static-docs.nocobase.com/v3/manual/platform/multi-tenant-alerts.webp)

### Zentrale Alarmregeln und Standard-Schwellenwerte

| Kategorie | Alarmpunkte | Standard-Auslöser |
| --- | --- | --- |
| **Mandanten & Instanzen** | Instanz offline / Upgrade fehlgeschlagen / Lizenz nicht synchronisiert | Offline > 5 Min. / Sofort / Nicht synchronisiert > 7 Tage |
| **Deployment-Knoten** | Steuerung getrennt / Knoten nicht verfügbar / Ressourcenlimits | CPU > 85 % (kritisch 95 %), Arbeitsspeicher > 90 % (kritisch 95 %) über 5 Min.; Festplatte > 85 % oder voraussichtlich voll innerhalb von 14 Tagen (kritisch 95 %) |
| **Speicher & Backups** | Mandanten-DB zu groß / Plattform-Speicher knapp / Plattform-Backup-Problem | Einzelne Mandanten-DB > 20 GB; freier Plattformspeicher < 15 % (kritisch 5 %); Backup > 30 Min. unterbrochen oder > 2 Tage ohne erfolgreiches Backup |

- **Empfänger, Eskalation und Stummschaltungen**: Klicken Sie rechts auf **Edit**, um Benachrichtigungsempfänger (In-App + E-Mail) festzulegen, Schwellenwerte anzupassen und **Eskalation** zu aktivieren (benachrichtigt eine Eskalationsperson erneut, wenn ein kritischer Alarm länger als 30 Minuten unbearbeitet bleibt). Neben automatischen Wartungs-Stummschaltungen lassen sich manuelle Stummschaltungen für `1 / 4 / 24` Stunden auf Ebene der Plattform, eines Knotens oder eines einzelnen Mandanten anlegen. Alarmtexte passen Sie unter **System settings › Notifications** an.
- **Wenn die Alarmprüfung ausfällt**: Bleibt die Alarmprüfung länger als 5 Minuten stehen, erscheint für Administratoren auf **Overview** und **Operations monitor** ein rotes Warnbanner; prüfen Sie die Plattform-Logs und kombinieren Sie die Überwachung mit einem externen Check auf `/main/api/platformHealth` (siehe [Deployment & Ersteinrichtung](deploy.md#two-health-endpoints-do-not-mix-them)).

## Weiterführende Dokumentation

- SRE- und Betriebsrollen für Backups, Wiederherstellungen und Alarme vergeben: [Sicherheit & Berechtigungen](security-and-permissions.md)
- Externe Probes (`/main/api/platformHealth`) und Plattform-Upgrades konfigurieren: [Deployment & Ersteinrichtung](deploy.md)
- Wartungsmodus für Knoten nutzen, um Alarme bei Host-Updates stummzuschalten: [Deployment-Knoten](nodes.md)
