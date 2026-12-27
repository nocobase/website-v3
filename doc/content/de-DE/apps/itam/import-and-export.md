---
title: "Import und Export"
description: "Importieren Sie Ihr bestehendes Inventar und Ihre Stammdaten aus CSV-Dateien nach NocoITAM und exportieren Sie die in einer Liste sichtbaren Datensätze."
---

Alle Listen für Assets, Bestellungen, Reparaturen, Aussonderungen, Inventuren und Stammdaten lassen sich als CSV exportieren. Folgende Bereiche unterstützen außerdem den Import:

| Gruppe | Importierbar |
| --- | --- |
| Assets | Geräte, Zubehör, Verbrauchsmaterial, Komponenten, Softwarelizenzen |
| Vorgänge | Bestellungen |
| Stammdaten | Kategorien, Modelle, Softwareprodukte, Hersteller, Lieferanten, Standorte, Abteilungen, Personen |

Reparaturen, Aussonderungen und Inventuren lassen sich ausschließlich exportieren, nicht importieren.

**Datensätze importieren**

Über **Import / export** in der Werkzeugleiste einer Liste erreichen Sie beide Funktionen. Wer die Berechtigung zum Anlegen des jeweiligen Datensatztyps besitzt, sieht dort **Import CSV**. Listen ohne Importfunktion zeigen lediglich die Schaltfläche **Export CSV**.

1. Wählen Sie **Import CSV** und klicken Sie auf die Ablagefläche, um eine CSV-Datei auszuwählen, oder ziehen Sie eine Datei direkt darauf. Die erste Zeile der Datei enthält die Spaltennamen.
2. Unter **Column mapping** steht links jedes Zielfeld und rechts die zugeordnete Spalte aus der Datei; Felder ohne zugeordnete Spalte sind ausgegraut als **Not mapped** markiert. Spalten mit passendem Namen werden automatisch zugeordnet – einschließlich der Spaltennamen einer aus NocoITAM in Ihrer Sprache exportierten Datei, sodass sich ein Export ohne erneutes Zuordnen wieder importieren lässt. Für verknüpfte Datensätze – etwa Modell, Standort und Abteilung eines Geräts – geben Sie deren Namen an; sie werden anhand des Namens zugeordnet.
3. Klicken Sie auf **Validate**. NocoITAM zeigt an, wie viele Datensätze neu angelegt, wie viele aktualisiert werden und welche Zeilen Fehler enthalten; in diesem Schritt wird noch nichts gespeichert. Datumsangaben müssen gültige Kalenderdaten im Format `YYYY-MM-DD` sein. Wenn Sie die Zuordnung anschließend ändern, starten Sie die Prüfung erneut.
4. Klicken Sie auf **Import N records**. Fehlerhafte Zeilen werden übersprungen und alle übrigen geschrieben; über **Download error rows** können Sie die fehlerhaften Zeilen herunterladen, korrigieren und erneut importieren.

Ob ein Datensatz neu angelegt oder aktualisiert wird, entscheidet der Import anhand eines eindeutigen Felds: Geräte über Gerätenummer oder Seriennummer, Personen über Personalnummer oder E-Mail-Adresse und alle übrigen Datensätze über ihren Namen. Bestehende Datensätze werden aktualisiert, wobei Modell und Nummer eines Geräts, Typ und Menge eines Lagerbestands sowie der Typ einer Softwarelizenz unverändert bleiben. Importierte Geräte landen zunächst mit dem Status **In stock** im Inventar und werden anschließend ihren Nutzern zugewiesen. Für ein geleastes oder geliehenes Gerät müssen Verleiher und Rückgabedatum in der Datei stehen.

Bei Bestellungen entspricht jede Zeile einer Bestellposition, und Zeilen mit derselben Bestellnummer bilden eine gemeinsame Bestellung: Die erste Zeile füllt die Kopfdaten der Bestellung, und jede Zeile ergibt eine Position. Die Bestellnummern aus der Datei dienen ausschließlich der Gruppierung; NocoITAM vergibt anschließend eigene Nummern. Fehlt eine Spalte für die Bestellnummer, wird aus jeder Zeile eine eigene Bestellung. Bestellungen lassen sich nur neu anlegen, niemals aktualisieren; enthält auch nur eine Zeile einer Bestellung einen Fehler, wird die gesamte Bestellung nicht importiert, und **Import N records** zählt Bestellungen, nicht Einzelzeilen.

Importierte Datensätze tragen in ihrer Historie den Vermerk **through a data import**.

**Datensätze exportieren**

Klicken Sie auf **Import / export** und wählen Sie die gewünschte Exportart; exportiert werden bis zu 5.000 Datensätze, die den aktuellen Filtern der Liste entsprechen. Wählen Sie **Visible columns** für die in der Liste angezeigten Spalten oder **All fields** für sämtliche Felder. Bestellungen lassen sich zusätzlich **By line** exportieren – eine Zeile pro Position mit wiederholten Bestellspalten, genau im Format, das der Bestellimport erwartet. Spaltennamen und Auswahlwerte der Datei erscheinen in Ihrer Sprache. Der Export umfasst ausschließlich Felder, die Sie auch einsehen dürfen; wer beispielsweise keine Kosten sehen darf, erhält keine Kostenspalten in der Datei. Verknüpfte Datensätze wie Modelle, Standorte und Personen werden als Namen exportiert, sodass Sie die Datei bearbeiten und direkt wieder importieren können. Ist die Geräteliste nach **Sync status** gefiltert, enthält der Export ebenfalls genau die gefilterten Geräte.

Tabellen in [Berichten](workbench-and-reports.md) lassen sich ebenfalls als CSV exportieren.
