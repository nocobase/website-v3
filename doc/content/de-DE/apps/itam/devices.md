---
title: "Geräte"
description: "Verwalten Sie Computer, Monitore, Smartphones und andere Geräte einzeln in NocoITAM: Legen Sie Datensätze an, steuern Sie den Status über Vorgänge wie Zuweisen, Ausleihen, Zurücknehmen und Übertragen und fassen Sie bei überfälligen Ausleihen nach."
---

Geräte sind Assets, die einzeln mit jeweils einem eigenen Datensatz geführt werden – etwa Laptops, Monitore, Smartphones und Server. Zubehör, Verbrauchsmaterial und Komponenten werden hingegen nach Stückzahl verwaltet; siehe [Zubehör, Verbrauchsmaterial und Komponenten](stock.md).

## Gerätedatensätze

Ein Gerätedatensatz zeigt, um welches Gerät es sich handelt, wer es nutzt und welchen Wert es hat:

| Gruppe | Inhalt |
| --- | --- |
| **Basic information** | Status und aktuelle Zuweisung, Verantwortlicher (**Owner**), Nummer, Name, Seriennummer und Modell; Kategorie und Hersteller werden vom Modell übernommen |
| **Ownership & location** | Eigentumsverhältnis (Eigentum, geleast, geliehen oder Mitarbeitereigentum), zuständige Abteilung, Standort und Zuweisungsdatum |
| **Purchase & finance** | Bestellung, Lieferant, Kaufdatum und Kaufpreis, Garantieende, geplantes Austauschdatum, Abschreibungsmethode, Buchwert und bereits abgeschriebener Betrag |
| **Extended fields** | Zusätzliche Felder der jeweiligen Kategorie, z. B. Arbeitsspeicher und Festplattengröße |

Bei geleasten oder geliehenen Geräten müssen zusätzlich der Verleiher bzw. Leasinggeber und das Rückgabedatum erfasst werden.

Der **Owner** ist die für das Gerät zuständige Person aus der IT – nicht der Mitarbeitende, der das Gerät nutzt: Ist eine Ausleihe überfällig, wird der **Owner** benachrichtigt; meldet das MDM einen anderen Benutzer als im Inventar hinterlegt, geht der Maßnahmenplan ebenfalls an den **Owner**.

Seriennummern müssen eindeutig sein; beim Vergleich werden Groß- und Kleinschreibung sowie führende und nachgestellte Leerzeichen ignoriert. Beim Anlegen eines Geräts werden die am Modell gepflegten erweiterten Felder als Standardwerte übernommen und lassen sich danach auf beiden Seiten unabhängig ändern. Das geplante Austauschdatum ergibt sich aus dem Kaufdatum plus dem Austauschzyklus der Kategorie, und der Buchwert wird am 1. jedes Monats automatisch nach der Abschreibungsmethode der Kategorie abgeschrieben. Zu den Kategorieeinstellungen siehe [Stammdaten](master-data.md).

