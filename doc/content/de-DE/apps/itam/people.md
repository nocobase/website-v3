---
title: "Mitarbeitende, Ein- und Austritte"
description: "Sehen Sie in NocoITAM, welche Geräte, Zubehörteile und Lizenzplätze auf die jeweiligen Mitarbeitenden laufen, bereiten Sie die Ausstattung für neue Mitarbeitende anhand von Onboarding-Paketen vor und nehmen Sie Assets sowie Zuständigkeiten bei Austritten strukturiert zurück."
---

Unter **Reference data › People** werden alle Mitarbeitenden im Inventar geführt. Mitarbeitende erhalten kein eigenes NocoITAM-Konto – ausschließlich das IT-Team meldet sich im System an. Der Personendatensatz eines IT-Teammitglieds wird über **Linked user account** mit dem jeweiligen Benutzerkonto verknüpft.

Der **Status** einer Person ergibt sich automatisch aus den hinterlegten Daten: **Joining** vor dem Eintrittsdatum, **Left** ab dem Austrittsdatum und ansonsten **Active**. Die **Position** wird aus den Stellen der jeweiligen Abteilung gewählt; die Zuordnung der Onboarding-Pakete richtet sich nach Abteilung und Position.

## Zugeordnete Assets einer Person

Der Reiter **In their name** auf der Seite einer Person listet alles auf, was aktuell auf ihren Namen läuft:

- **Devices**: zugewiesene oder ausgeliehene Geräte sowie Geräte, die für diese Person reserviert sind.
- **Accessories, consumables and components**: ausgegebenes Zubehör sowie entnommenes Verbrauchsmaterial.
- **Entitlement seats**: zugewiesene Softwarelizenzplätze.

Jede Zeile lässt sich direkt zurücknehmen – etwa über **Return** bei einem Gerät oder **Reclaim** bei einem Lizenzplatz. Wenn Sie mehrere Einträge markieren, können Sie sie über **Take back** gesammelt zurücknehmen; Zielstatus und Zielstandort der Geräte müssen dabei nur einmal angegeben werden. Ein Gerät, das sich in Reparatur befindet, kann erst nach Abschluss der Reparatur zurückgegeben werden.

<span id="onboarding-kits-and-preparing-joiners"></span>
## Onboarding-Pakete und Vorbereitung neuer Mitarbeitender

Ein **Onboarding-Paket** legt fest, welche Standardausstattung neue Mitarbeitende erhalten sollen. Die Konfiguration erfolgt im Reiter **Onboarding kits** unter **Reference data › Departments**:

- Jede Abteilung besitzt ein **Department default kit**. Abteilungen ohne eigenes Paket übernehmen das Paket ihrer übergeordneten Abteilung.
- Jede Position innerhalb einer Abteilung kann entweder das Abteilungs-Standardpaket nutzen oder **Own kit** aktivieren – dabei wird das Standardpaket als bearbeitbare Kopie übernommen.
- Jede Position eines Pakets besteht aus einem Asset-Typ, einem konkreten Modell, einer Kategorie (beliebiges Modell daraus) oder einem Softwareprodukt sowie einer Stückzahl.

