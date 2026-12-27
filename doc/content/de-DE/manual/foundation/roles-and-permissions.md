---
title: Rollen und Berechtigungen
metaDescription: "Verstehen Sie das einheitliche Berechtigungsmodell von NocoBase – Seitenzugriff, Geschäftsoperationen, zeilenbasierte Datenbereiche, feldbasierte Lese-/Schreibrechte, Standard-, Freigabe- und Einschränkungsregeln, Diff-Prüfung vor dem Speichern sowie einheitliche Prüfungen für Personen, API-Schlüssel und Geschäfts-Agenten."
---

**Rollen und Berechtigungen (Roles and permissions)** bietet ein einheitliches Autorisierungsmodell für Menüs und Seiten, Geschäftsoperationen, **zeilenbasierte Datenbereiche**, **feldbasierte Lese- und Schreibrechte** sowie menschliche Bestätigung bei Hochrisiko-Aktionen. Anfragen aus dem Browser, von [Geschäfts-Agenten](business-agents.md), über die [App-CLI](cli-and-mcp.md) und per [API-Schlüssel](api-keys.md) durchlaufen dieselben serverseitigen Prüfungen – Zeilen- und Feldregeln werden unmittelbar auf Ebene der Datenbankabfrage durchgesetzt.

- **Administration**: **System settings › Roles & permissions** (`/main/settings/roles`)

## Einheitliches Berechtigungsmodell

| Akteur | Berechtigungsquelle | Seitenzugriff | Zeilenbasierter Datenbereich | `humanOnly`-Aktionen |
| --- | --- | --- | --- | --- |
| **Rolle (Person)** | Eine oder mehrere zugewiesene Rollen (**Vereinigung** über alle Rollen) | **Ja** | Rollenbereiche kombiniert mit Datenregeln | **Erlaubt** (Browser-Sitzung) |
| **API-Schlüssel** | Persönlicher Schlüssel = Benutzerrechte ∩ gewählte Scopes; Systemschlüssel = eigener Berechtigungssatz | Nein | Persönliche Schlüssel folgen dem Benutzer und lassen sich weiter einschränken; Systemschlüssel ignorieren „Meine“-Bereiche, respektieren aber Einschränkungsregeln | **Blockiert** |
| **Geschäfts-Agent** | Übernimmt standardmäßig die Geschäftsoperationen des aufrufenden Benutzers (ohne System settings), optional durch eine eigene Obergrenze begrenzt | Nein | Übernimmt stets das aufrufende Mitglied | **Blockiert** |

Hochrisiko-Operationen wie das Bearbeiten von Rollen, das Verwalten von API-Schlüsseln, das Löschen von Benutzern oder das Stornieren kritischer Aufträge sind als **`humanOnly`** markiert, sodass ausschließlich angemeldete Menschen im Browser sie ausführen dürfen – niemals API-Schlüssel oder Geschäfts-Agenten.

## Rollen und Berechtigungsdimensionen

