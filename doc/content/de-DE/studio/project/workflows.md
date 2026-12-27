---
title: Workflows
metaDescription: Legen Sie den Standard-Entwicklungsworkflow, den Standard-Verantwortlichen und dauerhaft aktive Skills eines Projekts fest, wechseln Sie Workflows pro Aufgabe oder erstellen Sie eigene Workflows in der Pro und Enterprise Edition.
---

Die **Workflows** eines Projekts legen den durchgehenden Ablauf einer Aufgabe fest – vom Start durch ein Teammitglied über Planung, Implementierung, unabhängiges Review und automatisierte Prüfungen bis zu Abnahme und Merge. Sie können pro Projekt einen Standard-Workflow wählen, teamweite dauerhafte Skills zuordnen, den Workflow für einzelne Aufgaben überschreiben und in der Pro und Enterprise Edition eigene Workflows erstellen.

## Integrierte Workflows

Öffnen Sie den Tab **Workflows** eines Projekts, um den Workflow-Canvas anzuzeigen. Menschliche Meilensteine (Aufgabe starten, abnehmen und mergen) liegen außen, während der Ausführungsweg der Agenten in der Mitte verläuft. Studio liefert von Haus aus zwei universelle Workflows mit:

| Workflow | Ideal für | Ausführung durch Agenten |
| --- | --- | --- |
| Standard | Änderungen an Geschäftsregeln, modulübergreifender Logik oder mehreren Dateien | Prüft bei Bedarf den Plan, implementiert den Code, übergibt ihn einem anderen Modell zum unabhängigen Review, verifiziert Prüfungen und liefert aus |
| Simple | Klar abgegrenzte Änderungen mit geringem Risiko, etwa Textanpassungen oder Feldumbenennungen | Ein einzelner Agent erledigt die Implementierung und reicht direkt zur Abnahme ein |

In der Enterprise Edition zeigt der Canvas zusätzlich den Workflow **Quality testing**, der für automatisierte Testaufgaben im Qualitätsmodul verwendet wird (siehe [Tests ausführen](../quality/runs.md)).

