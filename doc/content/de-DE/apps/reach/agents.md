---
title: Agenten verwalten
description: Sehen Sie, welches Modell oder welcher Agent welche Arbeit übernimmt, verbinden Sie Claude Code oder Codex auf Ihrem Computer, richten Sie Modelldienste ein und prüfen Sie die Nutzung.
---

NocoReach verwendet zwei Arten von KI. Cloud-Modelle übernehmen die tägliche Analyse, Bearbeitungsvorschläge und Gespräche; lokale Agenten schreiben Artikel, ändern die Website und öffnen PRs. **KI-Team › Agent** zeigt, wer welche Arbeit übernimmt, ob er gerade einsatzbereit ist und was bei einem Problem zu tun ist.

![Die Seite Agent mit dem Modell für jede Art von Arbeit und dem Status der lokalen Agenten](https://static-docs.nocobase.com/v3/apps/reach/en/agents.webp)

| Arbeit | Ausgeführt von | Was geschieht |
| --- | --- | --- |
| **Tägliche Analyse** | Einem Cloud-Modell | Findet täglich Chancen und ordnet wöchentlich das Projektwissen |
| **Bearbeitung und Vorschläge** | Einem Cloud-Modell, standardmäßig dem der täglichen Analyse | Schreibt markierten Text um, arbeitet neue Aufgaben aus und schlägt Keywords und Wettbewerber vor |
| **Chatbereich** | Einem Cloud-Modell, standardmäßig dem der täglichen Analyse | Beantwortet Fragen |
| **Aufgaben** | Einem lokalen Agenten | Schreibt Artikel, entwirft Community-Antworten, ändert die Website und öffnet PRs |

<span id="local-agents"></span>
## Lokale Agenten

Ein lokaler Agent verwendet Claude Code oder Codex auf Ihrem Computer oder Server; der Verbrauch wird dem dort angemeldeten Konto zugerechnet. Aktivieren Sie einen lokalen Agenten und legen Sie ihn als Standard des Projekts fest, dann führt er alle Aufgaben aus, für die kein anderer Agent gewählt ist. In den **Eigenschaften** einer Aufgabe können Sie den Agenten ebenfalls ändern.

Sie können mehrere aktivieren, zum Beispiel einen, der mit Claude Code Inhalte schreibt, und einen, der mit Codex die Website ändert.

Schlagen Aufgaben fehl, steht hier der Grund, etwa ein nicht angemeldetes Tool, ein aufgebrauchtes Kontingent, ein nicht verfügbares Modell oder ein fehlendes Tool; siehe [Nach einem Fehler erneut versuchen](execution-and-review.md#retry-after-a-failure).

<span id="runtimes"></span>
## Laufzeitumgebungen

Eine Laufzeitumgebung ist ein Computer oder Server, auf dem der Runner installiert ist. Der Runner nimmt Aufgaben von NocoReach entgegen und ruft Claude Code oder Codex auf diesem Rechner auf.

1. Installieren Sie Claude Code oder Codex auf dem Computer und melden Sie sich an. Um Ihre Website zu ändern, melden Sie sich zusätzlich mit einem GitHub-Konto an, das in das Repository schreiben darf.
2. Klicken Sie auf der Seite **Agent** auf **Laufzeitumgebung hinzufügen**, kopieren Sie den angezeigten Befehl und führen Sie ihn auf diesem Computer aus.
3. Sobald die Seite **Online** anzeigt, ist die Umgebung einsatzbereit.

Der Computer muss eingeschaltet und online bleiben. Solange er offline ist, warten Aufgaben in der Warteschlange.

Eine Laufzeitumgebung kann mit dem Team geteilt oder nur für den Eigentümer genutzt werden. Ist sie geteilt, verwenden auch die Aufgaben anderer Mitglieder das auf diesem Computer angemeldete Konto. Weitere Einstellungen finden Sie unter [Laufzeitumgebungen](../../manual/foundation/runtimes.md).

<span id="model-services"></span>
## Modelldienste

Fügen Sie im Tab **Modelldienste** einen Anbieter hinzu, geben Sie den API-Schlüssel ein und aktivieren Sie nach erfolgreichem Test die gewünschten Modelle. Unterstützte Anbieter finden Sie unter [KI-Modelle konfigurieren](../../manual/foundation/models.md).

Die tägliche Analyse, Bearbeitung und Vorschläge sowie der Chatbereich können jeweils ein anderes Modell verwenden. Die tägliche Analyse verarbeitet jeden Tag viel Inhalt, Bearbeitung und Vorschläge werden häufig aufgerufen; wählen Sie daher jeweils nach Qualität und Preis.

<span id="usage"></span>
## Nutzung

Der Tab **Nutzung** zeigt Aufrufe, Tokens und Kosten nach Modell und Agent. Tragen Sie die Einzelpreise der Modelle ein, damit die Kosten geschätzt werden können.

Hier ist nur die KI-Nutzung enthalten. Zu den Kosten für Datenabfragen siehe [Datenquellen](connections.md#costs-and-quotas), weitere Informationen finden Sie unter [Nutzung](../../manual/foundation/usage.md).
