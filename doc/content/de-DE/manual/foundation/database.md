---
title: Datenbank
metaDescription: Erfahren Sie, welche 8 Datenbanken NocoBase unterstützt, wie Multi-Datenbank- und bestehende externe Datenbankverbindungen funktionieren, wie versionierte Migrationen Schemas weiterentwickeln und wie Sie Tabellen schreibgeschützt in den Systemeinstellungen prüfen.
---

NocoBase bewahrt Ihre Anwendung vor Datenbank-Lock-in: Es unterstützt offiziell 8 Open-Source- und kommerzielle Datenbank-Engines, verbindet eine Anwendung bei Bedarf gleichzeitig mit mehreren Datenbanken oder bestehenden ERP-/CRM-Datenbanken ohne Eingriff in deren Schema, steuert Schemaänderungen über versionierte Migrationen im Code und bringt einen schreibgeschützten Schema-Explorer zur Prüfung und Fehleranalyse mit.

## Unterstützte Datenbanken und Verbindungsmodi

Die lokale Entwicklung startet sofort mit SQLite; für den Wechsel auf eine andere Datenbank genügt ein Hinweis an Ihren Coding-Agenten:

- **Open Source (5)**: SQLite, PostgreSQL, MySQL / MariaDB, SQL Server und Oracle.
- **Kommerziell (3, Pro+)**: Dameng, KingbaseES und OceanBase.

Eine Anwendung kann gleichzeitig mehrere Datenbanken anbinden – jeweils in einem von zwei Schema-Eigentumsmodi:

| Modus | Schema verwaltet durch | Typischer Einsatz |
| --- | --- | --- |
| **Managed** (`managed`) | Diese Anwendung über versionierte Migrationen und Seeds | Primäre Anwendungsdatenbank oder dedizierte Analysedatenbank |
| **External** (`external`) | Bestehendes ERP, CRM oder vorgelagertes System | Anbindung einer bestehenden Datenbank ohne Migrationen und DDL |

**External** beschreibt die Zuständigkeit für das Schema, nicht einen reinen Lesezugriff auf Daten; ob der Geschäftscode Zeilen lesen oder schreiben darf, richtet sich weiterhin nach den Rechten des Datenbankbenutzers und den Anwendungsberechtigungen.

## Datenbanken mit dem Coding-Agenten verwalten

Tabellenanlagen, Spaltenänderungen und Indizes liegen als versionierte Migrationen in Ihrem Repository – in Git geprüft, getestet und sauber ausgerollt statt direkt im Browser geändert. Migrationen laufen mit einer **Migrationssperre** (es wird stets nur eine gleichzeitig ausgeführt) und einer **Prüfsummenkontrolle** (manipulierte Verläufe werden automatisch abgewiesen). Zudem lassen sich verwaltete Datenbanken und Dateien in einem einzigen **SHA-256-geprüften Backup-Archiv** bündeln – bei einer Wiederherstellung wird vorab ein Snapshot des aktuellen Zustands erstellt, inkompatible Archive werden abgewiesen und Fehler automatisch zurückgerollt:

```prompt
Entwirf zwei Tabellen, Contracts und Payments: Contracts hat eine eindeutige Vertragsnummer, Kunde, Gesamtbetrag, Unterschriftsdatum und Status. Payments verweist auf Contracts, das Löschen eines Vertrags mit vorhandenen Zahlungen muss blockiert werden, und lege einen Index auf Vertrag + Zahlungsdatum an. Schreibe und führe die Migration aus.
```

```prompt
Binde eine externe, schreibgeschützte PostgreSQL-Kundendatenbank namens externalCrm an. Führe darauf keinerlei Migrationen oder DDL aus und verdrahte die Verbindungsparameter über ein eigenes Umgebungsvariablen-Präfix.
```

## Schemas schreibgeschützt in den Systemeinstellungen prüfen

Öffnen Sie **System settings › Database** (`/main/settings/database-explorer`), wählen Sie eine Verbindung und Tabelle aus und wechseln Sie zwischen **Logical definition** und **Physical structure**, um Modelle zu prüfen oder Produktivschemas zu inspizieren (klicken Sie nach Migrationen oder vorgelagerten Änderungen auf **Refresh**, um Metadaten ohne Neustart neu zu laden):

- **Logical definition (Standard)**: Zeigt das von NocoBase geparste Modell – logische und physische Tabellennamen, Feldtypen und Attribute (Primärschlüssel, Länge, Genauigkeit, Standardwerte, Eindeutigkeit, Enums), Relationen, logische Indizes und View-SQL.

![Ansicht Logical definition für die Tabelle orders mit Primärschlüssel, Unique-Constraint, Standardwerten und Feldtypen](https://static-docs.nocobase.com/v3/manual/start/first-feature-db-v2.webp)

- **Physical structure (bei Bedarf)**: Fragt beim Umschalten direkt die zugrunde liegende Datenbank ab und zeigt die realen **physischen Spalten**, **Fremdschlüssel** (samt `ON DELETE`-/`ON UPDATE`-Regeln), **physischen Indizes** und Constraints.

![Ansicht Physical structure für die Tabelle orders mit nativen Spalten, Indizes und Constraints](https://static-docs.nocobase.com/v3/manual/foundation/database-physical-v2.webp)

## Sicherheits- und Berechtigungsgrenzen

- **Ausschließlich bereinigte Metadaten**: Endpunkte liefern nur Verbindungsnamen, Dialekte, Eigentumsmodi und Schemas – niemals Hosts, Ports, Zugangsdaten, SQLite-Pfade, TLS-Zertifikate oder Pool-Einstellungen. Beim Auflisten der Verbindungen wird keine Datenbank angewählt, sodass eine nicht erreichbare externe Datenbank niemals die Prüfung der übrigen blockiert.
- **Strikt schreibgeschützt**: Es existieren weder Schreib-, Migrations- noch Zeilenabfrage-Endpunkte. Externe Verbindungen lesen ausschließlich Katalog-Metadaten und legen niemals Tabellen in externen Datenbanken an.
- **Getrennte Berechtigungen**: [Rollen und Berechtigungen](roles-and-permissions.md) trennt **Database** (Seitenzugriff) und **Database explorer › View** (`databaseExplorer`); im Browser sind beide nötig, während Scoped-[API-Schlüssel](api-keys.md) lediglich **View** benötigen.

## Weiterführende Dokumentation

- Seiten- und Leserechte für den Datenbank-Explorer vergeben: [Rollen und Berechtigungen](roles-and-permissions.md)
- Verbindungsebenen in `config.yml` und Datenbank-Umgebungsvariablen verwalten: [Anwendungskonfiguration](../operations/configuration.md)
- Multi-Datenbank-Konfiguration: [Entwickeln › Datenbankverbindungen und Dialekte](../../develop/app/database/connections-and-dialects.md), [Externe Datenbanken anbinden](../../develop/app/database/external-databases.md)
- Versionierte Migrationen und Seeds: [Entwickeln › Datenbankmigrationen](../../develop/app/database/migrations.md)