![Workflow-Canvas der Community Edition: Der Verantwortliche startet eine Aufgabe, der Agent durchläuft den Standard-Workflow, und der Verantwortliche führt den Merge durch](https://static-docs.nocobase.com/studio-guide-en-ce-20261127-89ea19f5c5bb.webp)

<span id="project-default-workflow"></span>

## Standard-Workflow des Projekts

**Projektstandard festlegen**: Wählen Sie auf dem **Workflows**-Canvas einen Workflow aus und klicken Sie auf **Set as project default**. Jede Aufgabe mit der Einstellung **Follow project default** übernimmt den neuen Workflow ab ihrem nächsten Lauf.

![Den Standard-Workflow auf dem Workflows-Canvas als Projektstandard festlegen](https://static-docs.nocobase.com/studio-guide-en-project-default-20261127-a99ce048f522.webp)

<span id="default-owner"></span>

**Standard-Verantwortlichen festlegen**: Projektmanager können neben dem Startknoten des Verantwortlichen auf dem Canvas auf **Change** klicken, den Aufgabenersteller, die Projektleitung oder ein bestimmtes Mitglied auswählen und speichern. Neue Aufgaben ohne explizit zugewiesenen Verantwortlichen übernehmen diesen Standard, lassen sich beim Erstellen aber weiterhin überschreiben. Wie Anforderer und Verantwortliche in der Pro und Enterprise Edition zusammenarbeiten, lesen Sie unter [Zusammenarbeit mit mehreren Rollen](../use/multi-role-workflow.md#requester).

![Standard-Verantwortlichen für neue Aufgaben auf dem Workflow-Canvas konfigurieren](https://static-docs.nocobase.com/studio-guide-en-owner-20261127-fc6c92c9ec8e.webp)

## Dauerhaft aktive Projekt-Skills

Wenn bestimmte Coding-Konventionen, API-Richtlinien oder Review-Regeln bei jedem Agentenlauf automatisch geladen werden sollen, ordnen Sie unterhalb des Workflow-Canvas reguläre Skills unter **Resident skills** zu:

1. Wählen Sie den Geltungsbereich: das gesamte Projekt oder ein bestimmtes Code-Repository im Projekt.
2. Klicken Sie auf **Add skills**, wählen Sie die gewünschten regulären Skills aus und speichern Sie.

Änderungen greifen ab dem nächsten Agentenlauf. Wie Sie Team-Skills erstellen, importieren oder automatisch neuen Projekten zuordnen, erfahren Sie unter [Skills](skills.md).

## Workflow für eine einzelne Aufgabe wechseln

Aufgaben innerhalb desselben Projekts unterscheiden sich oft stark in ihrer Komplexität. Öffnen Sie die Detailseite einer Aufgabe und wählen Sie in der rechten Seitenleiste über **Workflow** entweder **Follow project default** oder einen abweichenden Workflow nur für diese Aufgabe – etwa **Simple** für eine einfache Feldumbenennung, während für das Projekt **Standard** gilt.

![Für eine Feldumbenennung den Simple-Workflow an einer einzelnen Aufgabe auswählen](https://static-docs.nocobase.com/studio-guide-en-task-switch-20261127-69c705cd8150.webp)

Ein Workflow-Wechsel greift beim nächsten Lauf; ein bereits aktiver Lauf wird noch im ursprünglichen Workflow beendet. Die Phasenleiste oben in der Aufgabe zeigt den aktuellen Schritt in Echtzeit.

<span id="create-a-bug-fix-workflow"></span>

## Benutzerdefinierten Workflow erstellen

Die Community Edition enthält die integrierten Workflows **Standard** und **Simple** sowie dauerhaft aktive Projekt-Skills. Pro und Enterprise Edition ergänzen Regeln für die Zusammenarbeit mit mehreren Rollen und ermöglichen es Mitgliedern mit Skill-Verwaltungsrechten, eigene Entwicklungsworkflows im Gespräch mit einem Agenten anzulegen.

Sie können auf einem leeren Canvas beginnen oder einen vorhandenen Workflow als Ausgangspunkt duplizieren. Möchte Ihr Team zum Beispiel, dass jeder Bugfix zuerst mit einem fehlschlagenden Reproduktionstest startet, bevor der Fehler behoben und der Test erneut ausgeführt wird, legen Sie einen Workflow **Bug fix** an:

1. Klicken Sie im Tab **Workflows** des Projekts auf **New workflow** und wählen Sie **Blank workflow** (oder duplizieren Sie einen bestehenden Workflow).
2. Beschreiben Sie die gewünschten Schritte und Regeln im Agenten-Dialog:

   ```prompt
   Erstelle einen Workflow „Bug fix“. Schreibe zuerst einen fehlschlagenden Test, der den Fehler reproduziert, ermittle anschließend die Ursache und behebe den Fehler. Führe nach der Behebung denselben Test erneut aus und sende die Änderung bei Erfolg an einen anderen Agenten zum Review. Nimm die Testergebnisse in den Lieferbericht auf.
   ```

3. Prüfen Sie den vom Agenten vorgeschlagenen Entwurf und bestätigen Sie die Erstellung. Zurück im Tab **Workflows** des Projekts wählen Sie **Bug fix**, um alle fünf Schritte in der Mitte des Canvas zu sehen – Fehler reproduzieren, Ursache analysieren und beheben, Regression prüfen, unabhängiges Review und Auslieferung. Über **View rules** prüfen Sie die Detailregeln jedes Schritts (etwa Weiterdebuggen bei fehlgeschlagener Regressionsprüfung und Übergabe zum unabhängigen Review erst nach Bestehen).

![Benutzerdefinierter Bug-fix-Workflow auf dem Projekt-Workflow-Canvas mit fünf Entwicklungsschritten](https://static-docs.nocobase.com/studio-guide-en-bug-fix-canvas-20261127-3f753bb7b5c0.webp)

Nach dem Erstellen können Sie einen benutzerdefinierten Workflow als Projektstandard festlegen oder pro Aufgabe im Dropdown **Workflow** auswählen.
