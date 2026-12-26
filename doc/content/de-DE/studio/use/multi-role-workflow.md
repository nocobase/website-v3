---
title: Mehrrollen-Workflow
metaDescription: Trennen Sie in der Professional- und Enterprise-Edition die Rollen Requester und Development Owner, um Anforderungsbestätigung, fachliche Abnahme und Code-Merge klar aufzuteilen.
---

Viele Teams teilen Verantwortlichkeiten so auf, dass Fachabteilungen Anforderungen definieren und Ergebnisse prüfen, während Entwicklerinnen und Entwickler die Umsetzung starten und Code mergen. In der Professional- und Enterprise-Edition von Studio können Sie jeder Aufgabe separat einen **Requester** und einen **Development Owner** zuweisen, sodass Bestätigung, fachliche Rückfragen, Abnahme und Merge jeweils bei der richtigen Person liegen.

::figure multi-role-workflow | Der Requester bestätigt Anforderungen und nimmt die Lieferung fachlich ab, während der Development Owner die Ausführung startet und den Merge abschließt.

<span id="requester"></span>

## Rollen und Verantwortlichkeiten

In der Community Edition übernimmt eine einzelne verantwortliche Person Übernahme, Start der Entwicklung, Abnahme und Merge. Die Professional- und Enterprise-Edition ergänzen die Workflow-Ansicht auf beiden Seiten um die Phasen **Confirm requirements** und **Accept delivery** und trennen damit die fachliche Freigabe sauber von der Code-Auslieferung:

![Enterprise-Workflow-Canvas mit getrennten Phasen für Anforderungsbestätigung, Start, Lieferabnahme und Merge](https://static-docs.nocobase.com/studio-guide-en-roles-20261127-9cb2501adb88.webp)

Betrachten wir eine Einkaufsanforderung – neue Bestellungen für gesperrte Lieferanten blockieren, während Wareneingänge für bestehende Bestellungen weiterhin möglich bleiben –, bei der die Einkaufsleitung als **Requester** und eine Entwicklerin als **Development Owner** eingesetzt ist:

- **Requester** (standardmäßig die erstellende Person): Prüft Beschreibung und Abnahmekriterien, beantwortet fachliche Fragen während der Entwicklung und nimmt das fachliche Ergebnis nach der Auslieferung ab oder gibt es zurück.
- **Development Owner**: Übernimmt die Aufgabe, startet die Agenten-Ausführung nach Bestätigung der Anforderungen und prüft PR-Prüfungen sowie Code-Review, bevor der Code nach der fachlichen Abnahme gemergt wird. Wird beim Erstellen kein Development Owner ausgewählt, wendet Studio den [Standard-Development-Owner](../project/workflows.md) des Projekts an.

Übernimmt eine Person beide Rollen zugleich, kann sie Entwicklung und Merge direkt ohne zusätzliche Übergabeschritte durchführen.

Sind die Rollen auf zwei Personen verteilt, setzt Studio klare Berechtigungsgrenzen durch:

- Der Requester kann weder den Development Owner neu zuweisen noch den Entwicklungs-Workflow der Aufgabe ändern.
- Der Development Owner kann weder den Requester neu zuweisen noch die fachliche Abnahme umgehen, um Code zu mergen oder die Aufgabe abzuschließen.
- Eine Projektleitung oder ein Mitglied mit Projektverwaltungsrechten kann beide Rollen bei Bedarf neu zuweisen.

## Anforderungen bestätigen und Entwicklung starten

Beide Rollen sehen oben in der Aufgabe dieselbe Live-Phasenleiste, die zeigt, wer übernehmen oder starten muss, wann Agenten arbeiten und wer als Nächstes für Abnahme und Merge zuständig ist:

1. **Development Owner übernimmt**: Öffnen Sie die zugewiesene Aufgabe in **My Tasks** und klicken Sie auf **Take over**, um die Verantwortung zu übernehmen.
2. **Requester bestätigt Anforderungen**: Öffnen Sie die Aufgabe unter **Requester decisions** im [Posteingang](my-tasks.md#inbox), prüfen Sie Beschreibung und Abnahmekriterien und klicken Sie auf **Confirm requirements**. Wird die Aufgabenbeschreibung im Status **Backlog** geändert, ist eine erneute Bestätigung erforderlich.

   ![Der Requester prüft die Abnahmekriterien und klickt auf Confirm requirements](https://static-docs.nocobase.com/studio-guide-en-confirm-20261127-348234208ba1.webp)

3. **Development Owner startet Entwicklung**: Sobald die Anforderungen als bestätigt markiert sind, klicken Sie auf **Start**, damit der Lead-Agent die Ausführung gemäß dem [Workflow](../project/workflows.md) des Projekts beginnt.

   ![Nach bestätigten Anforderungen kann der Development Owner die Ausführung starten](https://static-docs.nocobase.com/studio-guide-en-start-20261127-05c759dfe470.webp)

## Fragen beantworten und Lieferung abnehmen

**Fachliche Fragen während der Entwicklung beantworten**: Stößt ein Agent mitten im Lauf auf eine Regelungsfrage (z. B. ob Wareneingänge für Bestellungen vor der Sperrung weiterhin zulässig sind), bleibt die Aufgabe im Status **In Progress**. Der Requester kann direkt aus **Requester decisions** antworten und die Entscheidung in die Aufgabenkommentare schreiben, sodass der Agent fortfährt. Kennt der Development Owner die Regel, kann er auch direkt in der Aufgabe stellvertretend für den Requester antworten.

**Fachliche Abnahme oder Rückgabe**: Sobald die Aufgabe auf **In Review** wechselt, öffnet der Requester über **Requester decisions** den Lieferbericht und die Live-PR-Vorschau und prüft beide Szenarien mit demselben gesperrten Lieferanten – neue Bestellungen werden blockiert, während bestehende Bestellungen von vor der Sperrung weiterhin Wareneingänge zulassen. Klicken Sie auf **Accept**, wenn alles passt; klicken Sie auf **Send back** und halten Sie fest, welcher Schritt fehlgeschlagen ist (bei Bedarf mit Screenshots), um die Aufgabe zur Nachbesserung in **In Progress** zurückzugeben.

![Der Requester wählt Accept oder Send back, während der Development Owner auf den Merge wartet](https://static-docs.nocobase.com/studio-guide-en-accept-20261127-a2c5dc91ed1b.webp)

**Mergen und abschließen**: Solange der Requester nicht auf **Accept** geklickt hat, zeigt die Phasenleiste das Warten auf die fachliche Abnahme und die Aktionen zum Mergen/Abschließen bleiben für den Development Owner deaktiviert. Nach der Abnahme prüft der Development Owner Prüfungen und Code-Review und schließt [Abnehmen und mergen](accept.md) ab.

Wird nach der fachlichen Abnahme ein neuer PR verknüpft, muss der Requester erneut abnehmen. Wenn der Development Owner eine Aufgabe für Änderungen zurückgibt, die das fachliche Verhalten betreffen, aktivieren Sie **Require the requester to accept again**.

## Verfügbarkeit nach Edition

| Edition | Rollenmodell |
| --- | --- |
| Community | Eine einzelne verantwortliche Person übernimmt Start, Rückfragen, Abnahme und Merge |
| Professional / Enterprise | Unterstützt getrennte Rollen für Requester und Development Owner mit phasenbasierten Übergaben |

Wie Sie Standard-Workflows, Standard-Development-Owner und benutzerdefinierte Workflows konfigurieren, erfahren Sie unter [Workflows](../project/workflows.md).