![System settings › Roles & permissions: 1 Haupttabs, 2 Rollenliste, 3 vier Berechtigungsdimensionen, 4 Geschäftsoperationen und zeilenbasierte Datenbereiche](https://static-docs.nocobase.com/v3/manual/foundation/roles-editor-v2.webp)

Zuordnung der Bereiche im obigen Screenshot:

1. **Roles / Data rules / Permission check**: Grundlegende Rollenberechtigungen pflegen, teamübergreifende Freigaben oder Obergrenzen darüberlegen und effektive Rechte für jedes Mitglied oder jeden API-Schlüssel diagnostizieren.
2. **Rollenliste**: Der integrierte **System administrator (`root`)** verfügt über Vollzugriff (mindestens ein Mitglied muss zugewiesen bleiben) und **Member (`member`)** hält Basisrechte – sensible Geschäftsoperationen gehören in dedizierte Geschäftsrollen (z. B. Vertriebsmitarbeiter, Vertriebsleitung, Finanzen).
3. **Vier Dimensionen**:
   - **Page access**: Steuert Menü-Sichtbarkeit und direkten URL-Zugriff (nur für Rollen); blendet nicht angehakte Seiten aus und blockiert Direktaufrufe, ohne API-Daten abzusichern.
   - **Business operations**: Setzt serverseitige API- und Datenbankzugriffe durch.
   - **System settings**: Delegiert gezielt einzelne Admin-Module (z. B. ausschließlich Notifications und Schedules).
   - **Members**: Verwaltet Rollenmitgliedschaften (geteilt mit [Benutzer](users.md), sofort wirksam); Änderungen in den anderen drei Tabs öffnen zuerst **Review & save**, listen jede hinzugefügte, entfernte oder erweiterte Berechtigung auf und kennzeichnen Hochrisiko-Änderungen vor dem Inkrafttreten.
4. **Operationen, Zeilenbereiche und Feldberechtigungen**:
   - **Zeilenbasierte Datenbereiche**: Wählen Sie Datenbereiche direkt je Operation – ab Werk stehen **All records, Records I own, Records I created, My departments, My departments and subdepartments, Custom filter, Specific records** sowie die Kopplung an den Ansichts-Bereich (**Same as view**) zur Verfügung. Im Screenshot für `sales_rep` sind Orders und Customers auf **Records I own** begrenzt, Edit folgt **Same as view** und **Approve** ist als **Sensitive** markiert und abgewählt.
   - **Feldberechtigungen**: Steuern Sie **lesbare und schreibbare Felder unabhängig je Operation** (Ansehen, Erstellen, Bearbeiten, Exportieren) – etwa um `costPrice` und `margin` für Vertriebsmitarbeiter auszublenden oder nur das Bearbeiten von Notizen zu erlauben, während der Endpreis gesperrt bleibt. Feldregeln werden serverseitig gefiltert bzw. blockiert, sodass Oberfläche, API, Exporte und Agenten identisch reagieren.

## Datenregeln (Data rules)

Wenn Rollenbereiche allein nicht ausreichen – etwa für einen gemeinsamen Grundzugriff, bedingungs- oder datensatzbasierte teamübergreifende Freigaben oder harte Obergrenzen –, wechseln Sie zu **Data rules**:

> **Effektive Zeilen = (Standardzugriff + Rollenbereiche + Freigaberegeln) ∩ Einschränkungsregeln**

Voraussetzung: **Datenregeln gewähren niemals eine Aktion** – ein Benutzer muss die jeweilige Operation (z. B. `Orders › View`) bereits besitzen.

![System settings › Roles & permissions › Data rules mit Default access, Sharing rules und Restriction rules](https://static-docs.nocobase.com/v3/manual/foundation/roles-data-rules-v2.webp)

- **Standardzugriff (Default access)**: Legt Basiszeilen fest – etwa dass jeder mit `Orders › View` eigene Aufträge sieht oder alle veröffentlichte Ankündigungen lesen können – einmalig statt pro Rolle konfiguriert. Da der Standardzugriff mit Rollenbereichen vereinigt wird, lässt sich ein dort gesetztes „All records“ durch eine Rolle allein nicht wieder einschränken.
- **Freigaberegeln (Sharing rules)**: Geben Datensätze anhand einer **Filterbedingung** (z. B. alle Aufträge der Region Ost über `500.000 $` fortlaufend für die Enterprise-Leitung) oder **konkrete Datensätze** (z. B. drei Schlüsselaufträge zum Monatsabschluss für die After-Sales-Leitung) für ausgewählte Benutzer oder Rollen frei, ohne die gesamte Tabelle zu öffnen („All records“ kann nicht freigegeben werden).
- **Einschränkungsregeln (Restriction rules, harte Obergrenze, höchste Priorität)**: Sollen etwa Praktikanten in einer Vertriebsrolle niemals archivierte oder vertrauliche Verträge sehen, fügen Sie eine Einschränkungsregel hinzu, die **festlegt, was weiterhin zulässig ist** (z. B. `status ≠ archived`); alles darüber Hinausgehende lehnt der Server ab – vorrangig gegenüber allen Rollen- und Freigaberegeln.

## Berechtigungsprüfung (Permission check)

Wenn jemand fehlende Datensätze meldet – oder beim Audit eines API-Schlüssels bzw. eines neuen Moduls –, öffnen Sie **Permission check** (nur für Systemadministratoren):

![System settings › Roles & permissions › Permission check zur Prüfung effektiver Zugriffe und der Konsistenz zwischen Seiten und Operationen](https://static-docs.nocobase.com/v3/manual/foundation/roles-permission-check-v2.webp)

- **Zugriff prüfen (Check access)**: Wählen Sie ein beliebiges Mitglied, einen Systemschlüssel oder einen persönlichen Schlüssel, um effektive Berechtigungen und die Konsistenz von Seiten und Operationen zu prüfen (z. B. eine freigegebene Seite ohne zugehörige Leseoperation). Klicken Sie bei jedem Eintrag auf **Why?**, um genau die zugrunde liegenden Rollen, Datenregeln oder `humanOnly`-Sperren nachzuvollziehen.
- **Konfigurationsstatus (Configuration health)**: Sucht nach verwaisten Berechtigungen, nicht eingebundenen Ressourcen oder unbenannten Routen.

## Geschäftsberechtigungen per Coding-Agent deklarieren

Seiten ohne deklarierte Berechtigungen sind standardmäßig nur für Systemadministratoren zugänglich, Zeilenbereiche werden direkt in Datenbankabfragen kompiliert und `pnpm nocobase authorization check` erkennt fehlende Schutzprüfungen statisch:

```prompt
Erstelle ein Modul „Verträge“:
Rechtsreferenten dürfen ausschließlich ihre eigenen Verträge einsehen und bearbeiten; die Rechtsabteilungsleitung darf alle Verträge ihrer Abteilung und Unterabteilungen einsehen.
Markiere „Vertrag stornieren“ als Hochrisiko- und humanOnly-Aktion für die Rechtsabteilungsleitung (für API-Schlüssel und Geschäfts-Agenten gesperrt) und füge der integrierten Rolle „Member“ keine Vertragsberechtigungen hinzu.
```

## Weiterführende Dokumentation

- Konten und Rollenzuweisungen verwalten: [Benutzer](users.md)
- Abteilungsbasierte Zeilenbereiche einrichten: [Organisation](organization.md)
- Persönliche und System-Zugangsdaten: [API-Schlüssel](api-keys.md)
- Menüs ausblenden vs. Zugriff entziehen: [Seiten und Menüs](pages-and-menus.md)
- Entwicklerreferenz: [Entwickeln › Berechtigungen](../../core/using-plugins/authorization/permissions.md)
