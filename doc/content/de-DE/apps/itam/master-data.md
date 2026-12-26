---
title: "Stammdaten"
description: "Pflegen Sie Kategorien, Modelle, Softwareprodukte, Hersteller, Lieferanten, Standorte, Abteilungen und Mitarbeitende in NocoITAM. Sie legen fest, um was für ein Asset es sich handelt, wo es sich befindet und wem es zugeordnet ist."
---

Stammdaten bilden das Fundament des Inventars: Jedes Gerät, jeder Lagerbestand und jede Softwarelizenz verweist darauf. Das Menü **Reference data** umfasst die folgenden Seiten; **Overview** zeigt in einem Diagramm, wie sie zusammenhängen.

| Seite | Erfasste Daten |
| --- | --- |
| **Categories** | Asset-Kategorien und zugehörige Regeln als Baumstruktur nach Asset-Typ, z. B. „Computers › Laptops“ |
| **Models** | Konkrete Modelle für Geräte, Zubehör, Verbrauchsmaterial und Komponenten, z. B. „Dell Latitude 5440“ |
| **Software products** | Softwareprodukte, auf die sich Softwarelizenzen beziehen, z. B. „Figma Professional“ |
| **Manufacturers** | Hersteller von Modellen und Softwareprodukten samt Website und Support-Kontaktdaten |
| **Vendors** | Geschäftspartner für Einkauf, Reparatur, Leasing oder Verwertung; einem Lieferanten können mehrere Rollen zugeordnet werden |
| **Locations** | Baumstruktur aus Unternehmen, Standorten, Gebäuden, Etagen, Räumen, Racks und Lagern |
| **Departments** | Abteilungsstruktur mit Leitungen, Positionen und Onboarding-Paketen |
| **People** | Mitarbeitende und die auf ihren Namen laufenden Assets; siehe [Mitarbeitende, Ein- und Austritte](people.md) |

**Categories.** Eine oberste Kategorie bestimmt den Asset-Typ – Gerät, Zubehör, Verbrauchsmaterial, Komponente oder Softwarelizenz –, und alle Unterkategorien übernehmen diesen Typ. Die Regeln und Standardwerte einer Kategorie gelten für sämtliche darunter geführten Assets:

- **Regeln**: ob eine Seriennummer verpflichtend ist und ob das Asset einer Person zugewiesen werden darf. Bei Geräten mit Seriennummernpflicht muss beim Wareneingang für jedes Stück eine Seriennummer erfasst werden.
- **Standardwerte**: die Abschreibungsmethode (keine Abschreibung oder linear mit Nutzungsdauer und Restwertquote), die Garantiedauer in Monaten, der Austauschzyklus und der Inventurzyklus. Das geplante Austauschdatum eines Geräts ergibt sich aus Kaufdatum plus Austauschzyklus; der Buchwert wird monatlich anhand der Abschreibungsmethode berechnet.
- **Erweiterte Felder**: zusätzliche Angaben über die Standardfelder hinaus, etwa Arbeitsspeicher und Displaygröße eines Laptops. Als Feldtypen stehen Text, Zahl, Datum, Einfachauswahl und Ja/Nein zur Verfügung. Ein Feld, für das bereits Datensätze Werte enthalten, lässt sich nur ausblenden, nicht löschen.

Beim Anlegen einer neuen Kategorie genügt es, Name und Einsatzzweck anzugeben – etwa „Beamer für Besprechungsräume“ –, und die KI ergänzt übergeordnete Kategorie, Regeln, Standardwerte und erweiterte Felder. Bei einer bestehenden Kategorie wählen Sie **Refine**.

**Models und Software products.** Ein Modell gehört zu einer Kategorie und enthält Hersteller, Modellbezeichnung, Spezifikation, Garantiedauer in Monaten sowie End-of-Life- und End-of-Support-Daten; optional können Sie ein Bild hochladen. Wenn die Kategorie erweiterte Felder definiert, dienen die am Modell gepflegten Werte als Vorgaben für neue Geräte. Beim Anlegen eines Modells oder Softwareprodukts geben Sie lediglich Hersteller und Name an, und die KI füllt den Rest aus. Ist ein Modelldienst mit Websuche angebunden, recherchiert sie online und gibt ihre Quellen an, damit Sie alle Angaben vor dem Speichern prüfen können. Bei bestehenden Einträgen prüfen und vervollständigen Sie die Daten über **Refine**. Erkennt die KI bei der Strukturierung einen bestehenden Datensatz mit identischem oder sehr ähnlichem Namen, warnt sie vor möglichen Duplikaten. Auf der Seite eines Modells sehen Sie alle zugehörigen Geräte bzw. Lagerbestände, auf der Seite eines Softwareprodukts alle zugehörigen Softwarelizenzen.

**Manufacturers und Vendors.** Bei einem Hersteller reicht der Name – die KI ergänzt Website und Support-Informationen per Websuche. Lieferanten lassen sich den Typen **Equipment vendor**, **Software reseller**, **Service provider**, **Repair provider**, **Lessor**, **Recycler** und **Other** zuordnen. Die Seite eines Lieferanten listet sämtliche Bestellungen, Reparaturen und Aussonderungen auf, an denen er beteiligt ist.

**Locations und Departments.** Beide Bereiche sind als Baum aufgebaut: links die Struktur, rechts die Details des gewählten Knotens; per Drag-and-drop lässt sich die Hierarchie ändern. Auf einer Standortseite sehen Sie die dort befindlichen Geräte und Lagerbestände sowie die dort tätigen Mitarbeitenden; auf einer Abteilungsseite die zugehörigen Personen, die Geräte der Abteilung sowie untergeordnete Abteilungen. Im Reiter **Onboarding kits** einer Abteilung pflegen Sie das Abteilungs-Standardpaket und die Pakete für einzelne Positionen – siehe [Onboarding-Pakete und Vorbereitung neuer Mitarbeitender](people.md#onboarding-kits-and-preparing-joiners).

Eine neue Installation bringt bereits einen Grundbestand an Kategorien, Standorten, Abteilungen und Onboarding-Paketen in der Systemsprache mit, auf dem Sie aufbauen können. Vorhandene Daten lassen sich per CSV importieren – siehe [Import und Export](import-and-export.md).
