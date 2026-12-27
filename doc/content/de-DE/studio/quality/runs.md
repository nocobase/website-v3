---
title: Tests ausführen
metaDescription: Prüfen Sie die Voraussetzungen, starten Sie manuelle oder geplante Qualitätstests über vier Testtypen, verfolgen Sie die parallele Ausführung der Dimensionen und behandeln Sie Blockaden oder Abbrüche.
---

Qualitätstests laufen entweder automatisch nach dem Zeitplan bzw. dem Aufgabenschwellenwert eines Projekts oder jederzeit manuell – etwa vor einem Release oder nach Abschluss einer kritischen Funktion. Nach dem Start laufen alle ausgewählten Dimensionen parallel auf verfügbaren Runnern und melden den Fortschritt live in die Testaufgabe zurück.

## Bevor Sie beginnen

Stellen Sie vor dem Start eines Tests sicher, dass die folgenden Voraussetzungen erfüllt sind:

- Das Projekt besitzt ein verbundenes Code-Repository und läuft unter Studio Enterprise Edition.
- Mindestens ein aktivierter Agent und eine aktive [Runtime](../configure/runtimes.md) stehen bereit.
- Bei manuellen Läufen verfügt der Auslöser über Projektzugriff sowie Berechtigungen zum Erstellen von Aufgaben, Ausführen von Qualitätstests und Hochladen von Anhängen. Geplante und automatische Läufe übernehmen die Berechtigungen des [für diesen Testtyp konfigurierten Verantwortlichen](settings.md#settings-by-test-type).

## Einen Test starten

Umfang und Standard-Auslöseregeln aller vier Testtypen sind unter [Vier Testtypen](overview.md#test-types) beschrieben. Die Möglichkeiten zum manuellen Start im Überblick:

| Testtyp | Manueller Start |
| --- | --- |
| Daily | Nur zeitgesteuert; um bestimmte Aufgaben sofort zu testen, starten Sie stattdessen einen Custom-Test |
| Release | Jederzeit verfügbar, sobald Aufgaben auf ein Release warten |
| Project | Jederzeit verfügbar – umfasst alle Kernszenarien und die gesamte Codebasis |
| Custom | Gezielte Auswahl abgeschlossener Aufgaben oder der gesamten Projekt-Codebasis samt individueller Dimensionsauswahl pro Lauf |

So starten Sie einen Test manuell:

1. Öffnen Sie den Tab **Quality** des Projekts (oder wechseln Sie über **Develop › Quality** in der Seitenleiste zum Projekt).
2. Klicken Sie auf **Run test** und wählen Sie **Release**, **Project** oder **Custom**.
3. Bei einem Custom-Test wählen Sie die abzudeckenden abgeschlossenen Aufgaben aus (oder die gesamte Projekt-Codebasis) und passen bei Bedarf die aktiven Dimensionen an.
4. Bestätigen Sie den Start und öffnen Sie die neu angelegte Testaufgabe, um die Ausführung zu verfolgen.

![Testumfang und Dimensionen beim Start eines Qualitätstests auswählen](https://static-docs.nocobase.com/studio-en-quality-new-20261111-normal-2x.webp)

Studio fixiert den Testumfang sowie die Skill-Version jeder Dimension genau im Moment der Testerstellung. Spätere Änderungen an den Qualitätseinstellungen des Projekts beeinflussen laufende Tests nicht; starten Sie einen neuen Test, um aktualisierte Umfänge oder Standards anzuwenden.

## Testfortschritt verfolgen

Sobald eine Testaufgabe erstellt ist, steuert Studio die Ausführung in vier Phasen:

1. Ermittelt den zu prüfenden Commit und überspringt automatisch Dimensionen, die von den Änderungen nicht betroffen sind.
2. Weist jeder aktiven Dimension einen Agenten zu und führt sie parallel auf Runnern aus.
3. Jede Dimension startet ihre eigene isolierte Testumgebung samt Testdaten, führt ihre Werkzeuge aus und übermittelt Rohdaten sowie Nachweise.
4. Sobald alle Dimensionen abgeschlossen sind, führt der Studio-Server die Ergebnisse in einem einzigen Lieferbericht zusammen.

Wichtige Details zur Ausführung:

- **Vorbereitung der Testdaten**: Bei Anwendungen mit vordefinierten Testdatensätzen lädt der Agent vor dem Start der isolierten Anwendung über `APP_TEST_DATA` das passende Datenset (z. B. `quality` für Berechtigungs- und Fachprüfungen oder `perf` für Performance-Lasttests).
- **Umfang funktionaler Tests**: Daily-, Release- und aufgabenbezogene Custom-Tests führen nur automatisierte Testdateien aus, die durch die zugehörigen PRs hinzugefügt oder geändert wurden (und protokollieren manuelle Verifikation, wenn keine Testdateien geändert wurden). Project-Tests und vollständige Custom-Tests führen die gesamte Testsuite aus.
- **Nur-Lese-Zugriff auf Produktcode**: Qualitätsläufe verändern niemals Produktcode. Unklare fachliche Erwartungen werden als **Questions** erfasst, und Prüfungen, die wegen fehlender Umgebung, Konten oder Daten blockiert sind, werden ausdrücklich mit Begründung als **Unverified** festgehalten.

Verfolgen Sie Status je Dimension, Anzahl geprüfter Punkte und Phasendauer in Echtzeit unter **Quality › Testing issues** oder [My tasks](../use/my-tasks.md). In der Karte der Testdatensätze in der Qualitätsübersicht öffnet **View all** die vollständige Liste für den aktuellen Filter.

![Liste der Testaufgaben mit Echtzeit-Ausführungsstatus über alle Dimensionen hinweg](https://static-docs.nocobase.com/studio-en-quality-runs-20261111-normal-2x.webp)

## Blockaden und Abbrüche behandeln

- **Blockaden lösen**: Pausiert ein Test aufgrund einer fehlenden aktiven Runtime, fehlender Projektberechtigung oder eines fehlenden Testkontos, stellen Sie die fehlende Voraussetzung bereit und antworten Sie in den Kommentaren der Testaufgabe, um fortzufahren. Fragen zu fachlichen Erwartungen beantwortet der Verantwortliche direkt unter [My tasks](../use/my-tasks.md) oder [Fortschritt verfolgen](../use/follow-progress.md).
- **Test abbrechen**: Wird ein laufender Test nicht mehr benötigt, brechen Sie die Testaufgabe direkt ab. Bereits von abgeschlossenen Dimensionen eingereichte Ergebnisse bleiben erhalten, während unvollständige Dimensionen als **Cancelled** markiert werden.

Sobald der Lauf beendet ist, prüfen Sie die Nachweise unter [Testberichte](reports.md) und steuern die Behebung der Befunde.
