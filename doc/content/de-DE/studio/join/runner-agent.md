---
title: My Sessions
metaDescription: Besprechen Sie Fachthemen mit einem Runner-Agenten in Studio, erstellen und verfolgen Sie verknüpfte Aufgaben in einem Thread, prüfen Sie Ausführungsschritte und Skills und teilen Sie schreibgeschützte Momentaufnahmen.
---

Mit **My Sessions** chatten Sie direkt in der Weboberfläche von Studio mit einem Coding-Agenten (Runner-Agent), der auf einer verbundenen Runtime läuft. Neben der Ausarbeitung einzelner Anforderungen besteht der häufigste Anwendungsfall darin, **eine Sitzung gezielt einem Fachthema zu widmen und alle zugehörigen Aufgaben von dort aus zu steuern**: gemeinsam die Codebasis erkunden, Geschäftsregeln schärfen oder einen HTML-Prototyp erstellen, in einem Schritt mehrere strukturierte Aufgaben auslösen und im selben Thread den Gesamtfortschritt verfolgen, Entscheidungen freigeben und Ergebnisse abnehmen.

Bevor Sie beginnen, benötigt Ihr Team mindestens eine aktive [Runtime](../configure/runtimes.md) sowie einen aktivierten [Agenten](../configure/agents.md).

## Sitzung starten

1. Öffnen Sie **My Sessions** in der linken Seitenleiste, klicken Sie auf die Schaltfläche für eine neue Sitzung (`+`) und wählen Sie einen Agenten.
2. Betrifft Ihre Diskussion eine bestimmte Codebasis, **wählen Sie unterhalb des Eingabefelds das Zielprojekt aus, bevor Sie die erste Nachricht senden** (das Projekt wird nach der ersten Nachricht fixiert; für ein anderes Projekt starten Sie eine neue Sitzung).
3. Geben Sie Ihre Frage oder Anforderung ein und senden Sie sie ab. Sie können Text, Bilder oder Dateien anhängen; Nachrichten, die während einer laufenden Antwort gesendet werden, reiht Studio automatisch ein.

