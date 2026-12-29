---
title: Eine Anforderung an das Agenten-Team übergeben
metaDescription: Verfolgen Sie am Beispiel der Geräteinventur den gesamten Ablauf eines Issues in Studio – vom Einreichen, Starten, Zuweisen und Beantworten von Rückfragen über Prüfungen und Review bis zu Abnahme und Merge.
deprecated: true
---

Der Asset-Manager hat eine neue Anforderung: Einmal im Quartal werden alle Geräte gezählt. Bisher bedeutet das, eine Tabelle zu exportieren und Positionen von Hand abzuhaken, wodurch leicht Geräte übersehen werden. Auf dieser Seite übergeben Sie diese Anforderung an das Agenten-Team und begleiten sie vom Erstellen bis zum Merge.

In Studio entspricht eine Anforderung einem Issue. Nur zwei Status erfordern eine menschliche Entscheidung: `Blocked` (Sie antworten) und `In review` (Sie nehmen ab). Durch alle übrigen Schritte steuert der Lead-Agent das Issue eigenständig. Die Bedeutung jedes Status finden Sie unter [Issue-Status und Berechtigungen](../studio/admin/members-and-roles.md).

![Das Issue-Board: eine Spalte pro Status](https://static-docs.nocobase.com/20261028201236304.png)

## 1. Anforderung einreichen und in ein Issue umwandeln

Starten Sie unter **My sessions** eine [Runner-Agent-Unterhaltung](../studio/join/runner-agent.md), wählen Sie einen verfügbaren Agenten aus und selektieren Sie `itam-lite` als Projekt, bevor Sie Ihre erste Nachricht senden:

```prompt
Der Asset-Manager führt jedes Quartal eine Geräteinventur durch. Das brauche ich:
- Der Asset-Manager startet eine Inventur und wählt aus, welche Geräte sie umfasst.
- Der IT-Support prüft jedes Gerät: Ist es vorhanden, stimmt der Standort, stimmt die zugewiesene Person? Falls nicht, wird der tatsächliche Zustand erfasst.
- Beim Abschluss der Inventur entsteht ein Ergebnisbericht: wie viele Geräte gezählt wurden, wie viele in Ordnung waren und jede Abweichung einzeln aufgelistet.
Frage mich zuerst zu allem, was noch unklar ist, bevor du das Issue anlegst.
```

Der Agent stellt einige Rückfragen. Sie legen fest: Der Umfang wird nach Standort gewählt, Geräteanträge werden während einer Inventur nicht eingeschränkt, und Mitarbeiter sehen Inventuren nicht. Der Agent übernimmt diese Regeln samt Abnahmeszenarien in die Issue-Beschreibung und legt `ITAM-12 Device stocktake` an.

<!-- TODO screenshot (English interface, browser width 1440): discussing the device stocktake in My sessions; after the agent asks and you answer, the session lists the created ITAM-12 issue and the Start button -->

**Fertig, wenn**: das Projekt `itam-lite` ein Issue für die Geräteinventur enthält und dessen Beschreibung die abgestimmten Regeln sowie die Abnahmeszenarien umfasst.

## 2. Starten

Klicken Sie in der Sitzung auf **Start**. Das Issue wechselt in den Status `In progress`. Der Lead-Agent lässt zunächst einen Agenten den Plan ausarbeiten (zwei neue Tabellen – Inventuren und Inventurpositionen –, zwei Status sowie Berechtigungen für zwei Rollen) und übergibt diesen dann an einen anderen Agenten, der die Funktion auf dem Branch `agent/ITAM-12` entwickelt, Tests schreibt, Screenshots erstellt und einen PR öffnet.

**Now** und **Up next** oben auf der Issue-Seite zeigen, wer gerade arbeitet und was als Nächstes folgt, während **Activity** jede Übergabe protokolliert. Zusätzliche Anforderungen können Sie direkt als Kommentar im Issue ergänzen. Siehe [Fortschritt verfolgen](../studio/use/follow-progress.md).

<!-- TODO screenshot (English interface, browser width 1440): the top of the ITAM-12 issue page, with Now showing the developing agent at work and Up next saying that after development it goes to another vendor for review -->

**Fertig, wenn**: das Issue den Status `In progress` hat und der Lead-Agent als Ausführender eingetragen ist.

## 3. Rückfragen beantworten

Während der Ausarbeitung des Plans stößt der Agent auf eine fachliche Frage, die ein Mensch entscheiden muss: Wenn bei einer Inventur eine Abweichung festgestellt wird, soll das Geräteverzeichnis automatisch aktualisiert werden? Das Issue wechselt in den Status `Blocked` und erscheint unter **My issues** mit dem Hinweis **Needs your reply**.

![Ein blockiertes Issue: die Karte Needs you zeigt, was Sie entscheiden müssen](https://static-docs.nocobase.com/20261028203035957.png)

Öffnen Sie das Issue und klicken Sie auf **Reply**:

```text
Das Verzeichnis nicht automatisch aktualisieren. Wenn die Inventur endet, werden die Abweichungen aufgelistet, und der Asset-Manager bestätigt sie einzeln. Nur bestätigte Einträge aktualisieren das Verzeichnis.
```

Siehe [Rückfragen der Agenten beantworten](../studio/use/follow-progress.md).

**Fertig, wenn**: das Issue wieder den Status `In progress` hat.

## 4. Prüfungen und Review

Sobald der PR geöffnet ist, läuft zunächst CI durch; danach prüft ein Agent eines anderen Modellanbieters die Änderungen. Der entwickelnde Agent behebt eventuelle Mängel, woraufhin der PR erneut geprüft wird. Erst wenn alle Prüfungen bestanden sind, gelangt das Issue zu Ihnen. Siehe [Prüfungen und Review](../studio/use/accept.md).

## 5. Abnehmen und mergen

Das Issue wechselt in den Status `In review` und erscheint unter **My issues** mit dem Hinweis **Needs your acceptance**. Lesen Sie den Lieferbericht samt Screenshots, öffnen Sie dann über die Issue-Seite die Vorschau und testen Sie sie mit dem initialen Administratorkonto: Starten Sie als Asset-Manager eine Inventur für einen Standort; wechseln Sie zum IT-Support und prüfen Sie mehrere Geräte, wobei Sie absichtlich bei einem einen abweichenden Standort angeben; beenden Sie die Inventur und kontrollieren Sie, ob diese Abweichung im Ergebnis aufgeführt ist und das Verzeichnis unverändert geblieben ist. Siehe [Eine Aufgabe abnehmen](../studio/use/accept.md).

![Der Lieferbericht und die vom entwickelnden Agenten angehängten Screenshots](https://static-docs.nocobase.com/20261028203712314.png)

![Die PR-Vorschau: die Issue-Seite zeigt Benutzernamen und Passwort des ersten Administrators an](https://static-docs.nocobase.com/20261028204209835.png)

Wenn alles wie erwartet funktioniert, klicken Sie auf **Merge**. Falls nicht, klicken Sie auf **Send back for changes** und beschreiben Sie konkret, was angepasst werden muss.

![Ein Issue im Review: die Schaltfläche Merge auf der Karte Needs you](https://static-docs.nocobase.com/20261028201509073.png)

Für Issues, die Ihnen besonders wichtig sind, klicken Sie oben rechts auf den Stern, um ihnen zu folgen – sie erscheinen dann ganz oben unter **My issues**.

![Einem Issue folgen](https://static-docs.nocobase.com/20261029152227386.png)

**Fertig, wenn**: das Issue den Status `Done` hat und die Geräteinventur in den Standard-Branch von `itam-lite` gemergt ist.
