---
title: "Tickets und Status"
description: "Die Ticket-Ansichten, Filter und Sortieroptionen von NocoSupport, die fünf Ticket-Status und ihre Übergänge sowie Priorität, Kanal und automatische Zuweisung."
---

Tickets stehen im Mittelpunkt von NocoSupport: Jede Anfrage eines Kunden über einen beliebigen Kanal wird zu einem Ticket, und alles Weitere – Nachrichten, Notizen, Aufgaben und Freigaben – hängt an diesem Ticket. Wie Sie ein Ticket bearbeiten, erfahren Sie unter [Ein Ticket bearbeiten](ticket-page.md).

![Die Ticketliste mit einem rechts geöffneten Ticket, dessen Zeitleiste Triage-Änderungen, eine Recherche-Notiz und die Zusammenfassung zeigt](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

## Ticket-Ansichten

In der Seitenleiste gibt es unter der Gruppe **Support** zwei Ticketlisten:

- **My tickets**: Tickets, die Ihnen zugewiesen sind oder an denen Sie mitwirken. Die Spalte **My role** zeigt **Owner** oder **Participant** an. Sie können zwischen **Not done**, **Done** und **All** wechseln.
- **All tickets**: lässt sich aufklappen zu **Unassigned** und **Awaiting reply**; zu **Breached** und **At risk** unter **SLA risk**; sowie zu **Open**, **Waiting on customer**, **Postponed**, **Resolved** und **Closed** unter **Status** (standardmäßig eingeklappt). Der Ansichts-Umschalter über der Liste bietet ebenfalls **Not done**, **My tickets** und **All tickets**.

**Tags** am unteren Ende der Seitenleiste listet Tickets nach Tags auf und ist standardmäßig eingeklappt.

Sie können die Liste per Stichwort durchsuchen und nach **Status**, **Priority**, **Owner**, **Company**, **Service**, **Tags**, **Channel** und **Created** filtern. Als Sortieroptionen stehen **Needs attention first**, **Recently updated**, **Newest first**, **Highest priority first** und **SLA due soonest** zur Verfügung.

Jede Zeile zeigt Ticketnummer, Titel, Kunde, SLA und Verantwortlichen. Tickets, bei denen der Kunde auf Ihre Antwort wartet, tragen die Markierung **Awaiting reply**; ebenso werden Tickets mit einer offenen verknüpften Aufgabe oder Freigabe markiert. Beim SLA wird jeweils nur die größte Zeiteinheit angezeigt, etwa „9 days overdue“.

> [!NOTE]
> Wenn Sie nach einer Nummer suchen, erscheint das Ticket mit genau dieser Nummer ganz oben. Außerdem können Sie Tickets von jeder Seite aus direkt mit ⌘K (Strg+K unter Windows) suchen.

<span id="statuses"></span>
## Status

Ein Ticket hat fünf fest vorgegebene Status:

| Status | Bedeutung | Anzeige für den Kunden im Portal |
| --- | --- | --- |
| **Open** | Das Support-Team ist am Zug | In progress |
| **Waiting on customer** | Wartet auf eine Antwort oder Rückmeldung des Kunden; wechselt automatisch zurück auf Open, sobald der Kunde antwortet | Waiting for you |
| **Postponed** | Vorübergehend zurückgestellt; wechselt zum Zeitpunkt **Postpone until** automatisch zurück auf Open | In progress |
| **Resolved** | Das Problem ist gelöst; eine Kundenantwort innerhalb der Wiedereröffnungsfrist öffnet das Ticket erneut | Resolved |
| **Closed** | Das Ticket ist abgeschlossen und wird nicht wieder geöffnet | Closed |

Um ein Ticket zurückzustellen, wählen Sie den Zeitpunkt unter **Postpone until**. Optional können Sie einen **Reason** angeben, der nur für Ihr Team sichtbar ist.

Statusänderungen erfolgen vor allem durch diese Aktionen:

- Beim Antworten wählen Sie **Reply & Waiting on customer**, **Reply & resolve** oder **Reply & close**, um Antwort und Statuswechsel in einem Schritt auszuführen.
- Antwortet der Kunde, während das Ticket auf ihn wartet, wechselt es automatisch zurück auf Open.
- Der Kunde klickt im Portal auf **Mark as resolved**.
- Geht bei einem gelösten Ticket innerhalb der Wiedereröffnungsfrist eine Kundenantwort ein, öffnet sich das Ticket automatisch erneut.
- Wartet ein Ticket zu lange auf den Kunden, erinnert das System zunächst den Verantwortlichen und schließt das Ticket anschließend automatisch.

Die Wiedereröffnungsfrist sowie die Tage bis zur Erinnerung und zur automatischen Schließung legen Sie unter [Ticket-Regeln](ticket-rules.md) fest. Standardmäßig betragen sie 7, 3 und 7 Tage.

<span id="priority"></span>
## Priorität

Die Priorität ist **Urgent**, **High**, **Normal** oder **Low** und standardmäßig auf Normal eingestellt. Sie bestimmt, welche Zielzeiten des gebuchten Services für das SLA des Tickets gelten; siehe [Services und SLA](services-and-sla.md).

Wenn Kunden ein Ticket im Portal einreichen (oder über die API anlegen), können sie einen **Impact** wählen: **Only me**, **Some of my colleagues**, **Our business has stopped** oder **Not sure**. Das System ermittelt daraus die anfängliche Priorität anhand der Zuordnung unter **Priority by impact**. Standardmäßig entsprechen Only me und Not sure der Priorität Normal, Some of my colleagues entspricht High und Our business has stopped entspricht Urgent. Die [Ticket-Triage](triage-and-grouping.md) kann die Priorität im Anschluss erhöhen, senkt sie aber niemals unter den Wert, der sich aus dem vom Kunden gewählten Impact ergibt.

## Kanal

Jedes Ticket speichert seinen **Channel**: **Entered by staff**, **Customer portal**, **Email**, **Web form**, **Discord**, **Slack**, **Microsoft Teams**, **WhatsApp**, **Lark / Feishu**, **WeChat** oder **API**. Antworten gehen über denselben Kanal zurück, über den das Ticket eingegangen ist; siehe [Kanäle und Gruppenzuordnung](channels.md).

Nur manuell von Mitarbeitenden angelegte Tickets ohne Freigaben können gelöscht werden, und standardmäßig dürfen nur Supervisors Tickets löschen. Werden andere Tickets nicht mehr benötigt, setzen Sie sie auf Closed.

## Verantwortliche und Beteiligte

- **Verantwortlicher (Owner)**: die Person, die für das Ticket zuständig ist. Hat ein Ticket noch keinen Verantwortlichen, kann jeder Support-Mitarbeitende auf **Claim** klicken. Supervisors können Tickets anderen Personen zuweisen.
- **Beteiligte (Participants)**: Personen, die gemeinsam an dem Ticket arbeiten. Wenn Sie auf ein Ticket antworten oder eine Notiz schreiben, das jemand anderem gehört, werden Sie automatisch als Beteiligter eingetragen; Beteiligte lassen sich außerdem manuell hinzufügen oder entfernen. Wer die Verantwortung übernimmt, wird aus der Liste der Beteiligten entfernt.

Support-Mitarbeitende können jedes Ticket bearbeiten – nicht nur ihre eigenen.

## Automatische Zuweisung

Ein Ticket, das ohne Verantwortlichen entsteht, wird über **System settings › Assignment rules** automatisch zugewiesen: Aktivierte Regeln werden der Reihe nach geprüft, und die erste passende Regel bestimmt, wer das Ticket erhält.

- **Bedingungen**: Service, Tag, Kanal, Priorität sowie der Zeitraum, in dem die Regel gilt (Wochentage und Uhrzeiten, auch über Mitternacht hinweg).
- **Methode**: eine einzelne Person, reihum innerhalb einer Gruppe oder die Person mit den wenigsten offenen Tickets.

Der Schalter **Auto-assignment** auf der Seite deaktiviert die automatische Zuweisung insgesamt; standardmäßig ist sie eingeschaltet. Siehe [Geschäftskonfiguration](settings.md#assignment-rules).
