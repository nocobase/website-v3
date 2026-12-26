---
title: "Services und SLA"
description: "Legen Sie im Servicekatalog von NocoSupport die Arbeitszeiten sowie die Zielzeiten für Erstreaktion, Folgereaktion und Lösung je Priorität fest und erfahren Sie, wie Fristen berechnet und Erinnerungen ausgelöst werden."
---

Die Fristen in NocoSupport richten sich nach den Services, die Ihre Kunden gebucht haben. Im Servicekatalog sind die Arbeitszeiten und Zielzeiten jedes Services hinterlegt; welcher Service von einer Firma gebucht wurde und in welchem Zeitraum er gilt, wird an der [Firma](customers.md#services-a-company-buys) gepflegt. Aus beiden Angaben ergeben sich die Fälligkeiten jedes Tickets.

## Servicekatalog

Verwalten Sie Services unter **System settings › Service catalog**. Jeder Service verfügt über folgende Einstellungen:

| Einstellung | Beschreibung |
| --- | --- |
| **Name**, **Description** | Name und Beschreibung des Services. Kunden sehen ihre eigenen Services auf der Startseite des Kundenportals |
| **Enabled** | Ein deaktivierter Service kann keiner Firma mehr zugewiesen werden |
| **Default** | Hat ein Kunde keinen aktiven Service, gilt für das Ticket der Standard-Service. Es muss genau ein Standard-Service festgelegt sein |
| **Working hours** | **24×7** oder benutzerdefinierte Arbeitstage, Start- und Endzeiten sowie eine Zeitzone. Zielzeiten zählen ausschließlich während der Arbeitszeiten |
| **Targets** | Jede Priorität hat drei Zielwerte: **First response**, **Next response** und **Resolution** in Minuten, Stunden oder Tagen. Bleibt ein Feld leer, wird dieses Ziel nicht verfolgt |
| **At risk** | Sinkt die verbleibende Zeit unter diesen Schwellenwert, wird das Ticket als gefährdet markiert |

Eine neue Installation enthält zunächst keine Services; der erste von Ihnen angelegte Service wird automatisch zum Standard-Service. Legen Sie Services passend zu Ihrem Angebot an, zum Beispiel:

| Service | Arbeitszeiten | Zielzeiten für dringende Tickets (Erstreaktion / Folgereaktion / Lösung) |
| --- | --- | --- |
| **Standard-Support** (Standard) | Montag bis Freitag, 9:00–18:00 | 1 Stunde / 2 Stunden / 1 Arbeitstag |
| **Premium-Support** | 24×7 | 30 Minuten / 1 Stunde / 4 Stunden |

Änderungen an den Zielzeiten wirken sich nur auf danach erstellte Tickets aus; Änderungen an **At risk** gelten sofort für alle noch nicht abgeschlossenen Tickets.

![Der Servicekatalog mit drei Services, ihren jeweiligen Arbeitszeiten und der Anzahl der Firmen, die sie nutzen](https://static-docs.nocobase.com/v3/apps/support/services.webp)

## Die drei Zielzeiten

- **First response**: von der Erstellung des Tickets bis zur ersten Antwort Ihres Teams an den Kunden.
- **Next response**: von jeder Kundenantwort bis zur nächsten Antwort Ihres Teams.
- **Resolution**: von der Erstellung des Tickets bis zu seiner Lösung oder Schließung.

Die beiden Reaktionsziele laufen weiter, während das Ticket pausiert (auf den Kunden wartend oder zurückgestellt), und stoppen erst, wenn das Ticket beendet ist. Das Lösungsziel läuft nur, solange das Ticket nicht abgeschlossen ist, und friert ein, solange das Ticket pausiert oder beendet ist. Auch die Lösungszeit in den Berichten rechnet die Zeit heraus, in der auf den Kunden gewartet wurde.

## Wo das SLA angezeigt wird

- **Ticketliste**: Jede Zeile zeigt für das als Nächstes fällige Ziel die verbleibende Zeit bzw. die Überschreitung – jeweils nur in der größten Zeiteinheit. Unter **All tickets › SLA risk** in der Seitenleiste listen **Breached** und **At risk** die betroffenen Tickets auf.
- **Ticketseite**: Im rechten Bereich zeigt das SLA für jedes Ziel den Status – **On track**, **At risk**, **Breached** oder **Not tracked** – sowie an, ob das Ziel eingehalten oder verfehlt wurde.
- **Kundenlisten**: Die Anzahl offener Tickets einer Firma oder eines Kontakts ist nach dem kritischsten Ticket eingefärbt.
- **Insights**: Die Berichte enthalten die SLA-Erfüllungsquote sowie alle Tickets mit überschrittenem SLA; siehe [Insights](insights.md).

## Erinnerungen

Ist ein Ticket gefährdet oder überfällig, benachrichtigt das System den Verantwortlichen (**SLA due soon**, **SLA overdue**). Überfällige Tickets können zudem automatisch in die Chatgruppe Ihres Teams gesendet werden; siehe [Ticket push](ticket-push.md).

Für Tickets, die zu lange auf eine Rückmeldung des Kunden warten, gibt es eine eigene Erinnerung: Bleibt ein Ticket länger als die festgelegte Anzahl an Tagen im Status Waiting on customer, wird der Verantwortliche erinnert, und einige Tage später wird das Ticket automatisch geschlossen; siehe [Ticket-Regeln](ticket-rules.md).
