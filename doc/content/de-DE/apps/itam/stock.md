---
title: "Zubehör, Verbrauchsmaterial und Komponenten"
description: "Verwalten Sie Zubehör, Verbrauchsmaterial und Komponenten in NocoITAM nach Stückzahl: Erfassen Sie Lagerbestände und Lagerorte, geben Sie Artikel an Personen oder Standorte aus, bauen Sie Komponenten in Geräte ein und erhalten Sie Erinnerungen bei Unterschreiten des Mindestbestands."
---

Artikel wie Mäuse, Tonerkartuschen und Speichermodule werden nicht einzeln geführt, sondern nach Stückzahl verwaltet. Die drei Arten folgen unterschiedlichen Abläufen:

| Art | Beispiele | Abgang | Rückgabe möglich |
| --- | --- | --- | --- |
| **Accessories** (Zubehör) | Mäuse, Tastaturen, Docks, Monitorarme | **Issue** an eine Person oder einen Standort | Ja, **Return** bucht den Artikel zurück in den Lagerbestand |
| **Consumables** (Verbrauchsmaterial) | Toner, Papier, Batterien | **Consume**, unter Angabe des Empfängers | Nein, einmal verbraucht ist der Artikel weg |
| **Components** (Komponenten) | Speichermodule, Festplatten, Grafikkarten | **Install** in ein Gerät | Ja, **Remove** bucht die Komponente zurück in den Lagerbestand |

Alles, dessen Seriennummer, Garantie und Nutzer Sie einzeln nachverfolgen müssen, sollte als [Gerät](devices.md) verwaltet werden.

<span id="stock-and-locations"></span>
## Lagerbestand und Standorte

Ein Bestandsdatensatz bildet alle Exemplare eines Modells an einem bestimmten Standort ab, etwa „Logitech MX Master 3S am Standort Shanghai“. Liegt dasselbe Modell an zwei Orten, entstehen zwei Datensätze. Beim Anlegen wählen Sie das Modell – Name, Kategorie und Hersteller werden daraus übernommen –, legen Standort und Verantwortlichen (**Owner**) fest und tragen die Menge sowie den **Minimum stock** ein. Bleibt der Mindestbestand leer, greift der **Default stock minimum** aus den [Erinnerungsschwellenwerten](settings.md#reminder-thresholds).

Die Seite eines Bestandsdatensatzes zeigt drei Mengenangaben:

- **In stock**: wie viele Exemplare noch ausgegeben, verbraucht oder verbaut werden können.
- **Out**: wie viele Exemplare ausgegeben oder verbaut und noch nicht zurückgenommen wurden, einschließlich der jeweiligen Inhaber; bei Verbrauchsmaterial die insgesamt verbrauchte Menge.
- **Stocked total**: die Summe aller jemals eingebuchten Exemplare.

Bestandsmengen ändern sich ausschließlich über Vorgänge, und jede Änderung wird unter **Movements** protokolliert:

- **Stock in**: bucht manuell Menge zu, etwa Altbestände vor der ersten Zählung. Artikel aus einer Bestellung werden beim [Wareneingang](purchases.md#receiving) einem bestehenden oder neuen Bestandsdatensatz hinzugefügt und mit der Bestellung verknüpft; der Reiter **Purchases** des Datensatzes führt diese Bestellungen samt Stückpreisen auf.
- **Adjust quantity**: korrigiert die Menge, wenn bei einer Zählung ein Mehrbestand festgestellt wird oder Artikel gefunden, verloren, beschädigt oder abgeschrieben wurden. Wählen Sie einen Grund aus; bei „Other“ ist eine Notiz erforderlich. Eine Reduzierung darf den aktuellen Lagerbestand nicht überschreiten – nehmen Sie ausgegebene Artikel zuvor zurück.

Fällt der Lagerbestand unter den Mindestbestand, erscheint unter **Needs attention** auf der [Workbench](workbench-and-reports.md#needs-attention) der Hinweis „Accessories below minimum“, „Consumables below minimum“ oder „Components below minimum“. Über der Liste werden zudem die Anzahl der Datensätze unter Mindestbestand, der Artikel ohne Bestand sowie die im laufenden Monat ausgegebene Menge angezeigt.

## Ausgeben und zurücknehmen

Wählen Sie auf der Seite eines Bestandsdatensatzes **Issue** (Zubehör) oder **Consume** (Verbrauchsmaterial), wählen Sie eine Person oder einen Standort und geben Sie die Menge ein, die den aktuellen Lagerbestand nicht überschreiten darf. An ausgeschiedene Mitarbeitende kann nichts ausgegeben werden.

Um Zubehör zurückzunehmen, öffnen Sie **Movements**, wechseln zu **Out** und wählen in der Zeile des jeweiligen Inhabers **Return**; die Artikel werden wieder in den Lagerbestand gebucht. Scheidet ein Mitarbeitender aus, erscheinen die ihm überlassenen Zubehörteile außerdem unter **In their name** auf seiner Personenseite und können zusammen mit seinen Geräten zurückgenommen werden; siehe [Offboarding und Rückgabe](people.md#offboarding-and-handover).

## In Geräte einbauen

Komponenten können ausschließlich in Geräte eingebaut werden. Wählen Sie auf der Datensatzseite einer Komponente **Install** und geben Sie anschließend Gerät und Stückzahl an; unter **Related assets** auf der Geräteseite werden alle verbauten Komponenten aufgelistet.

Zum Ausbauen suchen Sie das Gerät unter **Movements** im Bereich **Out** und wählen **Remove**; die Komponente wandert zurück in den Lagerbestand. Wird ein Gerät ausgesondert, werden die darin verbauten Komponenten automatisch wieder in den Lagerbestand zurückgebucht, sobald die Aussonderung freigegeben ist.
