---
title: Demodaten
description: Fügen Sie beim ersten Start die Daten zweier fiktiver Produkte hinzu, um NocoReach auszuprobieren, und melden Sie sich mit Demokonten in verschiedenen Rollen an.
---

Die Demodaten füllen NocoReach mit der Wachstumsarbeit zweier fiktiver Produkte. So können Sie alle Seiten ausprobieren, darunter Erkenntnisse, Chancen, Aufgaben, Keywords und Community-Diskussionen, bevor Sie eigene Daten verbinden.

## Demodaten hinzufügen

Sie werden einmal pro System hinzugefügt:

- **Beim ersten Start**: Geben Sie bei der Installation mit Docker `--sample-data` an oder setzen Sie beim Ausführen aus dem Quellcode `APP_SAMPLE_DATA=true`.

  ```bash
  APP_SAMPLE_DATA=true pnpm dev
  ```

- **Später, während der Entwicklung**: Führen Sie auf einem bereits gestarteten System `pnpm nocobase db sample` aus.

Die Demodaten richten sich nach der Standardsprache des Systems und ändern sich danach nicht mehr mit ihr. Es gibt sie auf Englisch und in vereinfachtem Chinesisch: Ein System mit der Standardsprache vereinfachtes Chinesisch erhält chinesische Daten, jedes andere englische. Sofern Sie nichts ändern, ist die Standardsprache Englisch.

## Was enthalten ist

Es gibt zwei Projekte: **Acme**, eine Software für Projektmanagement, und **Acme CRM**, eine Software für Kundenmanagement. Sie enthalten:

- Website-Traffic und Suchdaten aus 16 Monaten;
- Keywords, KI-Suche, Wettbewerber, GitHub, Downloads und Community-Diskussionen;
- Ergebnisse der täglichen Analyse sowie Chancen und Aufgaben in verschiedenen Zuständen;
- Artikel und Seitenänderungen, die auf Prüfung warten, und Ergebnisse bereits veröffentlichter Änderungen;
- Projektgedächtnis, Wissensdatenbank und Benachrichtigungen im Posteingang.

Demoprojekte kontaktieren nie externe Dienste, und die tägliche Analyse überspringt sie. Sie können ihre Aufgaben ansehen und prüfen; damit ein Agent eine Aufgabe wirklich ausführt, verbinden Sie eine eigene [Laufzeitumgebung](agents.md#runtimes).

## Demokonten

Neben dem Administrator legen die Demodaten fünf Mitglieder an. Das Passwort ist jeweils der Benutzername gefolgt von `123`, zum Beispiel `grace123`.

| Englische Daten | Chinesische Daten | Aufgabe |
| --- | --- | --- |
| `grace` | `xulan` | Leitung Wachstum |
| `ethan` | `linyao` | Content-Redaktion |
| `sophie` | `zhouning` | Mitglied |
| `henry` | `hechuan` | Community und Developer Relations |
| `chloe` | `chencheng` | Nur Ansicht |

Melden Sie sich mit verschiedenen Konten an, um zu vergleichen, was jede Rolle sehen und tun kann.

## Produktiv einsetzen

Die Demodaten lassen sich nicht entfernen, und die Passwörter der Demokonten sind öffentlich bekannt. Starten Sie NocoReach für den produktiven Einsatz mit einer neuen Datenbank ohne Demodaten; siehe [Erste Schritte](get-started.md#install).
