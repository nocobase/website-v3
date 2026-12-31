---
title: Knotentypen
description: "Knotentypen für NocoBase-3-Freigaben: Start, Freigabe, Bearbeitung, Verzweigung, Kopie und Unterablauf samt Bearbeiterregeln, Abstimmungen, Aktionen und Feldberechtigungen."
---

Ein Freigabeablauf besteht aus typisierten Knoten. Klicken Sie im Pro-Designer auf **+** zwischen Schritten oder lassen Sie einen lokalen bzw. Online-Agenten die Knoten in `flow.json` konfigurieren.

## Start

Der Startknoten steuert, wer Anträge einreichen darf und welche globalen Ablaufregeln gelten:

- **Antragsteller und Entwürfe**: Freigabe für alle oder ausgewählte Rollen/Personen sowie Entwurfsspeicherung.
- **Zurückziehen**: Legt fest, wann ein laufender Antrag zurückgezogen werden darf (standardmäßig nur vor der ersten Bearbeitung; Weiterleiten und Mitzeichner zählen als Bearbeitung).
- **Deduplizierung (Pro+)**: Führt wiederholte Freigaben derselben Person zusammen.
- **Unbesetzte Bearbeiter und Antragsteller als Bearbeiter**: Verhalten bei fehlendem Bearbeiter (Fehlschlag, Zuweisung an Administrator oder automatische Freigabe) sowie wenn der Bearbeiter selbst Antragsteller ist.

## Freigabe

### Bearbeiterregeln

Klicken Sie in einem Freigabe- oder Bearbeitungsknoten auf **Add people**. Mehrere Optionen lassen sich kombinieren.

| Gruppe | Option | Wer bearbeitet |
| --- | --- | --- |
| Bezug zum Antragsteller | Superiors | Direkte Führungskraft oder N Ebenen höher |
| Bezug zum Antragsteller | Department leaders | Eigene Abteilung oder N Ebenen höher |
| Bezug zum Antragsteller | Department members | Eigene Abteilung oder N Ebenen höher |
| Bestimmte Personen | Users with a role | Alle aktuellen Inhaber der jeweiligen Rolle |
| Bestimmte Personen | Specific users | Ausgewählte Personen, nur in dieser Umgebung |
| Bestimmte Personen | Leaders or members of specific departments | Personen in den ausgewählten Abteilungen |
| Aus dem Formular | User field | Die vom Antragsteller ausgewählte Person |

- Hat eine Abteilung keine Leitung, bestimmt **When nobody leads it**, ob weiter oben gesucht (**Look further up**) oder der Schritt als unbesetzt behandelt wird (**Treat as vacant**). Leitet der Antragsteller selbst die Abteilung, übernimmt die Leitung der übergeordneten Abteilung.
- Die Auswahl nach Abteilung oder Führungskraft setzt das Abteilungs-Plugin sowie eine Primärabteilung beim Antragsteller voraus. **Direct superiors first** benötigt zusätzlich die Funktion für direkte Führungskräfte der Enterprise-Edition.
- Klicken Sie auf **Preview users** und wählen Sie unter **Preview as if started by** eine Person aus, um zu prüfen, wer deren Antrag bearbeiten würde und wie diese Person ermittelt wurde.

![Einstellungen des Knotens Manager-Prüfung: das geöffnete Menü Add people mit seinen drei Optionsgruppen neben Preview users](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-assignee-20261225.webp)

