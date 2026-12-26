---
title: "Insights"
description: "Die Seite Insights in NocoSupport: Berichte zu Ticketaufkommen, Reaktions- und Lösungszeiten sowie SLA-Einhaltungsquote, Top issues aus mehreren Tickets und wöchentlich zusammengefasste Themen."
---

**Insights** fasst die Arbeit Ihres Support-Teams und die Anliegen Ihrer Kundinnen und Kunden zusammen. Öffnen Sie **Insights** in der Seitenleiste; die Seite besteht aus drei Reitern: **Report**, **Top issues** und **Themes**. Standardmäßig können nur Supervisoren **Insights** öffnen.

## Report

Wählen Sie den Zeitraum (**Period**: die letzten 7, 30 oder 90 Tage) und die zeitliche Auflösung (**Granularity**: pro Tag oder pro Woche):

| Kennzahl | Beschreibung |
| --- | --- |
| **Open tickets** | Anzahl der noch nicht abgeschlossenen Tickets |
| **First response**, **Resolution time** | Median für die im gewählten Zeitraum erstellten Tickets; bei der Lösungszeit werden Pausenzeiten ausgeklammert, in denen auf Rückmeldung von Kundenseite gewartet wurde |
| **SLA met** | Anteil der im Zeitraum eingehaltenen SLAs sowie Anzahl der Tickets mit SLA-Verletzung |
| **Ticket volume** | Anzahl der pro Tag oder Woche erstellten, abgeschlossenen und wiedereröffneten Tickets |
| **Response and resolution times** | Entwicklung der Mediane für Erstreaktions- und Lösungszeit im Zeitverlauf |
| **When tickets come in** | Verteilung der erstellten Tickets nach Wochentag und Uhrzeit; je dunkler das Feld, desto mehr Tickets |
| **Breakdown** | Im Zeitraum erstellte Tickets aufgeschlüsselt nach Firma, Servicelevel, Tag, Kanal, Priorität oder zuständiger Person (bis zu 10 Einträge) |
| **Past SLA** | Noch offene Tickets, deren SLA überschritten ist – sortiert nach der frühesten Fälligkeit |

![Der Insights-Bericht mit Kennzahlen, Ticketaufkommen, Reaktions- und Lösungszeiten sowie Eingangszeiten der Tickets](https://static-docs.nocobase.com/v3/apps/support/insights.webp)

<span id="top-issues"></span>
## Top issues

Hier sehen Sie die zugrunde liegenden Probleme hinter den im Zeitraum erstellten Tickets: Tickets, die mit derselben Aufgabe verknüpft sind, sowie Tickets, die durch [Find the same problem](triage-and-grouping.md#find-the-same-problem) gruppiert wurden. Die Liste ist nach der Anzahl neuer Tickets im gewählten Zeitraum sortiert und zeigt jeweils an, wie viele Tickets und Firmen betroffen sind und wie viele Tickets noch nicht abgeschlossen sind.

Probleme, die nur in einem einzigen Ticket gemeldet wurden, erscheinen hier nicht.

<span id="themes"></span>
## Themes

**Weekly insights** läuft einmal pro Woche und fasst die Tickets der vergangenen Woche zusammen: das Ticketaufkommen im Vergleich zur Vorwoche, die Schwerpunktthemen der Tickets sowie Kundinnen und Kunden, die mehr als doppelt so viele Tickets wie üblich eingereicht haben. In Wochen ohne neue Tickets wird kein Bericht erstellt.

**Weekly insights** ist eine Fähigkeit des Agenten und setzt voraus, dass sowohl der Agent als auch diese Fähigkeit aktiviert sind; siehe [Die Agent-Seite](agents.md#capabilities). Die erstellten Auswertungen sind ausschließlich für Ihr Team sichtbar.
