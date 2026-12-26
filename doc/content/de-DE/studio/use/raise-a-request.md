---
title: Anforderung erstellen
metaDescription: Erstellen Sie Studio-Aufgaben per Agenten-Konversation oder manuellem Formular – mit klaren Geschäftsregeln, HTML-Prototypen, Abnahmekriterien und Aufgabenabhängigkeiten.
---

Geben Sie Studio klare Geschäftsziele, Regeln und Abnahmekriterien vor – der Lead-Agent verteilt Entwicklung und Verifizierung anschließend an die passenden Ausführungs-Agenten. Nimmt eine Anforderung gerade erst Form an, schärfen Sie sie zunächst in einer Konversation; steht der Umfang bereits fest, füllen Sie das Formular aus und starten sofort.

## Aus einer Konversation erstellen

Nutzen Sie eine Agenten-Konversation, wenn Anforderungen noch diskutiert oder Randfälle erst herausgearbeitet werden müssen:

1. Klicken Sie in **My Tasks**, in der Aufgabenliste oder in einem Projekt auf **New task** – oder drücken Sie <kbd>C</kbd> in einer beliebigen Listenansicht.
2. Beschreiben Sie das fachliche Problem, das Sie lösen möchten, und hängen Sie bei Bedarf Screenshots oder Referenzdateien an.
3. Beantworten Sie die Rückfragen des Agenten und prüfen Sie den strukturierten Titel, die Anforderungen und die Abnahmekriterien, die er vorschlägt.
4. Klicken Sie auf **Start**, um die Aufgabe an das Agenten-Team zu übergeben, oder wählen Sie **Not now**, um sie im **Backlog** abzulegen.

![Aufgabe über eine Agenten-Konversation erstellen](https://static-docs.nocobase.com/studio-en-new-task-20261111-normal-2x.webp)

```prompt
Zeige in der Lieferantenliste Bewertung und Einstufung jedes Lieferanten an. Einkäufer sollen nach Einstufung filtern können, und für gesperrte Lieferanten dürfen keine neuen Bestellungen angelegt werden.
```

Wenn Sie den Plan bereits in einer eigenständigen Sitzung ausgearbeitet haben, können Sie diese Diskussion direkt in Aufgaben umwandeln – siehe [Meine Sitzungen](../join/runner-agent.md).

## Manuell erstellen

Steht der Umfang bereits glasklar fest, wechseln Sie im Dialog für neue Aufgaben zu **Fill in manually**:

1. Geben Sie Titel und Beschreibung ein und bestätigen Sie Zielprojekt sowie verantwortliche Person.
2. Wählen Sie **Start now** oder **Later**.
3. Klicken Sie auf **Create and start** oder **Create**.

![Titel, Anforderungen und Startoption einer Aufgabe direkt eintragen](https://static-docs.nocobase.com/studio-en-manual-task-20261111-normal-2x.webp)

Wenn in der Professional- und Enterprise-Edition eine Fachansprechperson Anforderungen bestätigt und die Lieferung abnimmt, während eine Entwicklerin oder ein Entwickler die Ausführung startet und Code mergt, weisen Sie beim Anlegen der Aufgabe Requester und Development Owner getrennt zu. Siehe [Mehrrollen-Workflow](multi-role-workflow.md#requester).

## Klare Anforderungen formulieren

Sie müssen die technische Umsetzung nicht vorgeben – konzentrieren Sie sich auf eindeutige fachliche Fakten und Abgrenzungen:

| Element | Beispiel |
| --- | --- |
| Ziel | Einkäufer sollen risikoreiche Lieferanten auf einen Blick erkennen |
| Geschäftsregel | Alle Bestellungen bei Lieferanten der Stufe C erfordern unabhängig vom Betrag eine Freigabe |
| Abnahmeszenario | Eine Kleinbestellung bei einem Lieferanten der Stufe C löst eine Freigabe aus |
| Geltungsbereich | Gilt nur für neue Bestellungen; bestehende Bestellungen lösen keine erneute Freigabe aus |
| Referenzen | Bewertungsbogen für Lieferanten aus der Wissensdatenbank heranziehen oder einen freigegebenen HTML-Prototyp anhängen |

**UI-Änderungen zuerst als HTML-Prototyp erstellen**: Layouts, Spaltenreihenfolge und Formularinteraktionen lassen sich allein über Text nur schwer eindeutig festlegen. Bitten Sie einen Agenten in [Meine Sitzungen](../join/runner-agent.md) um einen HTML-Prototyp in einer einzelnen Datei, verfeinern Sie ihn mit der **Page preview** von Studio (siehe [Wissensdatenbank](../project/knowledge-base.md)) und hängen Sie den freigegebenen Prototyp an die Aufgabe an, um Nacharbeit deutlich zu reduzieren. Wenn mehrere Lösungswege infrage kommen, lassen Sie den Agenten vor Beginn der Implementierung Optionen samt Vor- und Nachteilen skizzieren.

## Unteraufgaben und Abhängigkeiten

Sobald eine Aufgabe startet, plant der Lead-Agent automatisch Design, Implementierung, Review und Verifizierung – Sie müssen nicht jeden technischen Einzelschritt manuell aufteilen. Zerlegen Sie Arbeit nur dann in Unteraufgaben, wenn Teile eines größeren Vorhabens getrennt abgenommen oder schrittweise ausgeliefert werden sollen:

- Fügen Sie Unteraufgaben manuell auf der Aufgabenseite hinzu oder bitten Sie einen Agenten, aus der übergeordneten Aufgabe eine Aufteilung in Unteraufgaben vorzuschlagen.
- Gestaffelte Unteraufgaben warten automatisch, bis frühere Phasen abgeschlossen sind.
- Legen Sie unter **Predecessors** in den Aufgabeneigenschaften fest, dass eine Aufgabe erst startet, wenn ihre Vorgänger abgeschlossen oder abgebrochen sind.

Die Priorität beeinflusst die Reihenfolge in der Warteschlange. Wie Sie nach dem Start den Fortschritt verfolgen oder eingreifen, erfahren Sie unter [Fortschritt verfolgen](follow-progress.md).