> [!NOTE]
> Pflegen Sie Freigaben, die Bearbeiter nach Abteilung oder Führungskraft ermitteln, im Designer der Zielumgebung. Offline-Prüfungen und Repository-Builds laden das Abteilungs-Plugin nicht, und Abteilungs-IDs unterscheiden sich je Umgebung – diese Regeln lassen sich daher nicht über das Anwendungs-Repository bauen; siehe [Umgebungsisolation für Abläufe und Bearbeiter](../../../develop/app/approvals/definition.md#umgebungsisolation-für-abläufe-und-bearbeiter).

<span id="replace-a-person"></span>

### Freigabemethoden

Wenn mehrere Personen gemeinsam freigeben, legen Sie fest, wann ein Schritt als freigegeben gilt:

| Methode | Wann der Schritt als freigegeben gilt |
| --- | --- |
| Any one | Eine Person gibt frei |
| Everyone | Alle geben frei, optional in fester Reihenfolge |
| By ratio or by count | Die festgelegte Quote oder Mindestanzahl ist erreicht |

### Zulässige Aktionen und Personenkreis

Legen Sie einzeln fest, ob in diesem Schritt abgelehnt, zurückgewiesen, weitergeleitet, delegiert und ein Mitzeichner hinzugefügt werden darf und ob ein Kommentar verpflichtend ist. Verfügt die Anwendung über [benutzerdefinierte Freigabeaktionen](../../../develop/app/approvals/extensions.md#benutzerdefinierte-freigabeaktionen), aktivieren Sie diese ebenfalls hier.

Klicken Sie auf **Set people**, um einzugrenzen, wer Weiterleitungen empfangen, als Mitzeichner hinzugefügt werden oder Aufgaben über eine Administrator-Neuzuweisung bzw. Aufgabenübergabe übernehmen darf. Am Startknoten können Sie einen Standard-Personenkreis für die gesamte Freigabe festlegen (einschließlich **Exclude the applicant**) und diesen bei einzelnen Schritten überschreiben; „Specific users“ innerhalb eines Personenkreises werden je Umgebung separat gespeichert.

![Zulässige Aktionen im Knoten Finanzprüfung: Ablehnen, Zurückweisen, benutzerdefinierte Aktionen, Weiterleiten mit Personenkreis, Vertretung und Hinzufügen von Mitzeichnern](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-actions-20261225.webp)

### Feldberechtigungen

Stellen Sie im Tab **Fields** eines Knotens jedes Feld auf verborgen, schreibgeschützt, bearbeitbar oder verpflichtend.

- Das erstmalige Starten und das Überarbeiten nach einer Rückweisung werden getrennt konfiguriert.
- Neue Felder sind beim Starten und Überarbeiten bearbeitbar und in allen anderen Schritten schreibgeschützt. Verbergen Sie vertrauliche Felder in den Schritten, die sie nicht sehen sollen.
- Alle Personen desselben Schritts sehen exakt dieselben Felder. Teilen Sie einen Schritt in zwei auf, wenn unterschiedliche Sichten erforderlich sind.

![Der Tab Fields des Knotens Finanzprüfung, in dem jedes Feld als verborgen, schreibgeschützt, bearbeitbar oder Pflichtfeld eingestellt werden kann](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-permissions-20261225.webp)

## Bearbeitung

Ein Bearbeitungsknoten dient zum Ergänzen von Formularfeldern oder zum Erledigen konkreter Aufgaben statt einer Freigabe-Abstimmung.

- Nutzt dieselben Bearbeiterregeln und Feldberechtigungen wie Freigabeknoten.
- Bearbeiter füllen editierbare Felder aus und klicken auf **Abschließen** (Kommentar standardmäßig optional), um den Ablauf fortzusetzen; Rückweisen lässt sich optional aktivieren.

## Verzweigung

Ein Verzweigungsknoten prüft Bedingungen von links nach rechts und folgt dem ersten zutreffenden Zweig:

- Bedingungen können Formularfelder (`values.<Feld>`), Antragstellerattribute oder Ergebnisse vorheriger Schritte auswerten.
- Behalten Sie am Ende stets einen Standardzweig bei, damit jeder Antrag einen definierten Pfad hat.

## Kopie (CC)

Ein Kopie-Knoten (CC) informiert Beteiligte, ohne den Ablauf anzuhalten:

- Empfänger können Rollen, bestimmte Benutzer, der Antragsteller oder Abteilungsmitglieder/-leiter sein (Pro+ mit Abteilungs-Plugin).
- CC-Schritte unterstützen nur **versteckt** und **schreibgeschützt**; versteckte Felder erscheinen weder auf der Seite noch in Benachrichtigungen.
- Empfänger lesen Anträge unter **In Kopie** und klicken auf **Als gelesen markieren**.

## Unterablauf

<span class="edition-badge professional" title="Verfügbar in der Professional- und Enterprise-Edition">Professional+</span>

Wenn ein Schritt auf eine externe Compliance-Prüfung, einen parallelen Teilprozess oder einen verschachtelten Ablauf warten soll, können Plugins einen benutzerdefinierten Knotentyp an der Freigabe-Engine registrieren und den Schritt nach Abschluss fortsetzen. Siehe [Entwickeln › Erweiterungsentwicklung](../../../develop/app/approvals/extensions.md#benutzerdefinierte-ablaufknoten).
