---
title: Vorlagendruck
metaDescription: "Gestalten Sie Word-, Excel- oder PowerPoint-Vorlagen und erzeugen Sie berechtigungsgeprüfte Verträge, Auftragsbestätigungen und Kontoauszüge als native Office-Dateien oder PDFs in NocoBase."
---

Mit dem **Vorlagendruck (Template printing)** gestalten Sie Verträge, Auftragsbestätigungen, Lieferscheine und Kontoauszüge direkt in **Word (`.docx`)**, **Excel (`.xlsx`)** oder **PowerPoint (`.pptx`)** und befüllen sie auf Ihrem eigenen Server mit aktuellen Geschäftsdatensätzen, um bearbeitbare Office-Dateien oder versandfertige PDFs zu exportieren.

## Kernfunktionen

| Funktion | Leistungsumfang |
| --- | --- |
| **Native Office-Vorlagen** | Fachabteilungen pflegen Layout, Kopfzeilen und Stile direkt in Word, Excel oder PowerPoint statt Druck-HTML von Hand zu programmieren |
| **Wiederholte Positionen** | Tabellen wachsen automatisch mit der Anzahl der Positionen eines Datensatzes – inklusive Summen und bedingter Abschnitte |
| **Bilder, Stempel und QR-Codes** | Fügt Produktfotos, Firmenstempel, Unterschriften und QR-Codes dynamisch aus den Datensatzdaten ein |
| **Native Dateien oder PDF** | Exportiert bearbeitbare Office-Formate für die Weiterverarbeitung oder PDFs für formellen Versand und Archivierung |
| **Einzel- oder Sammelexport** | Lädt ein einzelnes Dokument direkt von einer Detailseite herunter oder erzeugt nach Mehrfachauswahl in einer Liste ein Paket |
| **Berechtigungsgeprüft & selbst gehostet** | Jeder Druck prüft erneut die Datensatz- und Feldberechtigungen des aktuellen Benutzers; das gesamte Rendering läuft auf Ihren eigenen Servern, ohne vertrauliche Daten an Drittanbieter zu übertragen |

## Ablauf in der Anwendung und erzeugte Ausgabe

Der Vorlagendruck nutzt keine separate, leere Administrationsmaske – Ihr Coding-Agent folgt den Projekt-Skills und bindet Vorlagenauswahl, Berechtigungsprüfungen, Datenzusammenstellung und Druckverlauf unmittelbar in Ihre Geschäftsseiten ein.

Auf einer Auftragsdetailseite bietet ein Klick auf **Print** beispielsweise **Order confirmation (PDF)**, **Purchase agreement (Word)**, **Delivery note (PDF)**, **Customer statement (Excel)** oder **Delivery plan (PPT)** an, während frühere Ausgaben unter **Print history** protokolliert werden:

![Menü für den Vorlagendruck auf einer Auftragsdetailseite mit PDF-, Word-, Excel- und PPT-Vorlagen sowie Print history](https://static-docs.nocobase.com/v3/manual/foundation/template-print-order.webp)

Nach Auswahl einer Vorlage befüllt der Server alle Auftragsfelder, erweitert sämtliche Positionszeilen, berechnet die Gesamtsumme und füllt den Unterschriften-/Stempelbereich – direkt bereit für die Vorschau, den Download als bearbeitbare Word-Datei oder den Export als PDF:

![Aus einer Word-Vorlage erzeugte Auftragsbestätigung mit aufgeklappten Positionen, Gesamtsumme sowie den Aktionen Download Word und Export PDF](https://static-docs.nocobase.com/v3/manual/foundation/template-print-pdf.webp)

Beachten Sie dabei zwei Anforderungen für den Betrieb:

- **Umgebung für die PDF-Konvertierung**: Der Export nativer Office-Formate (z. B. `.docx`) benötigt keine zusätzlichen Systempakete. Für den **PDF**-Export sind lokale Konvertierungsabhängigkeiten in Ihrer Zielumgebung erforderlich (etwa LibreOffice samt benötigter Schriftarten); testen Sie Schriftarten und Seitenumbrüche immer direkt auf dem Zielserver.
- **Serverseitige Berechtigungsprüfungen**: Download-Endpunkte prüfen den Datensatz- und Feldzugriff des angemeldeten Benutzers erneut, sodass geschützte Daten nicht durch Umgehen der Oberfläche gedruckt werden können.

## Vorlagendruck per Coding-Agent einbinden

Legen Sie Ihre Office-Vorlage im Projekt-Repository ab und beschreiben Sie den gewünschten Ablauf in natürlicher Sprache:

```prompt
Füge auf der Auftragsdetailseite eine Schaltfläche „Auftragsbestätigung herunterladen“ hinzu, die die Word-Vorlage unter templates/order-confirmation.docx verwendet. Befülle Auftragsdetails, Kundendaten, Positionen und Summen unter Beachtung der Auftrags- und Feldberechtigungen des angemeldeten Benutzers.
Unterstütze sowohl den DOCX- als auch den PDF-Download sowie einen Sammelexport für ausgewählte Aufträge in der Listenansicht.
```

Prüfen Sie die erzeugten Dateien direkt nach dem Export – kontrollieren Sie wiederholte Tabellenzeilen, Summen, Bilder, Schriftarten und Seitenumbrüche – und vergewissern Sie sich, dass ein Benutzer ohne Zugriff auf den Auftrag eines anderen Vertriebsmitarbeiters eine Zugriffsverweigerung erhält.

## Weiterführende Dokumentation

- Erzeugte Dateien oder Anhänge speichern: [Dateispeicher](file-storage.md)
- Datensatz- und Feldzugriffe durchsetzen: [Rollen und Berechtigungen](roles-and-permissions.md)
- Entwicklerreferenz: [Entwickeln › Vorlagendruck](../../core/using-plugins/automation/template-print.md)
