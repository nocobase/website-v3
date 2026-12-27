---
title: So arbeitet das Agenten-Team
metaDescription: Erfahren Sie, wie Lead-Agent und Ausführungs-Agenten in Studio zusammenarbeiten – von Aufgabenzuweisung, modellübergreifenden Reviews und integrierten Workflows bis zu paralleler Isolation, Berechtigungen und automatischer Fehlerbehebung.
---

Studio organisiert die von Ihrem Team angebundenen Coding-Tools – wie Claude Code, Codex, OpenCode und Pi – zu einem koordinierten Team. Der Lead-Agent plant und verteilt die Arbeit, Ausführungs-Agenten übernehmen Entwurf, Programmierung, Tests und Reviews, und Menschen treffen zentrale Entscheidungen und nehmen die Ergebnisse ab.

## Lead-Agent und Ausführungs-Agenten

| Rolle | Herkunft | Verantwortung |
| --- | --- | --- |
| Lead-Agent | In Studio integriert, arbeitsbereichsweit geteilt | Liest den Fortschritt, weist jeden Schritt zu und entscheidet über das weitere Vorgehen; eskaliert Rückfragen an den Verantwortlichen oder reicht Ergebnisse zur Abnahme ein. Schreibt niemals selbst Code und führt keine PRs zusammen. |
| Ausführungs-Agent | Ein auf einer Runtime installiertes und angemeldetes Coding-Tool | Erstellt Entwurfsvorschläge, schreibt Code, führt Tests, Code-Reviews oder CI-Analysen durch. Meldet Ergebnisse zurück, ohne den Aufgabenstatus zu ändern oder Aufgaben neu zuzuweisen. |

Jede Kombination aus **Coding tool · Model** bildet einen eigenen Ausführungs-Agenten. Administratoren beschreiben unter **Good at**, worin der jeweilige Agent besonders stark ist – zum Beispiel Architekturentwurf, komplexes Debugging oder Code-Reviews.

Administratoren legen ein primäres Modell für den Lead-Agenten fest und können zusätzlich ein Fallback-Modell konfigurieren. Wartet das primäre Modell länger als den eingestellten Schwellenwert in der Warteschlange (standardmäßig 120 Sekunden), springt automatisch ein freies Fallback-Modell ein. Unterstützt keine aktive Runtime das primäre Modell, greift Studio sofort auf das Fallback-Modell zurück.

