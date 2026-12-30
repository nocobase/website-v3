---
title: "Evaluierungen"
description: "NocoSupport prüft mit festen Eval-Sets an realen Fällen, wie zuverlässig die einzelnen Skills des Agenten arbeiten: Sehen Sie die Ergebnisse auf der Seite Evaluations ein, vergleichen Sie sie mit früheren Evaluierungen und starten Sie Läufe direkt in der Oberfläche oder über die Befehlszeile."
---

Vor und nach Änderungen an einem Skill oder einem Modellwechsel können Sie mit **Evaluations** überprüfen, wie zuverlässig der Agent arbeitet. Jeder Skill besitzt ein festes **Eval set** mit Fällen aus realen Tickets – zum Beispiel, welche Tags die Triage vergeben soll, welche Fragen automatische Antworten an einen Menschen übergeben müssen und welche Quellen die Untersuchung finden muss. Die Eval-Sets liegen im Code-Repository unter `ai/evals/`.

## Die Seite Evaluations

Sie finden die Übersicht unter **System settings › AI › Evaluations**. Jedes Eval-Set zeigt, was geprüft wird, welche Fälle enthalten sind und welche Ergebnisse die einzelnen Evaluierungen erzielt haben:

- **Pass rate**: Anteil der Fälle, die in jedem Durchlauf korrekt bewertet wurden. Eine Evaluierung gilt erst als bestanden, wenn sie den Schwellenwert erreicht (zum Beispiel 90 %).
- **Single-attempt pass rate**: Anteil der korrekt bewerteten Einzeldurchläufe über alle Durchläufe aller Fälle hinweg.
- **Size**: Anzahl der Fälle und Anzahl der Durchläufe pro Fall.
- **Model**- und **Skill**-Version: welches Modell und welche Version des Skills bei der Evaluierung verwendet wurden.

Öffnen Sie eine Evaluierung, um das Ergebnis jedes einzelnen Durchlaufs pro Fall sowie **Against the evaluation before** einzusehen: Haben sich Modell, Skill-Version oder Eval-Set seit dem letzten Lauf geändert, wird dies markiert, damit Sie Veränderungen direkt zuordnen können.

Ist das Modell nicht verfügbar (etwa wegen eines Konfigurations-, Schlüssel- oder Kontingentproblems), wird die Evaluierung als **Unverified** markiert und erhält keine Bewertung.

![Die Seite Evaluations mit der aktuellen Bestehensquote jedes Skills und früheren Evaluierungen](https://static-docs.nocobase.com/v3/apps/support/evaluations.webp)

## Evaluierungen ausführen

Personen mit der Berechtigung **Run evaluations** können eine Evaluierung direkt auf der Seite **Evaluations** starten: Wählen Sie ein Modell und legen Sie fest, wie viele Durchläufe pro Fall ausgeführt werden sollen (1 bis 10). Standardmäßig verfügen nur Supervisoren über diese Berechtigung.

Entwicklerinnen und Entwickler können Evaluierungen auch über die Befehlszeile starten, zum Beispiel:

```bash
pnpm nocobase app eval-triage --runs 3
```

Jeder Skill hat einen eigenen Befehl: `eval-triage`, `eval-auto-reply`, `eval-grouping`, `eval-group-brief`, `eval-insight`, `eval-translation`, `eval-brief`, `eval-reply-draft`, `eval-assistant` und `eval-investigation`. Die Ergebnisse erscheinen ebenfalls auf der Seite **Evaluations**.

Evaluierungen rufen das produktive Modell auf und werden nach Verbrauch abgerechnet.

## Wann sich eine Evaluierung empfiehlt

- **Vor und nach der Anpassung eines Skills**: Führen Sie vor Änderungen unter **System settings › AI › Skills** einen Lauf durch und vergleichen Sie ihn anschließend mit einem zweiten Lauf.
- **Vor und nach einem Modellwechsel**: Starten Sie vor dem Wechsel auf der [Agenten-Seite](agents.md#basics) einen Durchlauf mit dem neuen Modell.
- **Nach einem aufgetretenen Fehler**: Entwicklerinnen und Entwickler können einen gemeldeten Fehler als neuen Fall in das Eval-Set aufnehmen, damit er sich nicht wiederholt.
