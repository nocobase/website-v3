---
title: "Import und Export"
description: "Importieren Sie Leads, Deals, Firmen und Kontakte per CSV-Datei in NocoCRM und exportieren Sie die für Sie sichtbaren Datensätze."
---

Leads, Deals, Firmen und Kontakte lassen sich direkt aus den jeweiligen Listen heraus als CSV-Datei importieren und exportieren. Aufgaben und Freigaben werden nicht unterstützt.

## Datensätze importieren

Wer Datensätze erstellen darf, sieht in der Werkzeugleiste der Liste die Schaltfläche **Import CSV**.

1. Wählen Sie **Import CSV** und anschließend **Download template**. Die Spaltenüberschriften der Vorlage entsprechen exakt den Feldnamen, die NocoCRM erwartet.
2. Füllen Sie die Zeilen aus. Für verknüpfte Datensätze – etwa die Firma eines Deals oder die verantwortliche Person eines Datensatzes – tragen Sie deren ID ein. Die [benutzerdefinierten Felder](custom-fields.md) von Firmen und Kontakten erhalten jeweils eine eigene Spalte; mehrere Auswahlwerte trennen Sie durch Kommas oder Semikolons.
3. Wählen Sie Ihre Datei aus. NocoCRM prüft sie und zeigt an, wie viele Zeilen importiert werden können.

Eine Datei darf höchstens 500 Zeilen enthalten und maximal 5 MB groß sein. Alle Zeilen werden gemeinsam gespeichert: Schlägt eine Zeile fehl, wird keine Zeile übernommen.

Importierte Leads werden nicht automatisch von der KI nachverfolgt. Wenn sie geprüft werden sollen, starten Sie bei den einzelnen Leads manuell ein Follow-up oder warten Sie auf die tägliche Prüfung.

## Datensätze exportieren

**Export CSV** exportiert alle Datensätze, die den aktuell gesetzten Listenfiltern entsprechen – einschließlich aller Felder, die Sie sehen dürfen. Für den Export ist die Berechtigung **Export records** erforderlich, über die Vertriebsleiter (**Sales manager**) verfügen; siehe [Rollen und Berechtigungen](roles-and-permissions.md).
