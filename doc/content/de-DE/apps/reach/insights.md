---
title: Erkenntnisse
description: Sehen Sie jeden Tag, welche Veränderungen, Chancen und offenen Punkte die KI in Ihren Datenquellen gefunden hat, prüfen Sie die Belege und stellen Sie Rückfragen zur Analyse.
---

Erkenntnisse ist die Seite, die Sie jeden Tag zuerst öffnen. Sie fasst die Veränderungen des Vortags aus allen Datenquellen in wenigen Punkten zusammen und listet die Chancen auf, die eine Entscheidung brauchen, sowie die Aufgaben, die auf Sie warten. Sie müssen also nicht Bericht für Bericht öffnen.

![Die Seite Erkenntnisse, links die Analyse des Tages und die Chancen, rechts die aktuelle Situation](https://static-docs.nocobase.com/v3/apps/reach/en/insights.webp)

## Der heutige Überblick

Oben stehen die wichtigsten Zahlen der letzten 7 Tage im Vergleich zu den 7 Tagen davor: Klicks aus der Suche, Suchimpressionen, Besuche, Schlüsselereignisse und neue Sterne. Angezeigt werden nur Zahlen aus verbundenen Datenquellen. Ein Klick auf eine Zahl öffnet den zugehörigen Bericht.

Darunter folgt die Analyse des Tages:

- der Punkt **Heute am sehenswertesten**, gefolgt von den übrigen Punkten;
- die Chancen des Tages, jeweils mit einem von [vier Typen](opportunities.md#four-types-of-opportunity) gekennzeichnet, die Sie direkt **An Agenten übergeben** oder **Ignorieren** können;
- die Aufgaben, die auf Sie warten, etwa Artikel zur Prüfung und Änderungen zur Veröffentlichung.

Sie können auch die Analysen aller früheren Tage nachlesen. Wenn Sie zur Analyse des Tages mehr wissen möchten, nutzen Sie das Eingabefeld unten auf der Seite; siehe [Chat-Agent](assistant.md).

**Aktuelle Situation** auf der rechten Seite zeigt Probleme, die schon länger bestehen, und den Stand Ihrer Zahlen, etwa Seiten mit niedriger Klickrate, unbeantwortete Forenthemen und die Positionsveränderungen dieser Woche. Dieser Bereich liest die synchronisierten Daten direkt und ohne KI; ein Problem bleibt stehen, bis es gelöst ist.

## Veränderungen und Belege

Jeder Punkt nennt seine Quelle, die verglichenen Zeiträume und die Zahlen. Klicken Sie auf eine Chance, um auf der Seite [Chancen](opportunities.md#check-the-evidence) alle Belege zu sehen, einschließlich der betroffenen Seiten, Keywords, Diskussionen oder Wettbewerber.

Die KI ordnet jede Veränderung einer von drei Einschätzungen zu:

- **Handeln**: wird als Chance ausgearbeitet und erscheint unter **Chancen › Offen**;
- **Beobachten**: Die Daten reichen für ein Urteil noch nicht aus, die Veränderung wird weiter verfolgt;
- **Kein Handlungsbedarf**: mit Begründung eingeklappt. Wenn Sie anderer Meinung sind, können Sie sie trotzdem an einen Agenten übergeben.

Die Belege stammen aus synchronisierten Daten. Schlägt die Synchronisierung einer Datenquelle fehl, fehlen deren Veränderungen; prüfen Sie das unter [Datenzustand](connections.md#data-health).

## Beobachtete Veränderungen

**Chancen › In Beobachtung** listet die Veränderungen auf, die laut KI beobachtet werden sollten, jeweils mit den Bedingungen, unter denen daraus eine Chance wird oder die Beobachtung endet. Jede tägliche Analyse prüft sie erneut: Ist die Bedingung erfüllt, wird die Veränderung zur Chance; hat sie sich gelegt, wird sie abgeschlossen. Nach Ablauf der Frist muss sich die KI zwischen Handeln und keinem Handlungsbedarf entscheiden. Standardmäßig wird eine Veränderung höchstens 14 Tage beobachtet; das können Sie in den [Analyseregeln](daily-analysis.md#adjust-the-rules) ändern.

Wenn Sie nicht warten möchten, übergeben Sie eine beobachtete Veränderung direkt an einen Agenten.

<span id="run-the-analysis-again"></span>
## Die Analyse erneut ausführen

Klicken Sie oben rechts auf die Schaltfläche zum Aktualisieren, um die Analyse sofort erneut auszuführen. Das ist sinnvoll, nachdem Sie eine Datenquelle verbunden, fehlende Daten ergänzt oder die Analyseregeln geändert haben. Vorhandene Chancen und Aufgaben bleiben erhalten.

Eine erneute Ausführung ruft das KI-Modell auf und verursacht entsprechende Kosten. Wann die tägliche Analyse läuft und was bei einem Fehler geschieht, erfahren Sie unter [Wann die Analyse läuft](daily-analysis.md#when-it-runs).