Sobald Sie unter **Reference data › People** eine Person mit Abteilung, Position und einem in der Zukunft liegenden Eintrittsdatum anlegen, wird sie als neue Mitarbeitende bzw. neuer Mitarbeitender geführt und erscheint in der Spalte **Staff changes** auf der [Workbench](workbench-and-reports.md#workbench), bis die Ausstattung vollständig bereitgestellt ist. Als **Onboarding owner** gilt das für die Vorbereitung zuständige IT-Mitglied – standardmäßig die Person, die den Datensatz angelegt hat. Personen, deren Eintrittsdatum bei der Anlage mehr als 30 Tage zurückliegt, werden als Bestandsmitarbeitende erfasst und nicht über ein Onboarding-Paket vorbereitet.

Ganz oben im Reiter **In their name** neuer Mitarbeitender befindet sich die Karte **Onboarding**. Sie listet alle Bestandteile des Onboarding-Pakets auf und zeigt den Fortschritt als „N of M prepared“ an:

- **Aus dem Lagerbestand ausgewählt**: Bei Geräten werden zuerst Exemplare am Bürostandort der neuen Mitarbeitenden mit der längsten Restgarantie vorgeschlagen, bei Zubehör und Verbrauchsmaterial Lagerbestände mit ausreichender Stückzahl und bei Softwarelizenzen Verträge mit freien Lizenzplätzen. Ein gerätegebundener Lizenzplatz wird automatisch dem Computer der neuen Mitarbeitenden zugeordnet. Wenn Sie mit einem vorgeschlagenen Gerät nicht einverstanden sind, wählen Sie **Change**.
- **Position für Position**: Vor dem Eintrittstag reservieren Sie ein Gerät über **Reserve** für den ersten Arbeitstag; nach dem Start weisen Sie es mit **Assign** zu. Zubehör geben Sie über **Issue** aus, Softwarelizenzplätze weisen Sie mit **Assign a seat** zu. Mit **Do all** werden alle Vorschläge nacheinander ausgeführt; schlägt ein Schritt fehl, fährt das System mit den übrigen fort und nennt die Ursache.
- **Nicht benötigte Positionen**: Wenn neue Mitarbeitende beispielsweise einen eigenen Monitor mitbringen oder keinen zweiten Computer benötigen, wählen Sie **Mark as not needed** für den jeweiligen Posten – er fließt dann nicht mehr in den Fortschritt ein.

Reicht der Lagerbestand nicht aus, sucht die Karte zunächst nach alternativen Quellen: bereits aufgegebene Bestellungen, die vor dem Eintrittsdatum eintreffen können, sowie Geräte, die von vorher ausscheidenden Kolleginnen und Kollegen zurückgegeben werden – jeweils mit dem voraussichtlichen Verfügbarkeitsdatum. Was weiterhin fehlt, wird als „N missing“ zusammen mit dem spätesten Bestelltermin angezeigt. Dieser berechnet sich aus dem Eintrittsdatum abzüglich der Vorbereitungszeit für neue Geräte und der Beschaffungsvorlaufzeit (standardmäßig 3 bzw. 7 Tage, konfigurierbar unter den [Erinnerungsschwellenwerten](settings.md#reminder-thresholds)). Fehlende Artikel beschaffen Sie über eine reguläre [Bestellung](purchases.md) mit dem Grund **New hire** sowie Abteilung und Eintrittsdatum; wurden sie bis zum spätesten Bestelltermin nicht bestellt, erscheint unter **Needs attention** der Hinweis „Joiner items past their last order day“.

Die Vorschläge auf der Karte entstehen zunächst regelbasiert und berücksichtigen ausschließlich Lagerbestand, Standort und Garantie. Über **Choose** kann der **Onboarding owner** zusätzlich die KI einbeziehen, die auch Reparaturhäufigkeit, Austauschzyklen und weitere Faktoren abwägt und jede Auswahl begründet – siehe [Onboarding-Vorschläge](onboarding-suggestions.md).

<span id="offboarding-and-handover"></span>
## Offboarding und Übergabe

Wählen Sie auf der Seite einer Person **Mark as left**, wird das aktuelle Datum als Austrittsdatum eingetragen; ebenso können Sie ein künftiges Austrittsdatum im Voraus erfassen, sodass der Status in der betreffenden Nacht automatisch auf **Left** wechselt. Sobald eine Person den Status **Left** erhält, passiert Folgendes:

- Das System hält sämtliche zu diesem Zeitpunkt auf sie laufenden Assets sowie alle Datensätze, für die sie verantwortlich ist, als abzuarbeitende Rücknahmeliste fest.
- Falls ein NocoITAM-Konto existiert, wird es automatisch deaktiviert und alle aktiven Sitzungen werden beendet. Ist eine automatische Deaktivierung nicht möglich (etwa weil es sich um das letzte Administratorkonto oder Ihr eigenes Konto handelt), weist der Reiter **In their name** darauf hin, das Konto manuell unter **System settings › Users** zu deaktivieren. Wird der Austritt rückgängig gemacht, wird ein dadurch deaktiviertes Konto wieder aktiviert.
- In derselben Nacht benachrichtigt das System die jeweils zuständigen Verantwortlichen jedes auf die ausscheidende Person laufenden Assets, sodass sich jede Person um ihren Anteil kümmern kann.

Ausscheidende Mitarbeitende erscheinen in der Spalte **Staff changes** auf der Workbench; ihre Karte zeigt den Stand als „N of M settled“ an. Im Reiter **In their name** erledigen Sie die offenen Punkte:

- **Assets zurücknehmen**: Nehmen Sie Geräte, Zubehör und Lizenzplätze einzeln zurück oder markieren Sie mehrere Positionen und wählen Sie **Take back**. Bereits zurückgegebene, übertragene, ausgesonderte oder als verloren gemeldete Positionen tragen den Status „Settled“.
- **Datensätze übergeben**: Handelt es sich bei der ausscheidenden Person um ein Mitglied des IT-Teams, müssen alle von ihr verwalteten Geräte, Lagerbestände und Softwarelizenzen sowie offene Bestellungen, Aussonderungen, Reparaturen, Inventuraufgaben und betreute neue Mitarbeitende an eine aktive Kollegin oder einen aktiven Kollegen übergeben werden. Wählen Sie **Hand over**, um eine neue verantwortliche Person festzulegen – auch gesammelt für mehrere markierte Datensätze.

Sobald alle Punkte abgeschlossen sind, verschwindet der Eintrag automatisch von der Workbench. Ausgeschiedenen Mitarbeitenden können keine Assets mehr ausgegeben werden, und sie stehen auch nicht mehr als Verantwortliche zur Auswahl.
