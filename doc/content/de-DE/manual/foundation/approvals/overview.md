---
title: Übersicht
description: Erfahren Sie, wofür Freigaben gedacht sind und wie sie ablaufen, worin sich Community und Pro unterscheiden, wie Sie starten und welche Kapitel für Ihre Rolle relevant sind.
---

NocoBase 3 bringt ein integriertes Enterprise-Freigabesystem mit. Jede Freigabe verfügt über ein eigenes Formular und kann nahtlos mit Geschäftsdaten zusammenarbeiten. Anträge werden anhand von Organisationsstruktur und Geschäftsbedingungen gesteuert, und der Server setzt die Feldberechtigungen jedes Schritts konsequent durch. Da Abläufe versioniert sind, stört die Einführung einer neuen Version keine laufenden Anträge.

Mehrstufige Bedingungsverzweigungen, Rollenberechtigungen und Datenverknüpfungen Knoten für Knoten zu konfigurieren, ist langwierig und fehleranfällig. NocoBase 3 verbindet Freigaben daher mit Agenten-Orchestrierung: Sie beschreiben Ihre Geschäftsregeln in natürlicher Sprache, und ein Agent erstellt Formular, Ablauf, Feldberechtigungen sowie automatisierte Tests, die anschließend von einem Administrator geprüft und aktiviert werden.

