---
title: Fragen Sie zuerst Ihren Coding-Agenten
metaDescription: Bei Fragen zu NocoBase, Fehlermeldungen, Analysen Ihrer Anwendung oder Anpassungen an Konfiguration und Layout ist der Coding-Agent in Ihrem Projektverzeichnis immer die erste Anlaufstelle.
---

Wenn Sie eine NocoBase-Anwendung entwickeln oder pflegen, gilt eine einfache Grundregel: **Immer wenn etwas unklar ist, Sie eine Einstellung nicht finden, ein Fehler auftritt oder Sie das Verhalten der Anwendung ändern möchten, fragen Sie zuerst den Coding-Agenten in Ihrem Projektverzeichnis.**

Ihr Repository enthält bereits alle Projektkonventionen, Skills, Quelltexte, Konfigurationsdateien und Laufzeitprotokolle. Da der Coding-Agent sowohl Ihre exakte NocoBase-Version als auch den aktuellen Zustand Ihrer Anwendung kennt, passen seine Antworten direkt zu Ihrem Projekt statt auf pauschalen Vermutungen zu beruhen.

## Wann Sie zuerst fragen sollten

Formulieren Sie Ihr Anliegen einfach in natürlicher Sprache – Sie müssen weder Paketnamen noch CLI-Befehle auswendig kennen:

### 1. Prüfen, ob etwas unterstützt wird und wie es konfiguriert wird

```prompt
Unterstützt NocoBase Microsoft Entra ID SSO? Welche Zugangsdaten muss ich vorab in Entra anlegen? Bitte nur antworten – noch keine Dateien bearbeiten.
```

```prompt
Ich möchte diese Anwendung von SQLite auf PostgreSQL umstellen. Was muss geändert werden und wie migriere ich die vorhandenen Daten? Nenne mir zuerst die Schritte.
```

### 2. Aktuellen Zustand Ihrer Anwendung prüfen

```prompt
Untersuche dieses Projekt und zeige mir, welche integrierten Plugins aktiviert sind und welche Seiten, Aktionen und Zeilenbereiche die Rolle sales_rep aktuell unter Orders hat.
```

### 3. Fehler oder unerwartete Berechtigungen analysieren

Fügen Sie die genaue Fehlermeldung, das Terminal-Log oder einen Screenshot ein und lassen Sie den Agenten die Ursache in Code und Konfiguration nachverfolgen:

```prompt
Wenn ich mich als Vertriebsmitarbeiter anmelde und die Seite Orders öffne, erscheint ein 403-Fehler. Hier ist das Server-Log: <Fehler einfügen>.
Finde die Ursache heraus und erkläre den Lösungsvorschlag, bevor du Code änderst.
```

### 4. Layout ändern, Daten importieren oder Wartungsaufgaben ausführen

```prompt
Ich möchte die standardmäßige linke Seitenleiste durch eine obere Navigationsleiste ersetzen und das Erscheinungsbild auf eine dunkelblaue Enterprise-Farbpalette umstellen. Schlage zuerst einen Plan vor.
```

```prompt
Ich habe unsere Mitarbeiterliste als org-roster.csv im Projektverzeichnis abgelegt. Prüfe die Spalten und zeige mir eine Importvorschau, bevor etwas in Abteilungen und Benutzer geschrieben wird.
```

## Drei bewährte Gewohnheiten

1. **Zuerst schreibgeschützt fragen**: Schließen Sie Analyse- oder Fehlerfragen mit **„Bitte zuerst nur antworten bzw. analysieren – noch keine Dateien ändern“** ab, damit der Agent das Problem untersucht, bevor er Änderungen vornimmt.
2. **Bei Fehlern drei Fakten nennen**: **verwendetes Konto + genaue Schritte + Fehlermeldung oder Screenshot**. Damit lässt sich die Ursache meist in einem einzigen Durchlauf eingrenzen.
3. **Geheimnisse aus dem Chat heraushalten**: Fügen Sie niemals Datenbankpasswörter, LLM-API-Schlüssel oder SSO-Secrets in Prompts ein. Fragen Sie den Agenten, welche Konfigurationsdatei oder Umgebungsvariable gesetzt werden muss, und tragen Sie die Werte selbst ein.

## Nächste Schritte

- Lernen Sie den gesamten Zyklus aus Prototyping, Iteration und modellübergreifendem Review kennen: [Kontinuierliche Entwicklung und Zusammenarbeit](workflow.md)
- Erfahren Sie, wie integrierte Funktionen wiederverwendet und angepasst werden: [Integrierte Funktionen wiederverwenden und anpassen](built-in-capabilities.md)
- Greifen Sie auf sofort einsetzbare Vorlagen pro Arbeitsschritt zurück: [Häufige Prompts](prompts.md)
