---
title: Qualitätsübersicht
metaDescription: Erfahren Sie, wie Studio Quality in der Enterprise Edition Projekte kontinuierlich über vier Testtypen und sechs Dimensionen prüft, Kernszenarien pflegt und PR-Prüfungen ergänzt.
---

Mit **Quality** (Qualitätsmanagement) überprüfen Teams jedes Projekt fortlaufend anhand klarer, messbarer Standards. Agenten führen etablierte Testwerkzeuge in isolierten Umgebungen aus, der Studio-Server wertet die Rohausgaben der Werkzeuge direkt aus (JUnit, SARIF, Abhängigkeitsaudits, Lighthouse und weitere), erstellt daraus Liefer- und Dimensionsberichte und bündelt Befunde nach ihrer Grundursache in Folgeaufgaben, die nachfolgende Tests nach dem Merge erneut verifizieren.

Das Qualitätsmanagement steht in Studio **Enterprise Edition** zur Verfügung. Sie erreichen es über **Develop › Quality** in der Seitenleiste oder über den Tab **Quality** in jedem Projekt, gegliedert in sechs Ansichten: **Overview**, **Testing issues**, **Core scenarios**, **Follow-ups**, **Metrics** und **Settings**.

![Durchgängiger Ablauf des Qualitätstests](https://static-docs.nocobase.com/studio-guide-flow-en-20261127-9b41b1faf872.svg)

![7-, 30- oder 90-Tage-Zeitraum wählen, um Testvolumen, offene Befunde und Erfolgsquoten-Trends zu verfolgen](https://static-docs.nocobase.com/studio-guide-en-quality-20261127-974c6ade0ca0.webp)

<span id="test-types"></span>

## Vier Testtypen

Jeder Testlauf legt eine Testaufgabe an. Jede Dimension bereitet auf einem Runner ihre eigene isolierte Umgebung samt Testdaten vor, läuft parallel ab und liefert ihre Ergebnisse für einen gemeinsamen Lieferbericht zurück:

| Typ | Umfang | Auslöser |
| --- | --- | --- |
| Daily | Kürzlich abgeschlossene Fachaufgaben, die noch nicht getestet wurden | Läuft nach täglichem Zeitplan, sobald abgeschlossene Aufgaben den konfigurierten Schwellenwert erreichen |
| Release | Ausstehende Aufgaben, die noch nicht produktiv ausgeliefert wurden | Manueller Start oder automatisch, sobald neu ausstehende Aufgaben die konfigurierte Anzahl erreichen |
| Project | Kernszenarien und gesamte Codebasis des Projekts | Manueller Start oder wöchentlicher bzw. monatlicher Zeitplan |
| Custom | Manuell ausgewählte abgeschlossene Aufgaben oder die gesamte Projekt-Codebasis | Manueller Start mit individueller Dimensionsauswahl pro Lauf |

Wie Sie automatische Auslöser aktivieren, erfahren Sie unter [Qualitätseinstellungen](settings.md#settings-by-test-type). Wie Sie Tests manuell starten und Läufe verfolgen, lesen Sie unter [Tests ausführen](runs.md).

<span id="six-dimensions"></span>

## Sechs Dimensionen

Studio bringt sechs integrierte Dimensionen mit – Funktionalität, Berechtigungen, Sicherheit, Performance, Codequalität und Benutzererfahrung –, jeweils mit klaren Standard-Abnahmekriterien und echten Testwerkzeugen. Prüfungen, die wegen fehlender Umgebung, fehlender Konten oder fehlender Daten nicht laufen können, werden transparent als **Unverified** ausgewiesen und niemals als bestanden gewertet. Projekte können Standards in den [Qualitätseinstellungen](settings.md#customize-dimension-standards) anpassen, indem sie den Skill einer Dimension ersetzen oder eigene Dimensionen hinzufügen.

| Dimension | Was geprüft wird | Standard-Abnahmekriterien | Primäre Werkzeuge |
| --- | --- | --- | --- |
| Functional (Funktionalität) | Fachliche Aufgabenszenarien, Kernszenarien und automatisierte Testsuiten | Fehlgeschlagene Aufgabenszenarien = 0; fehlgeschlagene Kernszenarien = 0; durch Produktfehler verursachte Testfehler = 0 | Vitest, Playwright, Browser |
| Permissions (Berechtigungen) | Blockierung ohne Authentifizierung, unbefugter Lese-/Schreibzugriff zwischen Rollen, Positivkontrollen und Berechtigungsdeklarationen von Endpunkten | Unauthentifizierte Umgehungen = 0; unbefugte Lesezugriffe = 0; unbefugte Schreibzugriffe = 0; fehlgeschlagene Positivkontrollen = 0; nicht deklarierte Endpunkte = 0 | Universelle Berechtigungs-Engine, Vitest |
| Security (Sicherheit) | Schwachstellen in Abhängigkeiten, offengelegte Geheimnisse in Code und Git-Historie, Quellcode-Sicherheitsprüfung und API-Antwort-Scans | Kritische/hohe Schwachstellen in Abhängigkeiten = 0; offengelegte Geheimnisse = 0; kritische/hohe Befunde im Quellcode = 0; hohe passive Scan-Warnungen = 0 | pnpm audit, gitleaks, Agent, OWASP ZAP |
| Performance | Größe des initialen Seiten-Bundles, API-P95-Latenz und Antwortgröße, SQL-Abfragen pro Anfrage sowie langsame Abfragen | Initiales JS ≤ 2 MB; API-P95 ≤ 500 ms (10 Stichproben pro Endpunkt); API-Antwortkörper ≤ 500 KB; SQL-Abfragen pro Anfrage ≤ 20; langsamste SQL-Abfrage ≤ 50 ms (`EXPLAIN`) | Lighthouse, autocannon, PostgreSQL |
| Code quality (Codequalität) | Code-Duplikatquote, Funktionen mit hoher kognitiver Komplexität, ungenutzte Dateien und Abhängigkeiten, zirkuläre Abhängigkeiten sowie Moduldesign-Review | Duplikate ≤ 3 %; neue Funktionen mit kognitiver Komplexität > 15 = 0 (> 50 als kritisch markiert); neue ungenutzte Dateien = 0; neue ungenutzte Abhängigkeiten = 0; neue zirkuläre Abhängigkeiten = 0; schwerwiegende Agenten-Review-Befunde = 0 | jscpd, eslint-plugin-sonarjs, knip, dependency-cruiser, Agent |
| User experience (Benutzererfahrung) | UI-Standards für Desktop und Mobilgeräte, Interaktionsqualität und Barrierefreiheit | Prüfung gegen Projekt-UI-Standards mit Reproduktionsschritten und Screenshots; **Must**-Verstöße auf derselben Seite werden zu einem Defekt gebündelt, während **Should**-Empfehlungen im Bericht erscheinen | Browser, axe |

Weitere Hinweise:

- **Isolation von Sicherheitstests**: Sicherheitsscans laufen ausschließlich gegen die eigens für den Test hochgefahrene isolierte Umgebung und berühren niemals Ihre produktiven oder internen Teamsysteme. Umgehungen der Zugriffskontrolle werden in der Dimension Berechtigungen abgedeckt.
- **Baseline für Codequalität**: Studio vergleicht gegen einen Baseline-Commit, um neu eingeführte Probleme zu erkennen, verfolgt bestehende technische Schulden aber weiterhin im Bericht und in Code-Bereinigungsaufgaben. Beim allerersten Test ohne vorherige Baseline gelten alle Befunde als neu. Linting und Typprüfung übernimmt die Repository-CI.

<span id="scenarios"></span>

## Kernszenarien

Jedes Kernszenario beschreibt ein kritisches Geschäftsziel und das erwartete Ergebnis – beispielsweise „Gesperrte Lieferanten können keine neuen Bestellungen anlegen.“ Öffnen Sie **Quality › Core scenarios** in Ihrem Projekt, um alle Szenarien nach Fachmodul samt erwartetem Ergebnis und letztem Prüfstatus durchzusehen.

![Kernszenarien nach Modul gegliedert mit aktuellem Prüfstatus](https://static-docs.nocobase.com/studio-en-quality-scenarios-20261111-normal-2x.webp)

Kernszenarien liegen unter `.nb-studio/scenarios/` direkt im Projekt-Repository, sodass sie gemeinsam mit dem Anwendungscode im Code-Review geprüft und versioniert werden.

<span id="maintain-core-scenarios"></span>

## Kernszenarien pflegen

Der Szenariobestand unter `.nb-studio/scenarios/` entwickelt sich im täglichen Entwicklungs- und Testbetrieb laufend weiter:

- **Durchsuchen und prüfen**: Öffnen Sie **Quality › Core scenarios**, um alle Szenarien, erwarteten Ergebnisse und jüngsten Prüfergebnisse nach Modul gruppiert einzusehen.
- **Automatisch synchron halten**: Agenten aktualisieren betroffene Szenarien während regulärer Entwicklungsaufgaben; Projekttests ergänzen fehlende Szenarien und bereinigen veraltete Einträge automatisch.
- **Verbindliche Geschäftsregeln explizit ergänzen**: Immer wenn eine wichtige Compliance-Anforderung oder ein kritischer Randfall hinzukommt, benennen Sie ihn in der Aufgabenbeschreibung oder im Kommentar, damit der Agent ihn für laufende Regressionstests in den Bestand der Kernszenarien aufnimmt.

Welche Sprache für neu erzeugte Szenariobeschreibungen verwendet wird, legen Sie in den [Qualitätseinstellungen](settings.md#scenario-language) fest.

## Wie Quality PR-Prüfungen ergänzt

- **PR-Prüfungen und CI**: Schnelle Prüfungen auf einem einzelnen Pull Request – Typprüfung, Linting, Unit-Tests und Build-Validierung vor dem Merge, um den Hauptbranch stabil zu halten. Siehe [Prüfungen](../configure/checks.md).
- **Quality**: Systemweite Verifikation nach dem Zusammenführen mehrerer Aufgaben oder vor einem Release – inklusive durchgängiger Geschäftsabläufe, rollenübergreifender Berechtigungsprüfungen, Sicherheitsscans, echter Performance-Lasttests und UX-Audits samt nachverfolgten Folgeaufgaben und Trendmetriken.

So starten Sie in drei Schritten:

1. Konfigurieren Sie Auslöser und Dimensionen in den [Qualitätseinstellungen](settings.md) (automatische Auslöser sind bei neuen Projekten standardmäßig deaktiviert).
2. Starten Sie Ihren ersten Lauf und verfolgen Sie die Ausführung unter [Tests ausführen](runs.md).
3. Prüfen Sie die Nachweise, nehmen Sie den Lauf ab und arbeiten Sie Befunde über [Testberichte](reports.md) ab.
