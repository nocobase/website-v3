---
title: "Benutzerdefinierte Felder"
description: "Fügen Sie Firmen und Kontakten in NocoCRM eigene Felder ohne Code hinzu und nutzen Sie diese in Formularen, Filtern, beim Import und Export sowie mit der KI."
---

Wenn die integrierten Felder von Firmen und Kontakten nicht ausreichen, können Administratoren ohne eine einzige Zeile Code weitere Felder hinzufügen – etwa eine Kundenstufe, einen Link zu einer Ausschreibung oder das Datum des Erstkontakts.

![Die Seite Custom fields mit der Liste der benutzerdefinierten Felder für Firmen](https://static-docs.nocobase.com/v3/apps/crm/custom-fields.webp)

## Feld hinzufügen

1. Öffnen Sie **System settings › Custom fields** und wählen Sie **Companies** oder **Contacts**.
2. Klicken Sie auf **Add field**, geben Sie den **Field name** ein und wählen Sie den **Field type**. Bei Einzel- oder Mehrfachauswahl geben Sie zusätzlich die **Choices** an – eine Option pro Zeile, maximal 100 Optionen.
3. Aktivieren Sie **Required**, wenn das Feld in Formularen verpflichtend ausgefüllt werden soll.

Verfügbare Feldtypen sind **Text**, **Long text**, **Number**, **Date**, **Single choice**, **Multiple choice** und **Link**. Der Typ eines Feldes lässt sich nach dem Anlegen nicht mehr ändern. Für Firmen und Kontakte können jeweils bis zu 30 benutzerdefinierte Felder angelegt werden.

Sie können Felder per Drag-and-drop neu anordnen oder **Move up** und **Move down** im Aktionsmenü des Feldes verwenden. Felder vom Typ **Long text** stehen immer am Ende.

**Required** greift nur in Formularen und bei manuellen Bearbeitungen: Beim Umwandeln eines Leads, bei der KI-Erfassung und beim Import darf das Feld leer bleiben.

## Wo die Felder erscheinen

| Bereich | Möglichkeiten |
| --- | --- |
| Firmen und Kontakte | In Formularen und auf der Datensatzseite ausfüllbar; Änderungen werden in der Zeitleiste protokolliert |
| Leads | Ein Lead enthält die benutzerdefinierten Felder sowohl von Firmen als auch von Kontakten und überträgt sie beim Umwandeln jeweils an den neuen Datensatz |
| Listen | Filterbar nach Feldern mit Einzelauswahl; benutzerdefinierte Felder werden nicht als eigene Spalten angezeigt |
| Suche | Datensätze lassen sich anhand der Feldwerte finden |
| [Import und Export](import-and-export.md) | Eine Spalte pro Feld; mehrere Auswahlwerte werden durch Kommas oder Semikolons getrennt |
| KI | **Lead follow-up**, **Opportunity follow-up**, **Approval review** und **Task preparation** lesen diese Felder, und der [Sales Expert](assistant.md) kann anhand Ihrer Angaben vorschlagen, sie auszufüllen |

Wer benutzerdefinierte Felder sehen und bearbeiten darf, richtet sich nach dem jeweiligen Datensatz; sie besitzen keine eigenen Berechtigungen.

## Feld deaktivieren oder löschen

- **Deaktivieren**: Das Feld wird überall ausgeblendet. Alle gespeicherten Werte bleiben erhalten und erscheinen wieder, sobald Sie das Feld erneut aktivieren.
- **Löschen**: Das Feld und alle zugehörigen Werte in sämtlichen Datensätzen werden unwiderruflich entfernt. Der Bestätigungsdialog zeigt an, wie viele Datensätze einen Wert enthalten.

Benutzerdefinierte Felder lassen sich nur für Firmen und Kontakte anlegen; Leads übernehmen sie automatisch. Um Deals, Aufgaben oder andere Datensätze um Felder zu erweitern – oder um Feldtypen wie Formeln und Relationen zu nutzen –, passen Sie den Code an; siehe [Datenmodell](data-model.md#changing-the-data-model).