![Der Freigabe-Designer mit aktueller Version, betragsabhängiger Verzweigung sowie Einstellungen für Freigebende und Freigabemethode](https://static-docs.nocobase.com/v3/manual/foundation/approvals/designer-flow-20261231.webp)

## Wann sich Freigaben eignen

Urlaub, Spesen, Beschaffungen, Verträge und Siegelfreigaben lassen sich ideal über Freigaben abbilden. Sie sind die richtige Wahl, sobald mindestens einer der folgenden Punkte zutrifft:

- Eine oder mehrere Personen bestätigen schrittweise, und ihre Kommentare sowie Zeitstempel müssen revisionssicher festgehalten werden.
- Die Regeln hängen von Bedingungen ab – etwa einer zusätzlichen Finanzprüfung ab einem bestimmten Betrag.
- Jeder Schritt sieht oder ändert andere Inhalte – zum Beispiel darf nur die Finanzabteilung den Betrag anpassen.
- Das Ergebnis soll Geschäftsdaten aktualisieren, etwa ein Budget nach erfolgter Beschaffungsfreigabe belasten.

Wenn lediglich eine einzelne Person einen Datensatz als bestätigt markiert, genügt ein Statusfeld in der Geschäftstabelle.

## Funktionsweise von Freigaben

- **Eine Engine, zwei Arbeitsweisen**: Community und Pro nutzen dieselbe Freigabe-Engine und dasselbe Freigabepaket-Format. Community setzt auf einen lokalen Agenten im Anwendungs-Repository mit Git-Auslieferung; Pro ergänzt denselben Kern um den visuellen Ablauf-Designer im Browser, den Online-Agenten und Enterprise-Funktionen für die Zusammenarbeit.
- **Agenten-Orchestrierung**: Beschreiben Sie Geschäftsanforderungen in natürlicher Sprache, und ein lokaler oder Online-Agent entwirft Formular, Ablauf, Bearbeiter und Feldberechtigungen, führt Prüfungen und Tests aus und übergibt das Ergebnis zur Abnahme.
- **Einmal genutzte Versionen bleiben unverändert**: Sobald zu einer Version ein Antrag eingegangen ist, lässt sie sich nicht mehr ändern; Anpassungen landen in einer neuen Version. Bereits gestartete Anträge laufen nach ihren ursprünglichen Regeln zu Ende.
- **Ereignisse und Geschäftsdaten**: Antragsdaten werden getrennt gespeichert, sodass zuvor keine Geschäftstabelle nötig ist. Bei Bedarf lesen oder schreiben Ereignisse Geschäftsdaten beim Einreichen, Freigeben oder Stornieren. Die Community-Edition unterstützt das Erstellen und Ausführen grundlegender Ereignisse auf lokalen Tabellen und synchronen Serverfunktionen über einen lokalen Agenten und bietet in **Flow design** eine schreibgeschützte Ansicht **Events**; Pro ergänzt die Erstellung mit dem Online-Agenten, externes DB-Zurückschreiben und asynchrone externe Synchronisierung.
- **Menschen treffen die Entscheidungen**: Ein Agent kann Freigaben erstellen, ändern und testen. Das Aktivieren einer Freigabe, das Einschalten einer neuen Version sowie das Freigeben oder Ablehnen eines Antrags bleiben stets Menschen vorbehalten.

Details zum Aufbau von Freigabepaketen, zu Daten- und Berechtigungsgarantien sowie zu CLI-Grenzen finden Sie unter [Entwickeln › Definition](../../../develop/app/approvals/definition.md).

## Community und Pro

Die Standard-Anwendungsvorlage enthält Community-Freigaben. Pro erweitert sie um den visuellen Designer, den Online-Agenten und weiterführende Zusammenarbeitsfunktionen. Beide Editionen teilen sich dieselbe Freigabe-Engine und dasselbe Datenformat – ein Upgrade gelingt reibungslos unter Erhalt aller bestehenden Freigaben und Anträge.

| Funktion | Community | Erweiterung durch Pro |
| --- | --- | --- |
| Erstellung | Lokaler Agent | Designer, Online-Agent |
| Ablaufknoten | Start, Freigabe, Bearbeitung, Verzweigung, Kopie | Parallele Freigabe, Unterablauf |
| Testen | Lokale Prüfungen und Tests | Simulation, Online-Testläufe |
| Bearbeiter | Rollen, Personen, Antragsteller; mit dem Abteilungs-Plugin auch Abteilungen und Führungskräfte (direkte Führungskräfte erfordern die Enterprise-Edition) | Personen aus Formularfeldern, visuelle Bearbeiterauswahl |
| Mehrere Freigebende | Beliebige Person, alle, der Reihe nach | Nach Quote oder Anzahl, Zusammenfassen doppelter Schritte |
| Vakanter Bearbeiter | Aktion schlägt fehl | Weiterleitung an Administrator, automatische Freigabe |
| Bearbeitung | Freigeben, ablehnen, zurückweisen, kommentieren | Weiterleiten, Mitzeichner hinzufügen, erinnern, vertreten |
| Ereignisse | Grundlegende Ereignisse erstellen und ausführen, schreibgeschützte Ereignisansicht | Online-Agent, externes DB-Zurückschreiben, asynchrone Synchronisierung |
| Ausgabe | Online ansehen | Drucken, Word-Vorlagen, CSV |
| Versionen | Verlauf, kopieren (für Personen), wechseln, löschen | Vergleichen, importieren, exportieren |
| Administration | Alle ansehen, abbrechen | Neu zuweisen, zuweisen, Unterablauf-Probleme beheben, Aufgaben übergeben |
| Benachrichtigungen | Anwendungsstandards (folgen aktivierten Kanälen) | Abweichungen je Ablauf und Knoten |

## Erste Schritte

1. **Bedarf beschreiben**: Teilen Sie dem Agenten mit, wer Anträge startet, wer freigibt und unter welchen Bedingungen, und lassen Sie ihn [die Freigabe erstellen](quickstart.md).
2. **Ablauf verfeinern**: Bitten Sie [den Agenten um weitere Anpassungen](agent.md) oder nehmen Sie Änderungen direkt im Pro-[Designer](config.md) vor.
3. **Prüfen und aktivieren**: Kontrollieren Sie Ablauf, Bearbeiter und Testergebnisse und [aktivieren Sie die Freigabe](config.md#versionskontrolle).
4. **Anträge starten und bearbeiten**: Antragstellende und Bearbeiter arbeiten im [Freigabecenter](center.md).

## Leseempfehlungen nach Rolle

| Rolle | Empfohlene Kapitel |
| --- | --- |
| Neu bei Freigaben | [Schnellstart](quickstart.md) |
| Ablaufdesigner | [Mit Agenten arbeiten](agent.md), [Freigabekonfiguration](config.md), [Knotentypen](nodes.md) |
| Antragsteller und Bearbeiter | [Freigabecenter](center.md) |
| Freigabeadministratoren | [Freigabeverwaltung](manage.md), [FAQ](faq.md) |
| Anwendungs- und Plugin-Entwickler | [Entwickeln › Definition](../../../develop/app/approvals/definition.md), [Erweiterungsentwicklung](../../../develop/app/approvals/extensions.md) |
