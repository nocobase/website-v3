---
title: "Übersetzung"
description: "NocoSupport übersetzt Kundennachrichten in Ihre Sprache und Ihre Antworten in die Sprache der Kundschaft, erkennt die verwendete Kundensprache automatisch und verfasst Eingangsbestätigungen, Entwürfe sowie automatische Antworten in der jeweiligen Kundensprache."
---

In NocoSupport kann Ihre Kundschaft in jeder beliebigen Sprache schreiben. Mit **Translation** arbeitet Ihr Team in der eigenen Sprache, während Kundinnen und Kunden Antworten in ihrer Sprache erhalten. Für die Übersetzung müssen der Agent sowie diese Fähigkeit aktiviert sein; siehe [Die Agenten-Seite](agents.md#capabilities).

## Kundennachrichten lesen

Klicken Sie neben einer Kundennachricht oder dem Tickettitel auf das Übersetzungssymbol, um den Text in Ihre Oberflächensprache zu übersetzen; die Übersetzung erscheint direkt unter dem Original. Über **Choose a language to translate into** können Sie auch eine andere Zielsprache wählen. Das Original bleibt stets unverändert, und über **Hide translation** blenden Sie die Übersetzung jederzeit wieder aus. Ist eine Nachricht bereits in Ihrer Sprache verfasst, erhalten Sie den Hinweis, dass nichts übersetzt werden muss.

Texte des Agenten – etwa Zusammenfassungen, Entwürfe, automatische Antworten und Beschreibungen von Gruppen ähnlicher Tickets – lassen sich auf dieselbe Weise übersetzen.

## In der Sprache der Kundschaft antworten

Verwendet eine Kundin oder ein Kunde eine andere Sprache, kann das Antwortfeld Ihren Text in die Kundensprache übersetzen. Nach der Übersetzung erscheint der Hinweis „Translated into …: check it before sending“, sodass Sie den Text vor dem Absenden prüfen können.

Die Kundschaft erhält ausschließlich die übersetzte Antwort. Auf der Zeitleiste bleibt Ihr ursprünglicher Text gespeichert und ist nur für Ihr Team sichtbar.

## Sprache der Kundschaft

Jedes Ticket speichert die **Customer's language**, die aus einer von drei Quellen stammt:

- **From the customer's messages**: automatisch aus den Nachrichten der Kundschaft erkannt;
- **Asked for by the customer**: die Kundschaft hat ausdrücklich um Antworten in einer bestimmten Sprache gebeten;
- **Chosen by a colleague**: von einem Mitglied des Support-Teams manuell festgelegt.

Die Kundensprache bestimmt, in welche Sprache Ihre Antworten übersetzt werden und in welcher Sprache [Eingangsbestätigungen](settings.md#acknowledgements), [Antwortentwürfe](summary-and-drafts.md#draft-a-reply) und [automatische Antworten](auto-reply.md) verfasst werden.

<span id="the-language-of-acknowledgements"></span>
## Die Sprache von Eingangsbestätigungen

Die Eingangsbestätigung für neue Tickets ist in 12 Sprachen voreingestellt und wird in der jeweiligen Kundensprache versendet. Bei Eingangsbestätigungen per E-Mail und Webformular ermittelt das System die Kundensprache zunächst lokal. Gelingt dies nicht und ist die Übersetzung aktiviert, übernimmt der Agent die Spracherkennung; lässt sich die Sprache auch dann nicht bestimmen oder hat die Kundschaft keinen eigenen Text verfasst, wird die Fassung in der Arbeitssprache des Agenten verwendet. Bei Eingangsbestätigungen über Chat-Kanäle wird die englische Fassung genutzt, wenn sich die Sprache nicht erkennen lässt. Siehe [Eingangsbestätigungen](settings.md#acknowledgements).

## Interne Texte für das Team

Zusammenfassungen, Triage-Begründungen, Untersuchungsnotizen und wöchentliche Auswertungen, die für Ihr Team bestimmt sind, werden unabhängig von der Kundensprache stets in der **Agent working language** verfasst, die auf der Agenten-Seite eingestellt ist.
