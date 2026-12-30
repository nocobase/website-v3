---
title: Auslieferungseffizienz
metaDescription: Verfolgen Sie abgeschlossene Aufgaben, Agenten-Laufzeit, menschliche Wartezeit, Nacharbeitsquote und Warteschlangenzeiten nach Projekt, Runtime oder Person, um Engpässe bei der Auslieferung zu erkennen.
---

Das Dashboard **Delivery efficiency** (Auslieferungseffizienz) misst die gesamte Durchlaufzeit vom Start einer Aufgabe bis zur Abnahme und trennt die tatsächliche Ausführungszeit der Agenten von menschlichen Wartezeiten – so lassen sich Warteschlangen-Engpässe, hohe Nacharbeitsquoten oder Rückstände beim Review sofort erkennen.

![Vergleich täglich abgeschlossener Aufgaben mit Agenten-Laufzeit, menschlicher Wartezeit und gesamter Durchlaufzeit](https://static-docs.nocobase.com/studio-en-dashboard-20261220-f68d2cc9d2.webp)

## Auswertungsbereich filtern

Öffnen Sie in der Seitenleiste **Insights › Delivery efficiency** und kombinieren Sie Zeiträume mit Filtern:

- **Zeitraum**: Wählen Sie **Today**, **Last 7 days**, **Last 30 days** oder **Last 90 days**. Die oberen Übersichtskarten vergleichen die Werte automatisch mit dem gleich langen vorangegangenen Zeitraum.
- **Dimensionen**: Filtern Sie nach **Project**, **Runtime** oder **Person**, um einen einzelnen Produktbereich, eine Ausführungsmaschine oder ein Teammitglied gezielt zu analysieren.

## Zentrale Effizienzkennzahlen

### Obere Übersichtskarten

| Kennzahl | Definition und Berechnung |
| --- | --- |
| Abgeschlossene Aufgaben (mit Agenten-Anteil) | Anzahl der im Zeitraum abgeschlossenen Aufgaben, die weiterhin den Status **Done** haben (jede Aufgabe zählt einmal anhand ihres letzten Abschlusses); der Agenten-Anteil gibt den Prozentsatz der von Agenten abgeschlossenen Aufgaben an |
| Median der Agentenzeit | Median der aktiven Ausführungszeit von Agenten pro abgeschlossener Aufgabe; Wartezeiten in der Warteschlange und abgebrochene Läufe werden ausgeschlossen, sich überschneidende parallele Läufe zählen einfach. Dieselbe Karte zeigt außerdem **Median waiting for people** (kumulierte Zeit in **Blocked** und **In Review**) sowie **Median cycle time** (Zeit vom ersten Wechsel in **In Progress** bis zum Abschluss; Aufgaben, die ohne Start abgeschlossen wurden, werden ausgeschlossen) |
| Ø Läufe pro Aufgabe | Durchschnittliche Gesamtanzahl an Ausführungen über die gesamte Lebensdauer von Aufgaben, die im Zeitraum von Agenten abgeschlossen wurden (ohne abgebrochene Läufe), mit separater Ausweisung der **Lead Agent runs** |
| Erfolgsquote der Läufe (mit Nacharbeitsquote) | Anteil erfolgreicher Läufe an allen erfolgreichen und fehlgeschlagenen Läufen, die im Zeitraum in die Warteschlange gestellt wurden. **Rework rate** (Nacharbeitsquote) ist der Anteil der im Zeitraum von Agenten abgeschlossenen Aufgaben, die mindestens einmal von **In Review** zurück zu **In Progress** wechselten oder nach Abschluss erneut geöffnet wurden (ein Wechsel von **In Review** zu **Blocked** zählt nicht als Nacharbeit) |

### Trends und Aufschlüsselungstabelle

- **Tasks and time**: Balken zeigen die täglich abgeschlossenen Aufgaben; Linien verfolgen den Median der Agentenzeit, die menschliche Wartezeit und die gesamte Durchlaufzeit.
- **Runs per task**: Balken zeigen die täglich von Agenten abgeschlossenen Aufgaben; die Linie verfolgt den täglichen Median der Läufe pro Aufgabe (während die obere Übersichtskarte den Durchschnitt ausweist).
- **Queue wait**: Misst, wie lange Läufe zwischen dem Eintritt in die Warteschlange und dem Ausführungsstart warten. P50 bedeutet, dass die Hälfte aller Läufe innerhalb dieser Zeit startet; P90 bedeutet, dass 90 % innerhalb dieser Zeit starten.
- **Aufschlüsselungstabelle**: Wechseln Sie unterhalb der Diagramme zwischen **By project**, **By runtime** und **By period**. **Runs** zählt in der Aufschlüsselung jeden im Zeitraum eingereihten Lauf – einschließlich der Läufe des Lead-Agenten sowie Läufe für noch nicht abgeschlossene Aufgaben.

## Engpässe bei der Auslieferung diagnostizieren

Anhand dieser Muster erkennen Sie schnell, was die Auslieferung ausbremst:

- **Die Durchlaufzeit steigt, während die Agentenzeit konstant bleibt**: Prüfen Sie, ob **Median waiting for people** gestiegen ist. Sehen Sie sich anschließend die Aufgabenaktivitäten an, um unbeantwortete Rückfragen bei Blockaden oder liegen gebliebene Lieferungen in **In Review** zu finden.
- **Die Wartezeiten in der Warteschlange steigen**: Schalten Sie die Aufschlüsselung auf **By runtime** um, um ausgelastete Maschinen zu identifizieren, und prüfen Sie die Warteursachen in der [Agenten-Warteschlange](../use/my-tasks.md#agent-queue). Kontrollieren Sie, ob bei einem Runner alle parallelen Slots belegt sind oder die Annahme neuer Aufgaben wegen [Überlastschutz](../configure/runtimes.md) pausiert wurde.
- **Agentenzeit und Nacharbeitsquote steigen gemeinsam**: Vergleichen Sie das Feedback bei Rückweisungen mit den Laufprotokollen unter [Fortschritt verfolgen](../use/follow-progress.md), um wiederkehrende Fehlerquellen zu erkennen. Schärfen Sie anschließend die Abnahmekriterien in den Anforderungen oder halten Sie Team-Konventionen in den [Skills](../project/skills.md) des Projekts fest.
