---
title: Organisation
metaDescription: "Pflegen Sie Ihren Abteilungsbaum, Haupt- und Mehrfachzuordnungen, Abteilungsleitungen und Positionen unter System settings › Departments – plus Enterprise-Organigramme, Berichtslinien, Excel-Import, Änderungsprotokolle und natürlichsprachigen Import per Coding-Agent."
---

**Organisation (Organization)** pflegt ein gemeinsames Verzeichnis für Abteilungen, Mitgliedschaften, Positionen und Berichtslinien. Einmal hier gepflegt, bleiben Formularfelder für die zuständige Abteilung, die Datenbereiche „My departments / My departments and subdepartments“ in [Rollen und Berechtigungen](roles-and-permissions.md) sowie das Routing „Department head / Superior“ in Freigaben automatisch synchron.

- **Administration**: **System settings › Departments** (`/main/settings/department/members`)
- **Editionen**: Abteilungsbaum, Mitgliedschaften, Abteilungsleitungen und Positionen sind ab Community enthalten; **Organigramm, direkte Vorgesetzten-Berichtslinien, Excel-Massenimport und Änderungsprotokolle** erfordern die Enterprise-Edition.

## Abteilungen, Mitgliedschaften und Positionen

Mitglieder stammen aus [Benutzer](users.md) (Dienstkonten und System-API-Schlüssel können keiner Abteilung angehören):

