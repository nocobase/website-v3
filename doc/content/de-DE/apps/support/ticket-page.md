---
title: "Ein Ticket bearbeiten"
description: "Lesen Sie auf einer NocoSupport-Ticketseite die Zeitleiste, antworten Sie dem Kunden, schreiben Sie interne Notizen, nutzen Sie Zusammenfassung und ähnliche Tickets und führen Sie Tickets zusammen."
---

Wenn Sie ein Ticket öffnen, befindet sich links die Ticketliste, in der Mitte die Zeitleiste mit dem Antwortfeld und rechts die Eigenschaften sowie die zugehörigen Elemente des Tickets. In einem schmalen Fenster ist der rechte Bereich eingeklappt; klicken Sie oben in der Leiste auf **Details**, um ihn einzublenden.

![Ein Ticket: Zeitleiste und Zusammenfassung in der Mitte sowie Eigenschaften, Kunde, ähnliche Tickets und SLA rechts](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

## Zeitleiste

Die Zeitleiste zeigt chronologisch alles an, was zu diesem Ticket passiert ist: Kundennachrichten, Antworten Ihres Teams, interne Notizen sowie Aktivitäten (wie Statusänderungen, ein neuer Verantwortlicher oder eine verknüpfte Aufgabe). Wählen Sie **Only messages with the customer**, um ausschließlich die Nachrichten des Kunden und Ihre Antworten anzuzeigen. Zu jeder Nachricht können Sie einen Link kopieren und an Kollegen senden, damit diese direkt dorthin springen können.

Interne Notizen sind nur für Ihr Team sichtbar. Nur die Person, die eine Notiz verfasst hat, kann sie bearbeiten oder löschen; eine gelöschte Notiz hinterlässt einen Hinweis in der Zeitleiste.

Schreibt ein Kunde in einer anderen Sprache, klicken Sie neben der Nachricht auf das Übersetzungssymbol, um sie in Ihre Sprache übersetzen zu lassen. Das Original bleibt dabei unverändert; siehe [Übersetzung](translation.md).

## Zusammenfassung

Wenn die [Ticket-Zusammenfassung](summary-and-drafts.md#ticket-summary) aktiviert ist, erscheint die Zusammenfassung des Tickets unten in der Zeitleiste direkt über dem Antwortfeld: Sie nennt das Anliegen des Kunden, auf wen das Ticket wartet, und schließt mit einem Satz, der mit „Next:“ beginnt und den nächsten konkreten Schritt beschreibt. Die Zusammenfassung wird bei Änderungen in der Zeitleiste automatisch neu erstellt; Sie können sie außerdem jederzeit über **Regenerate summary** aktualisieren.

## Antworten und Notizen

Das Antwortfeld bietet zwei Modi:

- **Reply**: für den Kunden sichtbar. Die Nachricht geht über denselben Kanal zurück, über den das Ticket eingegangen ist – etwa im ursprünglichen E-Mail-Verlauf oder in der jeweiligen Chatgruppe.
- **Internal note**: nur für Ihr Team sichtbar. Nutzen Sie interne Notizen, um Ihre Prüfergebnisse festzuhalten oder Kollegen um Unterstützung zu bitten.

Über die Senden-Schaltfläche können Sie einfach **Reply** wählen oder mit **Reply & Waiting on customer**, **Reply & resolve** bzw. **Reply & close** in einem Schritt antworten und den Status ändern.

Neben dem Antwortfeld stehen zwei KI-Einstiege bereit:

- **Draft a reply**: Der Agent erstellt einen Antwortentwurf auf Basis der Wissensdatenbank, interner Notizen und der Recherche-Ergebnisse. Sie können den Entwurf über **Use and send** direkt absenden, über **Edit** vor dem Versand anpassen oder über **Reject** verwerfen; siehe [Antwort entwerfen](summary-and-drafts.md#draft-a-reply).
- **Ticket assistant**: Stellen Sie dem Agenten Fragen zu diesem Ticket und lassen Sie ihn Informationen nachschlagen, Notizen verfassen oder Aufgaben entwerfen; siehe [Ticket-Assistent](ticket-assistant.md).

Wenn ein Kunde in einer anderen Sprache schreibt, kann das Antwortfeld Ihren Text in die Sprache des Kunden übersetzen. Prüfen Sie die Übersetzung vor dem Versand.

Einige Kanäle schränken den Versand ein. So erlaubt WhatsApp nach Ablauf des 24-Stunden-Fensters nur noch Vorlagennachrichten, und bei WeChat Customer Service sind 48 Stunden nach der letzten Kundennachricht keine Antworten mehr möglich. Kann eine Antwort nicht zugestellt werden, erläutert das Antwortfeld den Grund, und Sie können stattdessen eine interne Notiz schreiben oder den Kunden über einen anderen Weg kontaktieren; siehe [Chat-Plattformen](chat-platforms.md).

## Rechter Bereich

| Abschnitt | Inhalt |
| --- | --- |
| Properties | Status, Priorität, Tags, Verantwortlicher, Beteiligte, Service, SLA sowie Tickets, die in dieses Ticket zusammengeführt wurden |
| Customer | Firma, Kontakt und der für dieses Ticket genutzte Service. Klicken Sie auf **Choose service**, um einen anderen Service zu wählen; ist der Service abgelaufen, richtet sich das SLA weiterhin nach ihm |
| Similar tickets | **The tickets that report it** und **Possibly related**-Tickets, die von [Dasselbe Problem finden](triage-and-grouping.md#find-the-same-problem) erkannt wurden |
| Tasks | Verknüpfte Aufgaben und externe Issues: Erstellen Sie eine Aufgabe, verknüpfen Sie eine bestehende Aufgabe oder fügen Sie über **From an integration** einen Eintrag aus GitHub, Linear, Jira oder NocoBase Studio hinzu; siehe [Aufgaben und externe Issues](tasks-and-approvals.md) |
| Approvals | Die Freigaben zu diesem Ticket. Sie können eine **New approval** anlegen, beispielsweise für eine Rückerstattung oder eine Serviceverlängerung; siehe [Freigaben](approvals.md) |

Das SLA zeigt an, wie viel Zeit verbleibt oder wie lange eine Frist überschritten ist, und ob Erstreaktion, Folgereaktion und Lösung jeweils eingehalten wurden; siehe [Services und SLA](services-and-sla.md).

<span id="merge-tickets"></span>
## Tickets zusammenführen

Wenn derselbe Kunde zwei Tickets zum gleichen Anliegen eröffnet, können Sie eines in das andere zusammenführen: Wählen Sie im Aktionsmenü des Tickets **Merge ticket** und anschließend das Ziel-Ticket. Beide Tickets müssen zur selben Firma und zum selben Kontakt gehören.

Nach dem Zusammenführen gilt:

- Das zusammengeführte Ticket wird automatisch geschlossen und schreibgeschützt; Sie können dort nur noch Notizen hinzufügen. Die bisherigen Nachrichten bleiben darauf erhalten.
- E-Mails oder Gruppennachrichten, die der Kunde später zum ursprünglichen Ticket sendet, landen direkt im Ziel-Ticket.
- Wenn Sie im Ziel-Ticket antworten, geht die Antwort standardmäßig über den Kanal hinaus, über den der Kunde zuletzt geschrieben hat. Unter **Send to** können Sie gezielt auswählen, über den Kanal welches Tickets die Antwort gesendet wird.
- Sendet der Kunde über das Kundenportal oder die API eine Nachricht an das zusammengeführte Ticket, wird sie abgelehnt und der Kunde erhält den Hinweis, in welches Ticket es zusammengeführt wurde.

Standardmäßig dürfen sowohl Support-Mitarbeitende als auch Supervisors Tickets zusammenführen.

## Ähnliche Tickets

[Dasselbe Problem finden](triage-and-grouping.md#find-the-same-problem) gruppiert Tickets, die dasselbe Problem melden; jedes Ticket einer Gruppe erscheint bei den übrigen Tickets im rechten Bereich unter **Similar tickets**. So klären Sie die Ursache einmal und können allen betroffenen Kunden gezielt antworten.

Wurde ein Ticket fälschlicherweise zugeordnet, können Sie es als **Not the same problem** markieren oder aus der Gruppe herausnehmen. Bei Tickets unter **Possibly related** können Sie bestätigen, ob es sich um dasselbe Problem handelt. Auch die Top-Themen in [Insights](insights.md) werden anhand dieser Gruppen gezählt.
