---
title: Testberichte
metaDescription: Bewerten Sie Qualitäts-Lieferberichte und Dimensionsnachweise, nehmen Sie Testläufe ab, steuern Sie Folgeaufgaben bis zum Nachtest und überwachen Sie Qualitätstrends.
---

Nach Abschluss jedes Qualitätstests kompiliert der Studio-Server die Rohausgaben der Werkzeuge direkt zu einem übergeordneten Lieferbericht sowie detaillierten Dimensionsberichten und bündelt Befunde automatisch nach ihrer Grundursache in Folgeaufgaben, um den Kreislauf von Prüfung bis Behebung zu schließen.

## Ergebnisse im Lieferbericht

Öffnen Sie einen abgeschlossenen Lauf unter **Quality › Testing issues**, um den Lieferbericht oben in der Aufgabe zu lesen. Prüfen Sie Testumfang, getesteten Commit und beteiligte Dimensionen und bewerten Sie anschließend das Gesamturteil jeder Dimension:

![Lieferbericht prüfen und Test abnehmen oder Änderungen anfordern](https://static-docs.nocobase.com/studio-en-quality-report-20261111-normal-2x.webp)

| Urteil der Dimension | Bedeutung |
| --- | --- |
| Passed | Jede Prüfung wurde ausgeführt und hat ihre Abnahmekriterien erfüllt |
| Issues found | Mindestens eine Prüfung hat den Standard verfehlt |
| Partially unverified | Es wurden keine Fehler gefunden, aber einige Prüfungen konnten wegen fehlender Umgebung, Daten oder Werkzeugausgaben nicht abgeschlossen werden |
| Unverified | Für diese Dimension wurden keine verwertbaren Testergebnisse erzeugt |

Ein fehlendes Ergebnis bedeutet niemals Fehlerfreiheit. Weder **Unverified** noch **Not applicable** werden jemals als bestanden gewertet.

## Dimensionsdetails und Nachweise

Klicken Sie im Lieferbericht auf eine beliebige Dimension, um ihren Detailbericht und die angehängten Rohdaten einzusehen:

| Dimension | Inhalt des Detailberichts |
| --- | --- |
| Functional (Funktionalität) | Ergebnisse der Aufgabenprüfung, Kernszenarien, automatisierten Tests sowie Ursachenanalyse bei Fehlschlägen (mit Unterscheidung zwischen automatisierter Testabdeckung und direkter Agentenprüfung) |
| Permissions (Berechtigungen) | Befunde zu unbefugtem Zugriff, Request-/Response-Nachweise, nicht verifizierte Prüfungen samt Begründung, Rollen-/Identitätsabdeckung sowie Vergleich zum vorherigen Lauf |
| Security (Sicherheit) | Abhängigkeitsaudit und Sicherheitshinweise, Funde aus Secret-Scans, Befunde des Quellcode-Sicherheitsreviews und passive Scan-Warnungen aus OWASP ZAP |
| Performance | Seitenlade-Metriken, API-Latenz- und Payload-Messungen, Datenbankabfragezahlen und -laufzeiten sowie Budgetüberschreitungen |
| Code quality (Codequalität) | Gesamtbefunde und Aufschlüsselung nach Kategorien sowie neu eingeführte und behobene Probleme im Vergleich zum Baseline-Commit |
| User experience (Benutzererfahrung) | Anzahl bestandener, fehlgeschlagener und nicht verifizierter Seiten; beim Aufklappen einer Seite erscheinen verletzte Regeln, Messwerte, kommentierte Screenshots und Korrekturvorschläge |

Berichte enthalten außerdem eine Zeitaufschlüsselung mit der Dauer je Phase, den größten Engpässen und belegten Empfehlungen zur Beschleunigung künftiger Läufe. Bei Projekt- und vollständigen Custom-Tests zeigt der Tab **Scenarios** im Funktionalitätsbericht alle in diesem Lauf hinzugefügten, geänderten oder entfernten Kernszenarien (oder den Anfangsbestand beim ersten Test).

![Detaillierte Dimensionsbefunde und Rohdaten-Nachweise prüfen](https://static-docs.nocobase.com/studio-en-quality-dimension-20261111-normal-2x.webp)

Klappen Sie ein beliebiges Szenario oder einen Prüfpunkt auf, um das Einzelergebnis zu sehen:

- **Passed**: Messnachweise bestätigen das erwartete Verhalten.
- **Failed**: Das beobachtete Verhalten weicht von der Erwartung ab – inklusive Beschreibung und Reproduktionsnachweis.
- **Unverified**: Eine fehlende Umgebung, ein fehlendes Testkonto oder fehlende Vorbedingungen verhinderten die Prüfung.
- **Not applicable**: Außerhalb des Umfangs dieses Laufs; zählt weder als bestanden noch als fehlgeschlagen.

## Testergebnisse abnehmen

Sobald Sie geprüft haben, dass der Testumfang vollständig ist, zentrale Nachweise belastbar sind und jeder Befund durch eine Folgeaufgabe nachverfolgt wird, klicken Sie in der Testaufgabe auf **Accept**. Fehlen wichtige Szenarien oder Nachweise, fordern Sie Änderungen an und erläutern Sie, was ergänzt werden muss.

Mit der Abnahme einer Testaufgabe bestätigen Sie die Ergebnisse des Testlaufs – sie bedeutet nicht, dass die verknüpften Folgeaufgaben bereits behoben sind.

<span id="follow-ups"></span>

## Folgeaufgaben und Nachtests

Befunde werden nach Grundursache gruppiert und automatisch als Folgeaufgaben mit Rückverweis auf den auslösenden Test und die jeweilige Dimension angelegt – gebündelt unter **Quality › Follow-ups**. Neue Folgeaufgaben werden automatisch dem Verantwortlichen der Testaufgabe zugewiesen, sodass sie unmittelbar in den regulären Entwicklungs- und Review-Workflow gelangen.

![Folgeaufgaben mit direkter Verknüpfung zu Ursprungstests und Dimensionen](https://static-docs.nocobase.com/studio-en-quality-follow-ups-20261111-normal-2x.webp)

| Typ der Folgeaufgabe | Was verfolgt wird |
| --- | --- |
| Defect | Bestätigter Funktionsfehler, unbefugter Zugriff, Sicherheitsrisiko oder Verstoß gegen verbindliche UX-Regeln samt Reproduktionsnachweis |
| Question | Unklare Geschäftsregel oder offenes Sollverhalten, das eine menschliche Entscheidung erfordert |
| Test data | Fehlende Konten, Rollen oder Geschäftsdatensätze, damit nicht verifizierte Prüfungen beim nächsten Mal laufen können |
| Code cleanup | Neue oder bestehende Funktionen mit hoher Komplexität, doppelter Code, ungenutzter Code und zirkuläre Abhängigkeiten |
| Performance | Seiten, Endpunkte oder langsame SQL-Abfragen außerhalb des Budgets, gruppiert nach gemeinsamer Ursache |
| Dependencies | Verwundbare Pakete, nach Abhängigkeit gruppiert für Upgrade oder Ersatz |

Deckt eine offene Folgeaufgabe bereits dieselbe Grundursache ab, verwendet Studio sie wieder, statt ein Duplikat anzulegen. Entscheidet das Team, dass ein Befund keine Änderung erfordert, brechen Sie die Folgeaufgabe mit einer klaren Begründung ab – der Testbericht führt den Eintrag getrennt samt Abbruchhinweis auf und schließt ihn aus den Fehlerzahlen aus.

Ablauf von Behebung und Nachtest:

1. Implementieren, reviewen und mergen Sie den Fix in der Folgeaufgabe.
2. Führen Sie einen Release-, Project- oder Custom-Test für den betroffenen Bereich aus.
3. Prüfen Sie in den Ergebnissen des neuen Laufs, dass das ursprüngliche Szenario bzw. der Befund nun besteht.

Das Schließen oder Abbrechen einer Folgeaufgabe verändert niemals historische Testberichte; frühere Berichte bewahren ihre ursprünglich gemessenen Nachweise, während Korrekturen in nachfolgenden Testläufen sichtbar werden.

<span id="metrics"></span>

## Metriken und Trends

Öffnen Sie **Quality › Metrics** und filtern Sie nach Testtyp, um die Entwicklung der Kernmetriken über alle sechs Dimensionen hinweg anhand der jüngsten Läufe zu verfolgen. Klicken Sie auf eine beliebige Metrik, um direkt zu den zugrunde liegenden Testaufgaben, Szenarien oder Folgeaufgaben zu springen.

![Dimensionsmetriken und Trends über die letzten zehn Läufe, gefiltert nach Testtyp](https://static-docs.nocobase.com/studio-en-qualitymetrics-20261218-814c3d81ee.webp)
