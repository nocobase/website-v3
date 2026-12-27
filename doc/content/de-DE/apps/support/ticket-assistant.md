---
title: "Ticket-Assistent"
description: "Stellen Sie dem Ticket-Assistenten direkt im NocoSupport-Ticket Fragen: Er durchsucht die Wissensdatenbank, andere Tickets derselben Firma und GitHub, verfasst interne Notizen und vergibt Tags in Ihrem Namen und entwirft Aufgaben oder Issues."
---

Der **Ticket assistant** ist Ihr direkter Chat mit dem Agenten innerhalb eines Tickets. Klicken Sie neben dem Antwortfeld auf **Ticket assistant** und geben Sie Ihre Frage ein, zum Beispiel:

- Hatte diese Firma früher schon einmal ein ähnliches Problem?
- Fasse unsere bisherigen Erkenntnisse als Notiz zusammen.
- Hilf mir, ein GitHub-Issue zu diesem Fehler zu entwerfen.

![Der geöffnete Ticket-Assistent in einem Ticket mit vorgeschlagenen Fragen](https://static-docs.nocobase.com/v3/apps/support/ticket-assistant.webp)

## Fähigkeiten im Überblick

| Fähigkeit | Beschreibung |
| --- | --- |
| Aktuelles Ticket einsehen | Liest Inhalt, Zeitleiste und Zusammenfassung des Tickets |
| Tickets dieser Firma prüfen | Findet frühere Tickets derselben Firma |
| Wissensdatenbank durchsuchen | Sucht und liest Artikel aus der Wissensdatenbank |
| GitHub lesen | Durchsucht und liest in den [Repositories, die der Agent lesen darf](investigation.md#github), Issues, Releases seit einer bestimmten Version sowie Quellcode |
| Interne Notizen schreiben, Tags hinzufügen | Verfasst in Ihrem Namen eine interne Notiz oder versieht das Ticket mit Tags |
| Aufgaben oder Issues entwerfen | Entwirft eine Aufgabe oder ein Issue auf einer angebundenen Plattform |

Unter jeder Antwort führt der Assistent auf, welche Schritte er ausgeführt hat, zum Beispiel „Looked at this company's tickets“ oder „Wrote an internal note“. Änderungen, die der Ticket-Assistent vornimmt, werden auf der Zeitleiste mit „(by the ticket assistant)“ gekennzeichnet.

Der Ticket-Assistent antwortet niemals direkt der Kundschaft und ändert weder den Status noch die zuständige Person eines Tickets.

## Aufgaben oder Issues entwerfen

Eine vom Ticket-Assistenten entworfene Aufgabe oder ein Issue wird nicht automatisch angelegt: Unter der Antwort erscheint die Schaltfläche **Open New task** (bzw. die entsprechende Schaltfläche für ein neues Issue auf der jeweiligen Plattform). Mit einem Klick wird der Entwurf in den Erstellungsdialog übernommen, wo Sie ihn prüfen, anpassen und anschließend anlegen können. Der Entwurf nennt niemals, um welche Kundschaft es sich handelt; übermittelt werden ausschließlich der von Ihnen bestätigte Titel und die Beschreibung – siehe [Was nach außen gesendet wird](tasks-and-approvals.md#what-is-sent-out).

Diese Funktion steht nur Personen zur Verfügung, die das Ticket bearbeiten und Aufgaben erstellen dürfen.

## Unterhaltungen

Jede Person kann in jedem Ticket mehrere Unterhaltungen führen: Klicken Sie auf **New conversation**, um eine neue zu beginnen, und rufen Sie frühere Gespräche über **All conversations** auf. Ihre Unterhaltungen sind nur für Sie sichtbar. Während der Assistent antwortet, können Sie den Vorgang über **Stop** abbrechen.

Geben Sie im Eingabefeld `/` ein, um einen Skill direkt auszuwählen – zum Beispiel `/ticket-investigation` für eine erneute Untersuchung, `/ticket-brief` für eine Zusammenfassung des aktuellen Stands oder `/reply-draft` für einen Antwortentwurf.

Der Ticket-Assistent hat auf der [Agenten-Seite](agents.md#capabilities) einen eigenen Schalter; ist er deaktiviert, erscheint der Zugang nicht mehr in den Tickets.
