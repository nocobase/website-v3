---
title: "Ticket-Untersuchung"
description: "Die Ticket-Untersuchung von NocoSupport recherchiert relevante Informationen, noch bevor Support-Mitarbeitende das Ticket öffnen, und schreibt eine interne Notiz mit Quellenangaben – inklusive GitHub-Suche bei Bugs."
---

Sobald ein neues Ticket eingegangen ist und die Triage sowie die Suche nach demselben Problem abgeschlossen sind, **untersucht der Agent das Ticket**: Er wertet das relevante Material aus und erstellt eine interne Notiz. Wenn ein Mitglied des Support-Teams das Ticket öffnet, liegt das Untersuchungsergebnis häufig bereits vor.

## Welche Quellen geprüft werden

| Quelle | Beschreibung |
| --- | --- |
| Dieses Ticket | Titel, Beschreibung und spätere Nachrichten der Kundin oder des Kunden |
| Weitere Tickets derselben Firma | Andere Tickets derselben Firma aus den letzten 7 Tagen |
| Ähnliche Tickets | Tickets, die durch [Find the same problem](triage-and-grouping.md#find-the-same-problem) gruppiert wurden, sowie die damit verknüpften Aufgaben |
| Wissensdatenbank | Artikel der Wissensdatenbank und externe Dokumente |
| Verknüpfte Aufgaben und externe Issues | Mit diesem Ticket verknüpfte Aufgaben sowie die dort verfolgten Einträge aus GitHub, Linear, Jira und NocoBase Studio |
| GitHub | Wenn der Agent das Problem als Bug einstuft: Issues und Pull Requests, Releases sowie Code in den zum Lesen freigegebenen Repositories |

Für jede Quelle, die nicht geprüft wurde, vermerkt die Notiz den Grund – etwa dass GitHub nicht verbunden ist.

## Die Untersuchungsnotiz

Das Ergebnis ist eine **interne Notiz** auf der Zeitleiste des Tickets, die für Kundinnen und Kunden nicht sichtbar ist. Die Notiz gliedert sich in vier Abschnitte:

- **Conclusion and status**: wahrscheinliche Ursache und aktueller Stand des Problems.
- **What has been done**: welche Quellen geprüft wurden.
- **Related information**: gefundene Tickets, Artikel, Issues, Releases und Code-Stellen – jeweils mit Quellenangabe zum direkten Nachprüfen. Schlussfolgerungen, die ausschließlich aus dem Code abgeleitet wurden, sind gesondert gekennzeichnet und gelten nicht als bestätigte Fakten.
- **Suggested next steps**: empfohlene nächste Schritte für das Support-Team sowie Hinweise darauf, was vermieden werden sollte.

Die Untersuchung erstellt ausschließlich diese Notiz: Sie ändert das Ticket nicht und antwortet nicht an Kundinnen und Kunden. Um die Untersuchung erneut auszuführen, klicken Sie auf das Symbol **Investigation** neben dem Titel der Zusammenfassung.

![Eine vom Agenten erstellte Untersuchungsnotiz auf der Zeitleiste eines Tickets mit Schlussfolgerung, Status und durchgeführten Schritten](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

<span id="github"></span>
## GitHub

Damit die Untersuchung auf GitHub zugreifen kann, sind zwei Schritte erforderlich:

1. Verbinden Sie GitHub unter **System settings › Connections**; siehe [Externe Issues verfolgen](tasks-and-approvals.md#connect-a-platform).
2. Legen Sie in der GitHub-Verbindung unter **Agent reading** die **Repositories the agent may read** fest (bis zu 10 Repositories). Das Token benötigt Lesezugriff auf Issues und Pull Requests; um auch Code und Releases zu lesen, ist zusätzlich Lesezugriff auf Contents erforderlich.

Der Agent liest ausschließlich die freigegebenen Repositories und sendet dabei nur die Suchbegriffe, die das Modell aus dem Ticket ableitet. Er übermittelt niemals Ticketinhalte an GitHub und nimmt dort keinerlei Schreibvorgänge vor. Der [Ticket-Assistent](ticket-assistant.md) nutzt für GitHub dieselbe Verbindung.

## Schalter und Verbrauch

Die Ticket-Untersuchung hat auf der [Agent-Seite](agents.md#capabilities) einen eigenen Schalter. Sie ruft das Modell einmal pro neuem Ticket auf und liest während der Recherche mehrfach aus der Wissensdatenbank und aus GitHub, weshalb sie zu den verbrauchsintensiveren Fähigkeiten des Agenten zählt. Der Verbrauch wird unter **System settings › AI › Usage** protokolliert.
