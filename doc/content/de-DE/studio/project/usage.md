---
title: Nutzung und Kosten
metaDescription: Verfolgen Sie geschätzte Kosten, Token-Verbrauch und Cache-Trefferquoten, analysieren Sie Ausgaben pro Aufgabe und Nutzer und pflegen Sie Modellpreise für 22 Coding-Tools.
---

Das Dashboard **Usage** (Nutzung) fasst geschätzte Ausgaben, Token-Verbrauch und Prompt-Cache-Leistung über alle Agentenläufe hinweg zusammen – so prüfen Teams den Entwicklungsaufwand nach Projekt, Runtime, Modell und Person, erkennen kostenintensive Aufgaben und optimieren den Einsatz.

![Vergleich durchschnittlicher und medianer Aufgabenkosten gruppiert nach Abschlussdatum](https://static-docs.nocobase.com/studio-en-usage-20261220-5fe0d0c787.webp)

## Übersichtskennzahlen

Öffnen Sie in der Seitenleiste **Insights › Usage**. Studio aggregiert Kalendertage in Ihrer lokalen Zeitzone und erlaubt beliebige Kombinationen aus Filtern für **Date range**, **Project**, **Runtime**, **Agent** und **Person** (wer den Lauf ausgelöst hat).

Oben werden vier Übersichtskarten angezeigt:

- **Estimated total cost**: Geschätzte Gesamtkosten für den gewählten Bereich zusammen mit der Gesamtanzahl der Läufe.
- **Avg. cost per task**: Durchschnittliche und mediane Kosten abgeschlossener Aufgaben.
- **Input + output tokens**: Gesamte Eingabe- und Ausgabetokens sowie der Durchschnitt pro Aufgabe.
- **Cache reads**: Gesamtanzahl aus dem Cache gelesener Tokens, Durchschnitt pro Aufgabe sowie **cache hit rate** (Cache-Trefferquote).

Das Trenddiagramm darunter wechselt zwischen **Cost per task**, **Daily cost** und **Daily tokens**.

## Kostenanalyse pro Aufgabe

Wechseln Sie unter **Cost and usage per task** zu **Average / median per task**, um Kosten, Token-Verbrauch und Laufanzahlen nach **Period**, **Runtime**, **Project** oder **Person** zu vergleichen.

Studio gruppiert Aufgaben nach **Abschlussdatum** und berücksichtigt nur Aufgaben, die im gewählten Zeitraum abgeschlossen wurden, weiterhin auf **Done** stehen und mindestens einen Agentenlauf hatten. Der gesamte Verbrauch über die Lebensdauer einer Aufgabe – von der Erstellung bis zum Abschluss – wird ihrem Abschlusstag zugerechnet.

Beispiel: Eine Aufgabe verursacht am 29. November 3 $ und am 2. Dezember 2 $ und wird am 3. Dezember abgeschlossen. In der Aufgabenansicht für Dezember erscheinen am 3. Dezember 5 $, während die Ansicht **Totals** für Dezember nur die tatsächlich im Dezember angefallenen 2 $ zählt.

- Lief eine Aufgabe auf mehreren Runtimes oder wurde sie von mehreren Personen ausgelöst, ordnet Studio sie der Runtime bzw. Person mit den meisten Läufen zu (bei Gleichstand entscheidet der jüngste Lauf).
- Läufe ohne Verbrauchsbericht zählen weiterhin zur Gesamtzahl der Läufe. Meldet eine gesamte Aufgabe keinen Verbrauch, lässt Studio ihre Kosten aus und schließt sie aus den Token-Durchschnitten aus.

## Nutzungsaufschlüsselung

1. Wechseln Sie zum Tab **Totals**, der Ausgaben, Tokens und Laufanzahlen standardmäßig nach **Model** gruppiert.
2. Ändern Sie die Gruppierung auf **Woken by** und klappen Sie ein beliebiges Mitglied auf, um Laufanzahl, Dauer und geschätzte Kosten für jede im Zeitraum ausgelöste Aufgabe einzusehen.
3. Öffnen Sie den Tab **Runs** einer Aufgabe, um den tatsächlichen Verbrauch pro Modell Lauf für Lauf zu prüfen.

![Mitglied unter „Woken by“ aufklappen, um Nutzung und Kosten pro Aufgabe für den Zeitraum einzusehen](https://static-docs.nocobase.com/studio-en-usage-detail-20261220-7d665c58fd.webp)

**Cache reads** und **hit rate** zeigen, wie wirksam Prompt-Caching wiederverwendet wird. Eine hohe Cache-Trefferquote bei mehrstufigen Überarbeitungen oder Aufgaben mit langem Kontext senkt die Kosten pro Aufgabe deutlich.

Modellaufrufe außerhalb von Aufgaben – etwa die Indexierung der Wissensdatenbank – erscheinen separat unter **Other model usage**, damit sie die Aufgabenmetriken nicht verzerren.

## Modellpreise konfigurieren

Mitglieder mit Berechtigung für Modellpreise können über **Set prices** Stückpreise für Modelle über alle **22 unterstützten Coding-Tools** hinweg pflegen:

- Geben Sie Preise pro Million Tokens für Eingabe, Ausgabe, Cache-Lesen und Cache-Schreiben ein oder wenden Sie Regeln per Mustervergleich gesammelt an.
- Klicken Sie auf **Save**, um geschätzte Kosten auf Basis der aktualisierten Preise neu zu berechnen.
- Markieren Sie Coding-Tools mit Pauschalpreis oder Monatsabonnement als **Flat-rate / subscription (non-billable)**.

Bei Modellen ohne hinterlegte Preise zeigt Studio `—` als Kosten an. Die Werte auf dieser Seite sind interne Schätzungen für den Teamvergleich; maßgeblich für die tatsächliche Abrechnung ist stets die Rechnung Ihres Modellanbieters.
