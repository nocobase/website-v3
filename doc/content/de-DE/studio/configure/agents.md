---
title: Agenten-Team konfigurieren
metaDescription: Konfigurieren Sie Ausführungs-Agenten des Workspace, Fähigkeitsbeschreibungen und Reasoning-Aufwand sowie den Lead-Agenten, Zuweisungsprinzipien und Kommentar-Lauflimits pro Aufgabe.
---

Sobald eine Runtime online ist, lässt sich jede gemeldete Kombination aus **Coding tool · Model** als Agent in Ihrem Team konfigurieren. Klare Stärkenbeschreibungen, ein passender Reasoning-Aufwand, die Modellauswahl des Lead-Agenten sowie eindeutige Zuweisungsprinzipien stellen sicher, dass Planung, Implementierung, unabhängiges Code-Review und Fehleranalyse jeweils beim geeignetsten Modell landen.

## Ausführungs-Agenten hinzufügen

Öffnen Sie in der Seitenleiste **Agent Management › Agents**. Gängige Modelle einer neuen Runtime werden automatisch hinzugefügt und aktiviert. Um weitere Modelle einzubinden, klicken Sie auf **Add Agent**, wählen ein gemeldetes Modell aus und beschreiben dessen Stärken.

![Stärken des Agenten-Teams, verfügbare Runtimes und Reasoning-Aufwand](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

- **Geltungsbereich der Runtime**: **Where it runs** zeigt an, welche Runtimes dieses Modell bereitstellen. Ein Agent, der ausschließlich auf einer persönlichen Runtime verfügbar ist, arbeitet strikt für deren Eigentümer und wird niemals für andere Mitglieder eingeplant.
- **Status und Deaktivieren**: Meldet ein Modell eine Einrichtungs- oder Versionswarnung, melden Sie das Tool auf dem Runtime-Host an bzw. aktualisieren es und führen Sie eine erneute Prüfung durch – siehe [Runtimes](runtimes.md). Schalten Sie **Enabled** aus, um einem Agenten keine neuen Aufgaben mehr zuzuweisen, und aktivieren Sie **Show disabled**, um ihn später wieder einzuschalten. Verschwindet ein Modell aus der Liste, prüfen Sie Tool-Authentifizierung und Runtime-Verbindung.

## Fähigkeitsbeschreibungen

Formulieren Sie beim Bearbeiten eines Agenten unter **Good at** eine präzise Beschreibung. Der Lead-Agent nutzt diese Angaben, um jeden Schritt gezielt zuzuweisen:

| Schwerpunkt | Beispielbeschreibung |
| --- | --- |
| Architektur und Review | Architekturvorschläge, komplexe Fehleranalysen und unabhängiges Code-Review |
| Feature-Entwicklung | Reguläre Feature-Implementierung, modulübergreifende Änderungen und Refactoring |
| Kleinere Änderungen | Gezielte Bugfixes, Ergänzen von Tests und Analyse von CI-Fehlern |

Je konkreter Ihre Beschreibungen sind, desto verlässlicher funktioniert das Routing – so werden langsame oder teure Modelle nicht für triviale Anpassungen verbraucht.

## Reasoning-Aufwand

Wählen Sie im Agenten-Editor für jedes Modell eine Stufe unter **Reasoning effort**. Der Lead-Agent hält sich strikt an die von Ihnen festgelegte Stufe und überschreibt sie niemals:

- Weisen Sie Agenten für Architekturdesign, schwieriges Debugging oder unabhängiges Code-Review einen höheren Reasoning-Aufwand zu, um subtile Randfälle zuverlässig aufzudecken.
- Weisen Sie Agenten für Routine-Implementierungen, Testabdeckung oder kleine Korrekturen einen moderaten Reasoning-Aufwand zu, um Geschwindigkeit und Kosten auszubalancieren.

## Lead-Agent konfigurieren

Alle Projekte eines Workspace teilen sich einen gemeinsamen Lead-Agenten, der Arbeitsschritte zerlegt, Ausführungs-Agenten zuteilt und Lieferergebnisse zusammenfasst. Klicken Sie dazu oben unter **Agent Management › Agents** in der Karte **Lead Agent** auf **Settings**:

![Erstwahl- und Fallback-Modell für den Lead-Agenten auswählen](https://static-docs.nocobase.com/studio-en-coordinator-20261111-normal-2x.webp)

- **Erstwahl und Fallback**: Wählen Sie ein planungs- und schlussfolgerungsstarkes Modell als **First choice** und hinterlegen Sie bei Bedarf ein weiteres verfügbares Modell als **Fallback**.
- **Automatischer Fallback**: Wartet das Primärmodell länger als die konfigurierte Wartezeit in der Warteschlange (Standard: 120 Sekunden), übernimmt automatisch ein freier Fallback. Unterstützt keine Online-Runtime das Primärmodell, greift Studio sofort auf den Fallback zurück, damit Aufgaben nicht liegen bleiben.

## Zuweisungsprinzipien

Legen Sie im Bereich **Settings** des Lead-Agenten unter **Assignment principles** fest, welcher Ausführungs-Agent für welche Arbeitskategorie bevorzugt werden soll. Projektbezogene Phasen und Standards werden über [Workflows](../project/workflows.md) und [Skills](../project/skills.md) gesteuert; das vollständige Zusammenspiel erläutert [Wie das Agenten-Team arbeitet](../intro/agent-team.md).

Ein Beispiel für die Koordination mit Codex und Implementierung mit Claude Code: Legen Sie Codex als **First choice** des Lead-Agenten fest, beschreiben Sie die Stärken des Claude-Code-Agenten als Feature-Implementierung sowie Testing und halten Sie unter **Assignment principles** fest, dass Entwicklungs- und Testschritte vorrangig an Claude Code gehen sollen. Ändern Sie lediglich das Primärmodell des Lead-Agenten ohne Zuweisungsprinzipien, kann Codex weiterhin auch Coding-Schritte übernehmen.

## Limit für Kommentar-Läufe

Über **Task run limit** im Bereich **Settings** des Lead-Agenten begrenzen Sie, wie viele Agentenläufe innerhalb eines beliebigen 24-Stunden-Fensters automatisch durch Kommentare zu einer einzelnen Aufgabe ausgelöst werden dürfen (Standard: 20).

Erreicht eine Aufgabe dieses Limit, pausiert Studio weitere automatische Läufe und benachrichtigt den Aufgabenverantwortlichen, damit Endlosschleifen kein Kontingent verbrauchen. Wie Sie eine pausierte Aufgabe untersuchen und fortsetzen, lesen Sie unter [Fortschritt verfolgen](../use/follow-progress.md).
