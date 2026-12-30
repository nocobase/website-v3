---
title: Wissensdatenbank
metaDescription: Organisieren Sie gemeinsame Geschäftsregeln und Referenzdateien in System- und Projektbereichen, verwalten Sie Prüfstatus und Berechtigungen, arbeiten Sie mit Agenten zusammen und nutzen Sie HTML-Vorschauen.
---

In der **Knowledge Base** (Wissensdatenbank) pflegt Ihr Team gemeinsame Geschäftsregeln, Produktspezifikationen, Richtlinien und Referenzdateien, damit sowohl Teammitglieder als auch Agenten bei Planung, Entwicklung und Abnahme auf derselben verbindlichen Informationsbasis arbeiten. Im Unterschied zum [Projektgedächtnis](project-memory.md) – das technischen Kontext automatisch direkt im jeweiligen Code-Repository ansammelt – ist die Wissensdatenbank auf langfristige redaktionelle Pflege, strukturierte Navigation und feingranulare Zugriffskontrolle ausgelegt.

## Dokumente in der Wissensdatenbank pflegen

Die Wissensdatenbank gliedert sich in zwei Arten von Bereichen:

| Bereich | Zweck | Gepflegt von |
| --- | --- | --- |
| Systemwissen | Unternehmensweite Richtlinien, Glossare und projektübergreifendes Hintergrundwissen | Administratoren |
| Projektwissen | Anforderungen, Geschäftsregeln, Entwürfe und Anhänge für ein konkretes Projekt | Projektleitungen und berechtigte Mitglieder |

Unter **Develop › Knowledge Base** in der Seitenleiste durchsuchen Sie alle Bereiche, auf die Sie Zugriff haben; im Tab **Knowledge** eines Projekts konzentrieren Sie sich gezielt auf dieses Projekt. Entwicklungsaufgaben können sowohl das Wissen des aktuellen Projekts als auch sämtliches Systemwissen heranziehen, für das der Auslöser Leserechte besitzt. Drücken Sie <kbd>⌘K</kbd> (<kbd>Strg</kbd>+<kbd>K</kbd> unter Windows und Linux), um Dokumenttitel und extrahierten Text bereichsübergreifend zu durchsuchen.

![Fachdokumentation und Referenzdateien in der Wissensdatenbank des Projekts organisieren](https://static-docs.nocobase.com/studio-en-knowledge-20261111-normal-2x.webp)

So fügen Sie Inhalte hinzu oder laden Dateien hoch:

1. Wählen Sie den Zielbereich oder -ordner (Ordner lassen sich bis zu vier Ebenen tief verschachteln).
2. Erstellen Sie einen neuen Markdown-Artikel oder laden Sie eine bestehende Datei hoch.
3. Speichern Sie den Eintrag, prüfen Sie die gerenderte Darstellung sowie den extrahierten Text und setzen Sie den Prüfstatus nach der Freigabe.

Studio extrahiert automatisch Text aus PDF-, Word-, Excel-, PowerPoint-, CSV-, Klartext-, Markdown- und JSON-Dateien für die Volltextsuche und den Zugriff durch Agenten. Bilder werden nicht per OCR verarbeitet, die Originaldateien bleiben jedoch herunterladbar. Beim Lesen eines Markdown-Artikels wechseln Sie über **Preview** in die Vollbildansicht. Öffnen Sie eine Datei über einen Zitatlink eines Agenten, hebt die Ansicht **Extracted text** die zitierten Zeilen direkt hervor, sodass Sie die Quelle sofort verifizieren können.

## Prüfstatus

Jeder Artikel und jede hochgeladene Datei trägt einen Prüfstatus, damit Teammitglieder und Agenten freigegebene Regeln zuverlässig von ungeprüften Entwürfen unterscheiden können:

- **Verified**: Vom Team geprüft und als verbindliche Referenz für Entwicklung und Abnahme bestätigt.
- **Unverified**: Neu hochgeladenes oder bearbeitetes Material, das noch nicht geprüft wurde – kontrollieren Sie die Richtigkeit, bevor Sie sich darauf stützen.

Jedes Speichern erzeugt eine neue Version in der Dokumenthistorie, sodass Änderungen lückenlos nachvollziehbar bleiben. Veraltete Dokumente lassen sich über **Archived** archivieren, um sie aus Suchergebnissen und Agentenabfragen auszuschließen, und bei Bedarf jederzeit wiederherstellen.

## Zugriffskontrolle

Berechtigungen lassen sich unabhängig für Bereiche, Ordner, Artikel und Dateien festlegen (standardmäßig werden sie vom übergeordneten Element geerbt) und einzelnen Mitgliedern, Rollen oder Projektmitgliedern zuweisen:

- **View**: Dokumente lesen und herunterladen. Studio verwendet keine Freigabe-Warteschlange für Änderungsvorschläge – entdeckt ein Mitglied mit Leserecht veraltete Angaben, kann es in einem Aufgabenkommentar eine Aktualisierung anregen.
- **Edit**: Dokumente direkt erstellen, bearbeiten und aktualisieren.
- **Manage**: Zugriffsberechtigungen ändern sowie Einträge archivieren oder wiederherstellen.

## Lese- und Schreibzugriff von Agenten

Agenten handeln strikt innerhalb der Berechtigungen der Person, die die Aufgabe oder Sitzung gestartet hat. Besitzt der Auslöser Lese-, Bearbeitungs- oder Verwaltungsrechte in einem Bereich, kann der Agent in dessen Auftrag Einträge in der Wissensdatenbank suchen, lesen, entwerfen, aktualisieren und strukturieren – archivieren darf ein Agent Einträge jedoch niemals anstelle eines Menschen.

```prompt
Fasse die soeben in dieser Aufgabe bestätigten „Freigaberegeln für Bestellungen bei Lieferanten der Stufe C“ als Dokument zusammen und speichere es im Ordner „Einkaufsrichtlinien“ der Projekt-Wissensdatenbank.
```

## Aufgabenanhänge in die Wissensdatenbank übernehmen

Lädt jemand wiederverwendbares Referenzmaterial in einer Aufgabe oder Sitzung hoch – etwa ein Bewertungsschema, eine API-Spezifikation oder ein Ablaufdiagramm –, kann ein Agent mit `nb-studio kb offer` eine Vorschlagskarte **Save to Knowledge Base** einblenden. Besitzt der Hochladende oder der Aufgabenverantwortliche Bearbeitungsrechte im Zielbereich, lässt sich der Zielbereich samt Ordner direkt in der Karte auswählen und die Datei mit einem Klick übernehmen. Dateien, die nur für eine einzelne Aufgabe benötigt werden, bleiben einfach an der Aufgabe hängen.

## HTML-Dateien in der Vorschau anzeigen

`.html`- und `.htm`-Dateien, die in der Wissensdatenbank, in Aufgaben oder in Sitzungen hochgeladen wurden, erlauben den Wechsel zwischen **Rendered page** und **Source**. Über den kopierten Vorschaulink teilen Sie die Ansicht mit Teamkollegen; öffnen können sie nur Mitglieder mit Leserecht auf die zugrunde liegende Datei.

Aus Sicherheitsgründen rendern HTML-Vorschauen standardmäßig statische Seiten ohne Skriptausführung. Um Skripte in Vorschauen zuzulassen (etwa für interaktive HTML-Prototypen), bitten Sie einen Administrator, `studio.htmlPreview.origin` auf einer eigenen Domain getrennt von der Haupt-Origin von Studio zu konfigurieren – siehe [Konfigurationsreferenz](../reference/config.md#html-file-previews).