![System settings › Departments: 1 Tabs inklusive Enterprise-Ansichten, 2 mehrstufiger Abteilungsbaum, 3 Mitglieder und Positionen, 4 Excel-Import und Mitglieder hinzufügen](https://static-docs.nocobase.com/v3/manual/foundation/departments-members-v2.webp)

1. **Tabs**: Community umfasst **Departments & members** und **Job titles**; Enterprise ergänzt **Org chart**, **Reporting** und **Change log**.
2. **Abteilungsbaum**: Beliebig tiefe Verschachtelung und mehrere oberste Abteilungen (Namen dürfen kein `/` enthalten). Jeder Knoten zeigt die deduplizierte Mitarbeiterzahl inklusive Unterabteilungen sowie einen Schnellfilter für nicht zugeordnete Benutzer. Beim Löschen einer Abteilung führt ein Dialog durch die Neuzuordnung von Mitgliedern und historischen Datensätzen.
3. **Mitglieder & Positionen**:
   - **Haupt- und Mehrfachzuordnungen**: Ein Mitglied kann mehreren Abteilungen angehören, hat aber genau eine **Hauptabteilung** (Ausgangspunkt für die Ermittlung von Vorgesetzten).
   - **Abteilungsleitungen**: Null oder mehr Leitungen pro Abteilung für das Freigabe-Routing – die Markierung als Abteilungsleitung **gewährt keine zusätzlichen Datenberechtigungen**.
   - **Positionen (Job titles)**: Gemeinsamer Positionskatalog; Mitglieder können je Abteilung unterschiedliche Positionen innehaben, und bereits verwendete Positionen werden deaktiviert statt gelöscht.
4. **Hinzufügen & Massenimport**: Fügen Sie Mitglieder über die Oberfläche hinzu, importieren Sie in Enterprise eine Excel-Arbeitsmappe oder weisen Sie Ihren Coding-Agenten in natürlicher Sprache an, eine bestehende Mitarbeiterliste zu importieren oder aus HR / Feishu / DingTalk zu synchronisieren.

### Abteilungs-Datenbereiche und Freigabe-Routing

- **Datenbereiche**: Jede Geschäftstabelle mit einer Spalte für die zuständige Abteilung (`departmentId`) schaltet in [Rollen und Berechtigungen](roles-and-permissions.md) automatisch **My departments** und **My departments and subdepartments** frei.
- **Leitungen & Vorgesetzte ermitteln**: Freigaben und Workflows lösen die Leitung der Hauptabteilung des Antragstellers auf und wandern im Baum zur nächsthöheren Ebene mit Leitung weiter, falls direkt keine hinterlegt ist.

## Enterprise-Funktionen

Durch das Aktivieren des Enterprise-Organisations-Plugins bleiben bestehende Abteilungen und Berechtigungen erhalten und werden um vier Funktionen erweitert:

- **Organigramm (Org chart)**: Interaktive Top-down-Ansicht, die Abteilungen mit **No head** hervorhebt, Zweige fokussiert und saubere PNG-/SVG-Exporte mit hellem Hintergrund erstellt.

![Enterprise-Organigramm mit Abteilungen, Leitungen und aktiver Mitarbeiterzahl sowie Zweigfokus und PNG-/SVG-Export](https://static-docs.nocobase.com/v3/manual/foundation/departments-org-chart-v2.webp)

- **Berichtslinien & direkte Vorgesetzte**: Zusätzlich zu automatisch abgeleiteten **Abteilungsvorgesetzten (durchgezogene Linien)** können Sie bis zu 10 **direkte Vorgesetzte (gestrichelte Linien)** für Matrix- oder abteilungsübergreifende Berichtswege zuweisen. Jede Bearbeitung **blockiert zirkuläre Berichtsketten** unter Anzeige der vollständigen Kette; unter **Reporting** prüfen Sie die gesamte Aufwärtskette jeder Person.

![Berichtsdiagramm mit durchgezogenen Linien für Abteilungsvorgesetzte und gestrichelten Linien für abteilungsübergreifende direkte Vorgesetzte](https://static-docs.nocobase.com/v3/manual/foundation/departments-reporting-v2.webp)

- **Excel-Massenimport**: Validiert die gesamte Arbeitsmappe vorab und wendet Änderungen atomar an – Fehler verhindern Teilimporte und erzeugen eine kommentierte Fehlerdatei.
- **Änderungsprotokoll & Export**: Protokolliert automatisch jede Änderung an Abteilungen, Mitgliedern, Leitungen, Positionen, Berichtslinien und Importen, durchsuchbar nach Bearbeiter, Datum und Typ inklusive Export.

## Administrationsberechtigungen

Unter [Rollen und Berechtigungen](roles-and-permissions.md) gewährt `department.read` schreibgeschützten Einblick in Abteilungen, Positionen und Berichtsketten; `department.manage` erlaubt Strukturänderungen, direkte Vorgesetzte, Massenimport sowie Ansicht und Export des Änderungsprotokolls.

## Abteilungen per Coding-Agent importieren oder einbinden

Über die Oberfläche und den Excel-Upload hinaus können Sie Ihrem Coding-Agenten direkt Ihr Organigramm, eine CSV-/Excel-Liste oder ein HR-Verzeichnis übergeben, um die Struktur zu importieren oder mit Freigaben und Berechtigungen zu verknüpfen:

```prompt
Importiere org-roster.csv aus dem Projektverzeichnis in die Abteilungen und Benutzer dieser App:
Lege den mehrstufigen Abteilungsbaum an, erstelle die Mitgliederkonten und weise Haupt- und Zweitabteilungen, Positionen sowie Abteilungsleitungen zu. Zeige mir vor dem Ausführen eine kompakte Vorschau.
```

```prompt
Füge Kundenaufträgen ein Feld für die zuständige Abteilung hinzu, das standardmäßig auf die Hauptabteilung des Erstellers gesetzt wird.
Vertriebsleiter sollen Aufträge ihrer Abteilung und Unterabteilungen sehen können; Aufträge über 500.000 € gehen zuerst an die Abteilungsleitung und anschließend an den direkten Vorgesetzten.
```

## Weiterführende Dokumentation

- Mitgliederkonten und Rollen verwalten: [Benutzer](users.md)
- Abteilungen und Hauptabteilungen aus LDAP / Active Directory synchronisieren: [Benutzersynchronisierung](user-sync.md)
- Abteilungsbasierte Zeilenberechtigungen einrichten: [Rollen und Berechtigungen](roles-and-permissions.md)
- Entwicklerreferenz: [Entwickeln › Service-Tokens](../../develop/reference/service-tokens.md)