Geräte aus einer Bestellung werden beim [Wareneingang](purchases.md#receiving) automatisch angelegt und mit der Bestellung verknüpft. Weitere Geräte erfassen Sie in der Liste **Devices** über **New device**; dabei können Sie das Gerät direkt auf „Auf Lager“, „Im Einsatz“ oder „Ausgeliehen“ setzen. Das Löschen eines Geräts befindet sich auf der Geräteseite unter **More** und ist ausschließlich Systemadministratoren vorbehalten.

Eine Geräteseite umfasst folgende Reiter:

- **History**: jeder Vorgang am Gerät und jede Feldänderung. Hier können Sie auch kommentieren und Kolleginnen oder Kollegen mit @ erwähnen.
- **Related assets**: weitere Geräte, die diesem Gerät zugewiesen sind, darin verbaute Komponenten sowie zugewiesene Lizenzplätze.
- **Attachments**: Rechnungen, Fotos und sonstige Dateien.
- **Related work**: zugehörige Bestellungen, Reparaturen und Aussonderungen.

Wenn Intune oder Jamf angebunden ist, zeigt die Geräteseite zusätzlich die von der Plattform gemeldeten Daten an; siehe [Intune und Jamf anbinden](device-sync.md).

## Die Geräteliste

![Die Geräteliste](https://static-docs.nocobase.com/v3/apps/itam/devices.webp)

In der Symbolleiste der Liste wechseln Sie zwischen Board- und Tabellenansicht, nutzen **Filters** und starten den Import oder Export; siehe [Import und Export](import-and-export.md). Mit einem Klick auf eine Spaltenüberschrift sortieren Sie die Tabelle.

<span id="table-settings"></span>
### Tabelleneinstellungen

Klicken Sie auf **Table settings**, um die Tabelle nach Ihren Wünschen anzupassen. Änderungen wirken sofort, werden automatisch gespeichert und gelten ausschließlich für Sie:

| Reiter | Was Sie anpassen können |
| --- | --- |
| **Columns** | Welche Spalten angezeigt werden, deren Reihenfolge und Anzeigenamen sowie wie viele vordere Spalten fixiert bleiben. Ziehen Sie die Spaltengrenze in der Kopfzeile, um die Breite zu ändern |
| **Sort** | Die Felder, nach denen die Tabelle beim Öffnen sortiert wird |
| **Default filter** | Welche Zeilen beim Öffnen erscheinen; Filter direkt an der Tabelle grenzen die Auswahl weiter ein |
| **Display** | Zeilenhöhe und Anzahl der Zeilen pro Seite |

Über **Restore defaults** setzen Sie Ihre persönlichen Einstellungen zurück. **IT Asset Manager** können zudem **Set as default for everyone** wählen – diese Ansicht gilt dann für alle Personen ohne eigene Einstellungen. Lagerbestände, Softwarelizenzen, Bestellungen, Reparaturen, Aussonderungen, Inventuren und die übrigen Hauptlisten bieten dieselben Tabelleneinstellungen.

## Status und Statusübergänge

Der Status eines Geräts ändert sich automatisch durch Vorgänge und lässt sich nicht direkt bearbeiten:

| Status | Wie ein Gerät diesen Status erhält |
| --- | --- |
| **In stock** | Neu erfasst oder im Wareneingang eingebucht, zurückgegeben, Reservierung freigegeben, wiedergefunden oder reaktiviert |
| **In use** | Einer Person, einem Standort oder einem anderen Gerät zugewiesen |
| **On loan** | Mit vereinbartem Rückgabedatum an eine Person ausgeliehen |
| **In repair** | Es wurde eine [Reparatur](repairs.md) angelegt |
| **Retired** | Ein Gerät auf Lager, das vorübergehend weder genutzt noch zugewiesen wird, aber im Inventar und in Inventuren verbleibt |
| **Pending disposal** | Eine [Aussonderung](disposals.md) wurde freigegeben, oder eine Reparatur endet mit der Überführung zur Aussonderung |
| **Disposed** | Die Aussonderung wurde durchgeführt. Ab diesem Zeitpunkt ist das Gerät schreibgeschützt |
| **Lost** | Als verloren gemeldet. Wird es wiedergefunden, buchen Sie es über **Restore to stock** zurück in den Lagerbestand |

Standardmäßig wird die Liste als Tabelle angezeigt; in der Board-Ansicht gibt es eine Spalte pro Status, und jede Karte zeigt an, wer das Gerät hat, wo es sich befindet und ob eine Ausleihe überfällig ist.

Falls ein Datensatz fehlerhaft ist, wählen Sie auf der Geräteseite unter **More** den Punkt **Correct status**, geben Sie eine Begründung an und korrigieren Sie den Status. Diese Funktion ist ausschließlich für Fehlerkorrekturen gedacht; verwenden Sie im Tagesgeschäft stets den passenden Vorgang.

## Zuweisen, Zurücknehmen und Übertragen

| Vorgang | Ausgangsstatus | Wirkung |
| --- | --- | --- |
| **Assign** | In stock | Weist das Gerät einer Person, einem Standort oder einem anderen Gerät zu. Standardmäßig wechselt der Standort auf den Standort des Empfängers und kann bei Bedarf angepasst werden |
| **Transfer** | In use | Überträgt das Gerät an eine andere Person oder einen anderen Standort; die Historie dokumentiert den Wechsel von wem an wen |
| **Return** | In use, On loan | Nimmt das Gerät zurück. Erfassen Sie den Zustand und wählen Sie den anschließenden Status: **In stock**, **In repair**, **Pending disposal** oder **Retired** |
| **Reserve** | In stock | Hält das Gerät bis zu einer Frist für eine bestimmte Person zurück; während der Reservierung gilt es nicht als frei verfügbar |
| **Release reservation** | In stock (reserviert) | Gibt das Gerät wieder frei |

Ein reserviertes Gerät kann ausschließlich der Person zugewiesen werden, für die es reserviert wurde, und lässt sich nicht ausleihen; soll es jemand anderes erhalten, geben Sie die Reservierung zuvor frei. Abgelaufene Reservierungen werden jede Nacht automatisch aufgehoben. Geräte für neue Mitarbeitende werden üblicherweise vor dem Eintritt reserviert und am ersten Arbeitstag zugewiesen; siehe [Personen, Ein- und Austritte](people.md#onboarding-kits-and-preparing-joiners).

Scheidet ein Mitarbeitender aus, werden die auf seinen Namen eingetragenen Geräte gesammelt unter **In their name** auf seiner Personenseite zurückgenommen; siehe [Offboarding und Rückgabe](people.md#offboarding-and-handover).

## Ausleihen und Überfälligkeitserinnerungen

Für ein Gerät, das jemand vorübergehend nutzt, wählen Sie **Loan**. Entleiher und voraussichtliches Rückgabedatum sind Pflichtfelder. Sobald das Gerät zurückkommt, wählen Sie **Return**.

Wird das voraussichtliche Rückgabedatum überschritten, ohne dass das Gerät zurückgegeben wurde, geschieht Folgendes:

- Es erscheint in der Spalte **Loans overdue** auf der [Workbench](workbench-and-reports.md#workbench); die Karte zeigt an, wer das Gerät hat und seit wie vielen Tagen es überfällig ist. Diese Spalte ist für das gesamte Team sichtbar, nicht nur für den Verantwortlichen.
- Noch in derselben Nacht benachrichtigt das System den **Owner** des Geräts im [Posteingang](inbox.md#inbox). Pro Ausleihe wird nur einmal benachrichtigt.

Da Entleiher reguläre Mitarbeitende im Inventar sind und in der Regel kein eigenes Konto besitzen, fasst der **Owner** wegen der Rückgabe nach.
