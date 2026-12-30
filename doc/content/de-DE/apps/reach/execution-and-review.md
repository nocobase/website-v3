---
title: Ausführung und Prüfung
description: Wählen Sie einen Ablaufplan und starten Sie den Agenten, prüfen Sie die Ergebnisse, fordern Sie Änderungen an und setzen Sie nach einem Fehler bei Ausführung oder Veröffentlichung fort.
---

Der Agent folgt den Schritten des Ablaufplans und hält bei jedem Schritt an, der geprüft werden muss. Website-Änderungen und Artikel werden erst veröffentlicht, wenn Sie sie freigeben.

## Einen Ablaufplan wählen

Öffnen Sie eine offene Aufgabe, prüfen Sie die Aufgabenbeschreibung, die der Agent erhält, und bestätigen Sie:

- **Ablaufplan**: NocoReach empfiehlt einen anhand des Aufgabeninhalts; Sie können einen anderen aus der Liste wählen. Klicken Sie auf **Schritte anzeigen**, um zu sehen, was der Agent tut und an welchen Stellen Sie prüfen; siehe [Ablaufpläne](playbooks.md).
- **Zu ändernde Seiten**: Auswahl aus Ihren Website-Inhalten. Eine Aufgabe kann mehrere Seiten umfassen.
- **Änderungen gehen an**: das Quellcode-Repository der Website oder ein [Veröffentlichungsziel](publishing-targets.md) wie Ihr Blog-CMS.
- **Agent**: der Standard-Agent des Projekts, sofern Sie unter **Eigenschaften** keinen anderen für diese Aufgabe wählen.

![Eine Aufgabe vor dem Start mit Aufgabenbeschreibung, Ablaufplan und zu ändernden Seiten](https://static-docs.nocobase.com/v3/apps/reach/en/task-start.webp)

Um etwas zu ergänzen, hinterlassen Sie dem Agenten unter **Aktivität** eine Nachricht, zum Beispiel: „Nur die englische Version ändern.“

## Starten und stoppen

Klicken Sie auf **Starten**; die Aufgabe wechselt zu **In Bearbeitung**. Ist keine [Laufzeitumgebung](agents.md#runtimes) online, wartet die Aufgabe in der Warteschlange und beginnt, sobald eine verfügbar ist.

Während der Ausführung können Sie den Fortschritt verfolgen und jederzeit stoppen. Danach starten Sie den Schritt erneut oder wählen **Ablaufplan ändern** und beginnen von vorn. Sobald eine Aufgabe veröffentlicht wurde, lässt sich der Ablaufplan nicht mehr ändern.

Die Schritte sind eine empfohlene Reihenfolge. Kann der Agent einen Schritt nicht erledigen, führen Sie ihn selbst aus, tragen das Ergebnis ein und machen weiter.

## Ergebnisse prüfen

Wechselt eine Aufgabe zu **Bestätigung erforderlich**, wird die zuständige Person benachrichtigt. Öffnen Sie die Aufgabe und prüfen Sie je nach Ergebnis:

- **Dokumente**: Rechercheberichte, Gliederungen, Entwürfe für Community-Antworten und Ähnliches. Klicken Sie auf **Direkt bearbeiten**, um sie selbst zu ändern, und dann auf **Annehmen**.
- **Website-Änderungen**: der Inhalt jeder Seite vorher und nachher mit Links zur Vorschau und zum PR. Nach Ihrer Freigabe führt NocoReach den PR zusammen und prüft, ob die Änderungen auf der Live-Website erschienen sind.
- **Artikel**: werden direkt in der Prüfkarte bearbeitet; siehe [Artikel](articles.md).

![Prüfung von Website-Änderungen mit dem Inhalt vorher und nachher und den Ergebnissen der automatischen Prüfungen](https://static-docs.nocobase.com/v3/apps/reach/en/review-page.webp)

![Prüfung eines Dokuments, das Sie annehmen, mit Änderungswünschen zurückgeben oder direkt bearbeiten können](https://static-docs.nocobase.com/v3/apps/reach/en/review-document.webp)

Entwürfe für Community-Antworten werden für jeden Beitrag einzeln angezeigt. Kopieren Sie einen Entwurf und antworten Sie selbst im ursprünglichen Thread.

## Änderungen anfordern

Klicken Sie auf **Änderungen anfordern** und beschreiben Sie, was nicht passt und was Sie stattdessen möchten; der Agent liefert eine neue Version. Frühere Versionen und Anforderungen bleiben erhalten, sodass Sie sie vergleichen oder wiederherstellen können.

Entdecken Sie nach der Veröffentlichung einer Website-Änderung ein Problem, können Sie sie auf der Aufgabenseite rückgängig machen; NocoReach öffnet dafür einen PR, der sie zurücknimmt.

<span id="retry-after-a-failure"></span>
## Nach einem Fehler erneut versuchen

Schlägt eine Ausführung oder Veröffentlichung fehl, zeigt die Aufgabenseite den Grund und was zu tun ist. Häufige Fälle:

| Grund | Was zu tun ist |
| --- | --- |
| Die Laufzeitumgebung ist offline | Den Runner auf diesem Computer starten |
| Das Coding-Tool ist nicht angemeldet oder sein Kontingent ist aufgebraucht | Anmelden, auf das neue Kontingent warten oder einen anderen Agenten verwenden |
| Keine Berechtigung für das Repository | Auf diesem Computer mit einem berechtigten Konto bei GitHub anmelden |
| Der PR kann nicht zusammengeführt werden | Konflikt oder fehlgeschlagene Prüfung beheben und erneut versuchen, oder den Agenten die Änderungen aktualisieren lassen |
| Jemand anderes hat den Artikel im CMS geändert | Unterschiede vergleichen, die gewünschte Version wählen und erneut prüfen |

![Eine Aufgabe mit fehlgeschlagener Veröffentlichung, mit Grund und den Optionen, es erneut zu versuchen oder sie als manuell veröffentlicht zu markieren](https://static-docs.nocobase.com/v3/apps/reach/en/task-failure.webp)

Klicken Sie anschließend auf **Erneut versuchen**. Die Aufgabe läuft ab dem fehlgeschlagenen Schritt weiter; abgeschlossene Schritte werden nicht wiederholt. Sie können dem Agenten auch eine Nachricht zum Vorfall hinterlassen oder den Schritt selbst ausführen und als manuell erledigt markieren.
