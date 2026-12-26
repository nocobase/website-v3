---
title: "Ticketregeln"
description: "Legen Sie fest, wann ein Ticket, das auf den Kunden wartet, automatisch geschlossen wird und wie lange ein abgeschlossenes Ticket wieder geöffnet werden kann."
---

Zwei Vorgänge laufen bei Tickets automatisch ab: Wartet ein Ticket zu lange auf die Rückmeldung der Kundin oder des Kunden, wird es geschlossen; antwortet die Kundin oder der Kunde rechtzeitig auf ein abgeschlossenes Ticket, wird es wieder geöffnet. Die Anzahl der Tage für beide Fälle legen Sie unter **System settings › Ticket rules** fest. Standardmäßig können nur Supervisoren diese Seite öffnen.

![Die Seite „Ticket rules“ mit den Einstellungen für das Warten auf den Kunden und das Wiederöffnen](https://static-docs.nocobase.com/v3/apps/support/ticket-rules.webp)

## Warten auf den Kunden

Verbleibt ein Ticket im Status **Waiting on customer**, erinnert NocoSupport zunächst die zuständige Person und schließt das Ticket anschließend:

| Einstellung | Funktion | Bereich | Standard |
| --- | --- | --- | --- |
| **Enabled** | Aktiviert oder deaktiviert Erinnerung und automatisches Schließen gemeinsam | | Ein |
| **Remind the owner after** | Benachrichtigt die für das Ticket zuständige Person (**Customer has not replied**) | 1 bis 60 Tage | 3 Tage |
| **Close after** | Schließt das Ticket; muss mehr Tage betragen als die Erinnerung | 2 bis 90 Tage | 7 Tage |

Gezählt werden Kalendertage ab dem Zeitpunkt, zu dem das Ticket auf den Kunden wartet. Jeder Statuswechsel setzt die Zählung zurück.

## Wiederöffnen

**Days after a ticket ends that it can be reopened** liegt zwischen 1 und 90 Tagen, standardmäßig bei 7 Tagen. Innerhalb dieses Zeitraums öffnet eine Kundenantwort auf ein gelöstes Ticket dieses erneut.

Nach Ablauf dieser Frist öffnet eine neue Nachricht das Ticket nicht mehr. Eine E-Mail landet beispielsweise bei den [wartenden E-Mails](mail.md#waiting-mail), wo eine Support-Mitarbeiterin oder ein Support-Mitarbeiter sie dem ursprünglichen Ticket zuordnet oder ein neues Ticket erstellt.

## Wann eine Änderung wirksam wird

Eine Änderung gilt ausschließlich für Tickets, die nach dem Speichern erstellt werden. Bestehende Tickets behalten die Fristen bei, die bei ihrer Erstellung galten.
