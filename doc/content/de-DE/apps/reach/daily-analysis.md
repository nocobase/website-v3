---
title: Tägliche Analyse und ihre Regeln
description: Erfahren Sie, wann die tägliche Analyse läuft, steuern Sie mit Regelschemata, worauf die KI achtet, passen Sie Regeln an oder fügen Sie eigene hinzu und wählen Sie die verwendeten Skills.
---

Die tägliche Analyse wählt zuerst anhand von Regeln auffällige Veränderungen aus den Daten aus; danach prüft die KI die Belege und beurteilt, ob sich ein Handeln lohnt. Sie können die Regeln anpassen, damit die Ergebnisse zu den Prioritäten Ihres Teams passen.

![Die Seite Analyseregeln mit Regeln und Schaltern nach Typ der Chance](https://static-docs.nocobase.com/v3/apps/reach/en/analysis-rules.webp)

<span id="when-it-runs"></span>
## Wann die Analyse läuft

Standardmäßig läuft die tägliche Analyse jeden Tag um 09:00 Uhr und bearbeitet alle Projekte nacheinander. Die meisten Datenquellen haben die Synchronisierung des Tages dann abgeschlossen. Unter **Einstellungen › Automatische Ausführungen** können Sie die Uhrzeit ändern, die Analyse sofort ausführen oder pausieren; siehe [Zeiten der automatischen Ausführungen](projects-network-schedules.md#automatic-run-times).

Eine fehlgeschlagene Ausführung wird automatisch bis zu dreimal wiederholt. Könnte eine Wiederholung doppelte Kosten verursachen, hält NocoReach an und überlässt die Entscheidung einem Administrator. Schlägt die Analyse endgültig fehl, werden Administratoren benachrichtigt.

Wenn Sie sofort ein Ergebnis brauchen, führen Sie die Analyse unter [Erkenntnisse](insights.md#run-the-analysis-again) erneut aus.

## Regelschemata

Ein Schema ist eine Zusammenstellung von Regeln und ihren Parametern. Jedes Projekt kann bis zu 5 Schemata haben und verwendet jeweils eines: zum Beispiel meist das Standardschema und während einer Produkteinführung eines, das stärker auf Community-Diskussionen achtet.

Kopieren Sie ein Schema, ändern Sie es und klicken Sie auf **Schema verwenden**; es gilt ab der nächsten Analyse. Das Original bleibt unverändert, und Sie können jederzeit zurückwechseln.

<span id="adjust-the-rules"></span>
## Regeln anpassen

Die Regeln sind nach den [vier Typen von Chancen](opportunities.md#four-types-of-opportunity) und **Aktuelle Situation** gruppiert. Jede lässt sich ein- und ausschalten, und unter **Parameter bearbeiten** ändern Sie ihre Schwellenwerte:

| Gruppe | Beispiele für Regeln |
| --- | --- |
| **Gerade im Trend** | Thema häufiger diskutiert, beliebtes Video, steigende Suchanfragen, neues GitHub-Projekt |
| **Neue Inhalte** | Gesucht, aber keine Seite; immer wieder gefragt; Markt in anderer Sprache; auf der Website gesucht, aber keine Seite |
| **Lücken zur Konkurrenz** | Wettbewerber haben es, Sie nicht; KI empfiehlt Konkurrenten; Listen nur mit Konkurrenten; Neuheit eines Wettbewerbers |
| **Inhaltsoptimierung** | Kurz vor Seite eins, viele Impressionen und wenige Klicks, Rankings gefallen, veralteter Inhalt, technisches Seitenproblem |
| **Aktuelle Situation** | Fakten, die ohne Beurteilung durch die KI direkt rechts unter Erkenntnisse stehen |

Ist eine benötigte Datenquelle nicht verbunden, zeigt die Regel an, welche fehlt.

Der Beobachtungszeitraum für Signale legt fest, wie viele Tage eine Veränderung höchstens beobachtet wird; Standard sind 14 Tage.

Wenn Sie nicht sicher sind, was Sie ändern sollten, klicken Sie auf **Regeln mit KI anpassen** und beschreiben Sie Ihren Wunsch, zum Beispiel: „Weniger Seiten mit geringem Traffic melden.“ Die KI sieht sich an, was jede Regel zuletzt gefunden hat, und schlägt Änderungen vor, die erst nach Ihrer Bestätigung gelten.

## Eigene Regeln

Für etwas, das die integrierten Regeln nicht abdecken, klicken Sie auf **Regel hinzufügen** und geben Name, Datenquelle, Auslöser und erforderliche Belege an. Ein Schema kann bis zu 20 eigene Regeln enthalten.

![Das Formular zum Hinzufügen einer eigenen Regel](https://static-docs.nocobase.com/v3/apps/reach/en/custom-rule.webp)

Eigene Regeln verwenden nur bereits synchronisierte Daten. Ihre Ergebnisse erscheinen unter **Aktuelle Situation** und erzeugen nicht direkt Chancen.

<span id="skills-for-the-analysis"></span>
## Skills für die Analyse

Neben Regeln kann die tägliche Analyse mit den Methoden aus [Skills](skills.md) nach Chancen suchen, etwa Themen mit einer Methode für Content-Strategie oder Lücken mit einer Methode für Wettbewerbsvergleiche. Wählen Sie bis zu 5 Skills je Schema. Jeder Skill schlägt bis zu 3 Chancen pro Tag vor und lässt solche weg, deren Wachstumspotenzial sich nicht ermitteln lässt.

Jeder Skill verursacht einen zusätzlichen Modellaufruf pro Tag. Wird eine von einem Skill gefundene Chance an einen Agenten übergeben, wird der Skill mitgegeben.
