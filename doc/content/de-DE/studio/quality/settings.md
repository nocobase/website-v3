---
title: Qualitätseinstellungen
metaDescription: Konfigurieren Sie automatische Testauslöser und Verantwortliche, die Sprache für Kernszenarien, aktive Qualitätsdimensionen sowie benutzerdefinierte Dimensionsstandards für ein Projekt.
---

Über **Quality › Settings** legen Projektmanager fest, wann Tests automatisch ausgelöst werden, welche Dimensionen laufen, in welcher Sprache neue Kernszenarien entstehen und welche benutzerdefinierten Dimensionsstandards für das Projekt gelten.

![Nach dem Aktivieren automatischer täglicher Tests einen Verantwortlichen auswählen](https://static-docs.nocobase.com/studio-en-quality-20261126-038f8c97d6.webp)

<span id="settings-by-test-type"></span>

## Automatische Testauslöser

Öffnen Sie den Tab **Quality › Settings** Ihres Projekts, um Auslöseregeln und Standarddimensionen für jeden Testtyp einzurichten (Details zum Umfang finden Sie unter [Vier Testtypen](overview.md#test-types)):

| Testtyp | Konfigurierbare Optionen |
| --- | --- |
| Daily | Aktivierungsschalter, tägliche Ausführungszeit, Mindestanzahl abgeschlossener Aufgaben zum Auslösen, einbezogene Dimensionen |
| Release | Schalter für automatischen Auslöser, Anzahl neu ausstehender Aufgaben zum Auslösen, einbezogene Dimensionen |
| Project | Zeitplan-Intervall (Off / Weekly / Monthly), Wochentag oder Tag des Monats, Ausführungszeit, einbezogene Dimensionen |
| Custom | Standardmäßig vorausgewählte Dimensionen (pro manuellem Lauf weiterhin anpassbar) |

Automatische Tests sind bei neuen Projekten standardmäßig deaktiviert. Sobald Sie einen automatischen Auslöser aktivieren, wählen Sie in derselben Zeile einen **Owner** (Verantwortlichen) aus und speichern Sie. Standardmäßig ist dies die Projektleitung; alternativ können Sie jedes Mitglied mit Projektzugriff sowie Berechtigung zum Erstellen von Aufgaben und Ausführen von Qualitätstests zuweisen. Bei Custom-Tests ist stets das Mitglied verantwortlich, das den Test startet.

Wird das Konto des konfigurierten Verantwortlichen deaktiviert oder verliert es den Projektzugriff, pausieren automatische Läufe für diesen Testtyp, und die Qualitätsübersicht zeigt einen entsprechenden Hinweis samt der Aktion **Change owner**.

<span id="scenario-language"></span>

## Szenariosprache

Über **Scenario language** unter **Quality › Settings** bestimmen Sie die Sprache für neu erzeugte Beschreibungen von Kernszenarien. Lassen Sie das Feld leer, um die Standardsprache Ihrer Studio-Instanz zu übernehmen.

Wo Kernszenarien gespeichert sind und wie sie aktuell bleiben, erfahren Sie unter [Kernszenarien pflegen](overview.md#maintain-core-scenarios).

## Dimensionen verwalten

Die Standardkriterien aller sechs integrierten Dimensionen sind unter [Sechs Dimensionen](overview.md#six-dimensions) dokumentiert. Unter **Quality › Settings** passen Sie die Dimensionen gezielt an Ihr Projekt an:

- **Integrierte Dimensionen aktivieren und konfigurieren**: Die Dimension Functional (Funktionalität) ist immer aktiv. Für die übrigen Dimensionen (Permissions, Security, Performance, Code quality und User experience) legen Sie fest, in welchen Testtypen sie enthalten sind, und prüfen oder ersetzen deren gebundenen [Skill](../project/skills.md).
- **Benutzerdefinierte Dimensionen hinzufügen**: Fügen Sie eine neue Dimension hinzu, vergeben Sie einen Namen, wählen Sie einen Skill aus Ihrer Bibliothek aus und bestimmen Sie die passenden Testtypen – ideal für projektspezifische Prüfungen wie Compliance-Checklisten oder Branchenstandards.

<span id="customize-dimension-standards"></span>

## Dimensionsstandards anpassen

Die vom Quality-Plugin bereitgestellten integrierten Skills sind schreibgeschützt. Um Abnahmeschwellen oder Prüf-Checklisten einer Dimension anzupassen, gehen Sie wie folgt vor:

1. Erstellen Sie unter **Agent management › Skills** einen regulären Skill mit den Regeln Ihres Teams (siehe [Skills](../project/skills.md) zu Erstellung und Versionierung).
2. Öffnen Sie im Projekt **Quality › Settings**, binden Sie Ihren benutzerdefinierten Skill an die gewünschte Dimension und speichern Sie.

Die Standardbudgets der Dimension Performance liegen beispielsweise in der Datei `budgets.json` des zugehörigen Skills (dort gilt standardmäßig eine API-P95-Latenz von ≤ 500 ms). Klonen Sie den Skill, ändern Sie den Schwellenwert auf 800 ms und binden Sie ihn an die Performance-Dimension Ihres Projekts – alle künftigen Testläufe prüfen dann gegen 800 ms.

Der Wechsel eines Dimensions-Skills gilt ausschließlich für neu gestartete Tests. Bereits erstellte Tests bleiben an die zum Erstellungszeitpunkt aktive Skill-Version gebunden, und historische Ergebnisse werden niemals rückwirkend überschrieben. Die integrierten Standardwerte finden Sie unter [Sechs Dimensionen](overview.md#six-dimensions).