![Neue Unterhaltung in My Sessions durch Auswahl von Agent und Projekt starten](https://static-docs.nocobase.com/v3/studio/sessions-start-en-20261225.webp)

```prompt
Erkläre mir, wie die Lieferantenbewertung in diesem Projekt aktuell berechnet wird. Stelle zuerst die bestehenden Regeln dar, ohne Code zu ändern.
```

Ein Klick auf **Ask Agent** oben rechts auf einer beliebigen Projekt- oder Aufgabenseite öffnet eine Sitzung, die den Kontext dieser Seite bereits vorlädt.

## Agenten oder Runtimes wechseln

Sie können die Ausführungsressourcen mitten in einer Sitzung anpassen, ohne den Gesprächsverlauf oder verknüpfte Aufgaben zu verlieren:

- **Runtime wählen**: Klicken Sie auf den Runtime-Namen neben dem Eingabefeld, wählen Sie eine andere aktive Maschine und bestätigen Sie. Liegen auf der bisherigen Maschine noch nicht gepushte lokale Änderungen vor, bitten Sie den Agenten vor dem Wechsel, den Branch zu pushen.
- **Agenten wechseln**: Warten Sie, bis der laufende Schritt und alle eingereihten Nachrichten abgeschlossen sind, und wechseln Sie dann zu einem anderen Modell oder Coding-Tool.
- **Ursprüngliche Runtime offline**: Standardmäßig wartet die Sitzung darauf, dass die ursprüngliche Maschine wieder online geht; über **Switch runtime** wechseln Sie sofort zu einem anderen verfügbaren Runner.
- **Keine Agenten verfügbar**: Prüfen Sie, ob eine Runtime online, das Coding-Tool angemeldet und der gewünschte Agent aktiviert ist.

## Aufgaben aus einer Sitzung erstellen

Sobald Geschäftsregeln, Abnahmekriterien (und gegebenenfalls ein HTML-Prototyp) stehen, bitten Sie den Runner-Agenten, die Diskussion in eine oder mehrere strukturierte Aufgaben umzuwandeln:

```prompt
Wandle die abgestimmten Bewertungsänderungen und die Regeln zur Bestellfreigabe in separate Aufgaben um und lasse sie zunächst ungestartet.
```

![Anforderungen mit einem Runner-Agenten besprechen, während das rechte Panel verknüpfte Aufgaben und Verbrauch verfolgt](https://static-docs.nocobase.com/v3/studio/sessions-active-en-20261225.webp)

- **Prüfen und starten**: Kontrollieren Sie erzeugte Titel, Regeln und Abnahmekriterien und klicken Sie auf **Start**, um sie an den Lead-Agenten zu übergeben – oder lassen Sie sie zum späteren Start im **Backlog**.
- **Bestehende Aufgaben verknüpfen**: Geben Sie `#<task-ID>` in einer Nachricht ein, um vorhandene Aufgaben in die Sitzung einzubinden (zum Beispiel `#PM-308 #PM-302 #PM-303`). Über das Eigenschaften-Panel einer Aufgabe springen Sie jederzeit zurück in die ursprüngliche Sitzung.
- **Sitzungen vs. formale Aufgaben**: Ein Runner-Agent kann innerhalb einer Sitzung Code prüfen und sogar bearbeiten (bitten Sie ausdrücklich darum, falls ein Branch gepusht oder ein PR geöffnet werden soll). Formale Produktänderungen sollten jedoch immer als Aufgaben angelegt werden, damit sie über Team-Boards, modellübergreifendes Review und [Abnahme und Merge](../use/accept.md) laufen.
- **Git-Anmeldedaten in Sitzungen**: Ist ein Projekt ausgewählt, nutzt der Agent **persönliche Git-Autorisierung → Team-/Organisationsverbindung** und ignoriert die lokale Git-Anmeldung des Runners. Vorhandene Anmeldedaten auf dem Runner werden nur verwendet, wenn kein Projekt gewählt ist oder auf nicht in Studio verbundene Repositories zugegriffen wird. Siehe [Reihenfolge der Git-Anmeldedaten](../configure/git.md#git-credential-order).

## Ausführungsdetails prüfen

Klappen Sie die Ausführungszusammenfassung oberhalb einer Agentenantwort auf (z. B. „Ran 3 commands“), um jeden ausgeführten Befehl, die Details der Tool-Aufrufe sowie die vom Agenten geladenen [Skills](../project/skills.md) einzusehen – so prüfen Sie mühelos, ob Team-Konventionen eingehalten wurden. Die rechte Seitenleiste summiert laufend den Token-Verbrauch und die geschätzten Kosten der Sitzung.

![Ausführungsschritte eines Agenten aufklappen, um Befehle und den Fortschritt verknüpfter Aufgaben zu prüfen](https://static-docs.nocobase.com/v3/studio/sessions-process-en-20261225.webp)

## Verknüpfte Aufgaben verwalten

Umfasst ein Fachthema mehrere Aufgaben, müssen Sie nicht zwischen Projektansichten und Aufgabenlisten hin- und herspringen – Sie behalten alles direkt in **My Sessions** im Blick:

- **Themenfortschritt auf einen Blick**: Die linke Sitzungsliste zeigt zu jeder Sitzung die Anzahl verknüpfter Aufgaben samt segmentierter Statusleiste (jedes Segment steht für den Status einer Aufgabe). Mit den Filtern **Needs me** und **In progress** oben konzentrieren Sie sich auf Themen, die aktuell auf Sie warten.
- **Zusammenfassung im Chat anfordern**: Bitten Sie den Runner-Agenten um eine Übersicht aller in der Sitzung verknüpften Aufgaben – was erledigt ist, was in Arbeit ist und was auf Ihre Entscheidung oder Abnahme wartet – samt empfohlenen nächsten Schritten.
- **Über die rechte Seitenleiste prüfen und abspringen**: Die rechte Seitenleiste führt jede mit dem Thema verknüpfte Aufgabe samt Live-Status (**In Review**, **In Progress**, **Done** usw.) auf. Klicken Sie auf eine Aufgabe für Details oder wechseln Sie direkt zur vollständigen Aufgabenseite, um eine Live-Vorschau zu öffnen, einen PR zu mergen oder die Laufhistorie anzusehen.

## Momentaufnahme teilen

Sitzungen sind standardmäßig privat und laufen unter Ihren eigenen Berechtigungen (aus einer Sitzung erstellte Aufgaben übernehmen die regulären Projektberechtigungen). Möchten Sie Teamkollegen eine Anforderungsdiskussion oder Fehleranalyse zur Durchsicht bereitstellen, klicken Sie oben rechts auf **More (`...`) › Share** und wählen bestimmte Mitglieder aus oder kopieren einen Freigabelink:

![Schreibgeschützte Sitzungs-Momentaufnahme mit ausgewählten Mitgliedern teilen oder Link kopieren](https://static-docs.nocobase.com/v3/studio/sessions-share-en-20261225.webp)

Empfänger erhalten eine schreibgeschützte Ansicht der Unterhaltung zum Zeitpunkt des Teilens (ohne einen eventuell noch laufenden Schritt). Spätere Nachrichten werden nicht automatisch sichtbar; teilen Sie die Sitzung einfach erneut, um die Momentaufnahme zu aktualisieren.

## Sitzungen archivieren

Archivieren Sie inaktive Sitzungen mit <kbd>E</kbd> und stellen Sie sie bei Bedarf jederzeit unten links unter **Archived** wieder her. Standardmäßig **löscht Studio archivierte Sitzungen nach 30 Tagen automatisch**. Halten Sie dauerhafte Geschäftsregeln und Entscheidungen daher in Aufgaben, in der [Wissensdatenbank](../project/knowledge-base.md) oder im [Projektgedächtnis](../project/project-memory.md) fest.