![Agentenliste mit Modellstärken, verfügbaren Runtimes sowie Primär- und Fallback-Modell des Lead-Agenten](https://static-docs.nocobase.com/studio-en-agents-20261111-normal-2x.webp)

Die Spalte **Where it runs** zeigt, welche Runtimes den jeweiligen Agenten bereitstellen: Geteilte Runtimes bedienen das gesamte Team, während persönliche Runtimes ausschließlich Aufgaben ihres jeweiligen Besitzers ausführen. Weitere Details finden Sie unter [Runtimes](../configure/runtimes.md). Zudem können Teammitglieder Anforderungen in [My Sessions](../join/runner-agent.md) mit einem Runner-Agenten durchsprechen und die Diskussion mit einem Klick in eine Aufgabe umwandeln.

## Aufgabenzuweisung

Sobald eine Aufgabe startet, stößt der Lead-Agent den ersten Schritt an. Immer wenn ein Ausführungs-Agent antwortet, ein Mitglied einen Kommentar hinterlässt oder PR-Prüfungen aktualisiert werden, wertet der Lead-Agent den aktuellen Stand aus und weist den nächsten Schritt zu.

Entwurf, Implementierung, Tests und Fehleranalyse gehen jeweils an die Agenten, die für die jeweilige Phase am besten geeignet sind. Jede Übergabe wird als Kommentar an der Aufgabe protokolliert – inklusive zugewiesenem Ausführungs-Agenten, Ziel, Referenzmaterialien, Abschlusskriterien und Begründung für die Auswahl dieses Agenten.

![Der Lead-Agent weist einen Entwurfsschritt samt Fachdokumenten und Prüfkriterien zu](https://static-docs.nocobase.com/studio-en-req-dispatch-20261111-normal-2x.webp)

Administratoren können die Zuweisungsregeln jederzeit unter [Agenten-Team konfigurieren](../configure/agents.md) anpassen oder auf die Standardwerte zurücksetzen.

## Modellübergreifendes Code-Review

Code-Reviews folgen standardmäßig einer **modellübergreifenden Unabhängigkeitsregel**: Studio bevorzugt ein Modell eines anderen Anbieters – oder, falls keines online ist, ein anderes Modell desselben Anbieters. Ein Modell prüft niemals Code, den es selbst geschrieben hat.

Deckt das Review Probleme auf, schickt der Lead-Agent das Feedback zur Korrektur zurück an den implementierenden Agenten. Diese Schleife wiederholt sich, bis sowohl die automatisierten Prüfungen als auch das unabhängige Review bestanden sind. Danach erstellt der Lead-Agent einen Lieferbericht zur Abnahme.

![Codex behebt von den Prüfungen gemeldete Probleme, während Claude ein unabhängiges Code-Review abschließt](https://static-docs.nocobase.com/studio-en-review-thread-20261111-normal-2x.webp)

## Integrierter Ausführungs-Workflow

Der Workflow einer Aufgabe legt ihre Ausführungsphasen fest. Im standardmäßigen **Standard**-Workflow koordiniert der Lead-Agent vier Phasen:

| Phase | Ablauf | Integrierte Skills |
| --- | --- | --- |
| Entwurf | Erstellt einen knappen Plan, wenn Änderungen mehrere Module umfassen, Datenschemata anpassen oder Nebenläufigkeits- bzw. Berechtigungsgrenzen berühren. Kleine, klar umrissene Änderungen starten direkt mit der Implementierung. | `studio-workflow`, `studio-approach` |
| Entwickeln und verifizieren | Setzt den abgestimmten Plan um und führt Prüfungen aus; jede Ausweitung des Umfangs erfordert zunächst eine Rücksprache mit dem Lead-Agenten. | `studio-development` |
| Prüfen und reviewen | Führt automatisierte Prüfungen und ein unabhängiges Review durch; gibt Probleme an den entwickelnden Agenten zurück, bis sowohl Prüfungen als auch Review bestehen. | `studio-development`, `studio-review` |
| Zur Abnahme ausliefern | Sobald der PR das Review und alle erforderlichen Prüfungen erfüllt, wird ein Lieferbericht erstellt und an den Aufgabenverantwortlichen übermittelt. | `studio-workflow`, `studio-comment-style` |

Ist eine menschliche Entscheidung erforderlich, setzt der Lead-Agent die Aufgabe auf **Blocked** und listet die konkreten Fragen auf. Sobald alles prüfbereit ist, setzt er die Aufgabe zusammen mit einem Lieferbericht auf **In review**. Ausführungs-Agenten ändern niemals selbstständig den Aufgabenstatus. Teams können außerdem Review-Checklisten oder Teststandards als [Skills](../project/skills.md) global, pro Projekt oder pro Repository bereitstellen. Wie Sie Phasen anpassen, erfahren Sie unter [Workflows](../project/workflows.md).

## Parallele Aufgabenisolation

Mehrere Aufgaben laufen vollständig isoliert parallel auf verschiedenen Runtimes. Folgeschritte derselben Aufgabe bevorzugen die ursprüngliche Runtime, um deren Arbeitsverzeichnis und Build-Cache weiterzunutzen. Ist diese Runtime voll ausgelastet, hat wenig Arbeitsspeicher oder ist CPU-überlastet, kann nach 90 Sekunden Wartezeit in der Warteschlange eine andere geeignete Runtime übernehmen. Ist die ursprüngliche Runtime offline, hat zu wenig Speicherplatz oder ihr Kontingent erschöpft, übernimmt eine andere Runtime sofort. Siehe [Planungsregeln](../configure/runtimes.md#runtime-selection).

| Mechanismus | Verhalten |
| --- | --- |
| Aufgabenisolation | Jede Aufgabe erhält ein eigenes Arbeitsverzeichnis und einen eigenen Branch, standardmäßig `agent/<task-id>`. |
| Nebenläufigkeit innerhalb einer Aufgabe | Immer nur ein Schritt ändert gleichzeitig Code. Nur-Lese-Schritte – wie Reviews und CI-Analysen – laufen in separaten Kopien parallel zur aktiven Entwicklung. |
| Kapazität und Überlastschutz | Jede Runtime verfügt standardmäßig über 3 parallele Slots und lässt sich an Hardware und Modellkontingente anpassen. Überschreiten CPU, Arbeitsspeicher oder Festplatte einen Schwellenwert, pausiert die Runtime die Annahme neuer Aufgaben und nimmt den Betrieb nach Erholung automatisch wieder auf. Dringende Aufgaben belegen freie Slots zuerst. |
| Abhängigkeiten | Aufgaben mit offenen Voraussetzungen oder Unteraufgaben warten automatisch und laufen weiter, sobald alle Abhängigkeiten erfüllt sind. |
| Kontinuierliche Ausführung | Aktive Runtimes übernehmen eingereihte Aufgaben laufend ohne manuelle Überwachung. |

![Die Agenten-Warteschlange mit laufenden Ausführungen, eingereihten Elementen und Aufgaben, die auf Abhängigkeiten warten](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

## Berechtigungsgrenzen

Aufgaben, die auf menschliches Eingreifen warten, wandern automatisch ganz nach oben in **My Tasks**:

| Situation | Aufgabenstatus | Was der Verantwortliche tut |
| --- | --- | --- |
| Geschäftsregel oder Abwägung muss bestätigt werden, oder Zugänge/Geheimnisse fehlen | Blocked | Frage beantworten oder die fehlenden Informationen bzw. Zugänge bereitstellen. |
| Kein passender Agent ist online, oder ein Schritt schlägt auch nach einem Agentenwechsel weiterhin fehl | Blocked | Blockade beheben oder Zuweisung anpassen. |
| PR hat automatisierte Prüfungen und das unabhängige Review bestanden | In review | Lieferbericht und Vorschau prüfen, anschließend mergen oder Änderungen anfordern. |

Studio setzt für Agenten drei verbindliche Berechtigungsgrenzen durch:

- **Vererbte Berechtigungen**: Agenten handeln im Auftrag des Auslösers und überschreiten niemals dessen Berechtigungen.
- **Repository-Schutzmechanismen**: Ausführungs-Agenten können auf Aufgaben-Branches committen, pushen und PRs öffnen, dürfen aber weder bereits gepushte Historie umschreiben noch Branch-Schutzregeln auf Ihrer Git-Plattform umgehen.
- **Menschliche Freigabe**: Der Lead-Agent markiert Aufgaben niemals als **Done** oder **Canceled** und führt keine PRs zusammen. Code mergen, Deployments in geschützte Umgebungen freigeben und Mitglieder verwalten bleiben stets menschliche Handlungen.

Das vollständige Berechtigungsmodell finden Sie unter [Mitglieder und Rollen](../admin/members-and-roles.md).

## Fehlerbehebung und Wiederherstellung

| Situation | Automatische Behandlung |
| --- | --- |
| Fehlgeschlagene Prüfungen oder PR-Konflikte | Der Lead-Agent stößt Korrekturen an; schlagen drei aufeinanderfolgende Commits fehl, benachrichtigt er den Aufgabenverantwortlichen. |
| Derselbe Schritt schlägt zweimal fehl | Studio wechselt zu einem anderen geeigneten Agenten und wiederholt den Schritt; schlägt auch dieser fehl, wird die Aufgabe auf **Blocked** gesetzt. |
| Coding-Tool erreicht ein Rate-Limit | Liegt eine Rücksetzzeit vor, behält Studio Sitzung und Arbeitsverzeichnis bei und setzt die Arbeit fort, sobald das Kontingent wieder frei ist. Der Verantwortliche kann jederzeit auch auf einen anderen Agenten oder eine andere Runtime wechseln. |
| Runtime überlastet oder offline | Überlastete Runtimes pausieren neue Übernahmen und laufen nach Erholung weiter; geht eine Runtime offline, kehrt die Aufgabe für eine andere geeignete Runtime in die Warteschlange zurück. |
| 24 Stunden lang nicht aus der Warteschlange übernommen | Der Lauf schlägt automatisch fehl und benachrichtigt den Verantwortlichen zum erneuten Starten, Neuzuweisen oder Abbrechen. |
| Häufige Agenten-Übergaben | Durch Kommentare ausgelöste Läufe sind standardmäßig auf 20 pro Aufgabe innerhalb von 24 Stunden begrenzt; danach pausiert Studio und fragt den Verantwortlichen, ob fortgesetzt werden soll. |
