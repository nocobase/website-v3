---
title: Fortschritt verfolgen
metaDescription: Verstehen Sie Aufgabenstatus, prüfen Sie Aufgabendetails, Ausführungsverlauf und aktuelle Spezifikationen, ergänzen Sie Anforderungen per Kommentar und lösen Sie Blocker, fehlgeschlagene Läufe und Übergaben.
---

Sobald eine Aufgabe läuft, zeigt ihre Detailseite genau, welcher Agent auf welcher Runtime arbeitet, was der Lead-Agent als Nächstes plant und wo Ihre Rückmeldung benötigt wird. Sie können Regeln präzisieren, blockierende Fragen beantworten oder bei fehlgeschlagenen Läufen eingreifen. Ist die Lieferung bereit, wechseln Sie zu [Abnehmen und mergen](accept.md).

## Aufgabenstatus

Studio arbeitet mit sechs festen Aufgabenstatus, die Projekte weder hinzufügen noch entfernen oder umbenennen können:

<div class="states" aria-label="Von Backlog zu In Progress, Wechsel zwischen In Progress und In Review, danach Done"><span class="st-pill"><span class="si backlog"></span>Backlog</span><span class="arrow">→</span><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si review"></span>In Review</span><span class="arrow">→</span><span class="st-pill"><span class="si done"></span>Done</span></div>
<div class="states" aria-label="Wechsel zwischen In Progress und Blocked; nicht abgeschlossene Aufgaben können auf Canceled gesetzt werden"><span class="st-pill"><span class="si progress"></span>In Progress</span><span class="arrow">⇄</span><span class="st-pill"><span class="si blocked"></span>Blocked</span><span class="arrow">·</span><span>Nicht abgeschlossene Aufgabe</span><span class="arrow">→</span><span class="st-pill"><span class="si cancel"></span>Canceled</span></div>

| Status | Bedeutung |
| --- | --- |
| Backlog | Noch nicht gestartet; läuft nicht automatisch an |
| In Progress | Das Agenten-Team bearbeitet die Aufgabe aktiv |
| Blocked | Wartet auf Informationen, eine fachliche Entscheidung oder eine externe Bedingung |
| In Review | Lieferung eingereicht; wartet auf Abnahme durch die verantwortliche Person |
| Done | Abgenommen oder alle verknüpften PRs gemergt |
| Canceled | Wird nicht weiterverfolgt |

Mitglieder mit Bearbeitungsrecht für Aufgaben können den Status manuell ändern. Der Lead-Agent wechselt Aufgaben ausschließlich zwischen **In Progress**, **Blocked** und **In Review**; Ausführungs-Agenten ändern niemals den Aufgabenstatus. Eine Aufgabe im Status **Backlog** muss explizit gestartet werden, bevor der Lead-Agent sie übernimmt – eine `@`-Erwähnung in einem Kommentar umgeht den Start nicht. Nachdem eine Aufgabe auf **Done** oder **Canceled** steht, kann die verantwortliche Person sie weiterhin per Kommentar [wieder öffnen](accept.md#reopen).

## Aufgabendetails

![Die Aufgabenzusammenfassung zeigt, wer gerade arbeitet und welcher Schritt als Nächstes folgt](https://static-docs.nocobase.com/v3/studio/task-detail-en-20261225.webp)

| Abschnitt | Was angezeigt wird |
| --- | --- |
| Now | Live-Ausführungsstatus: aktiver Agent, Runtime oder aktueller Wartegrund |
| Next | Der nächste vom Lead-Agenten eingeplante Schritt |
| Needs you | Fragen, Bestätigungen, fehlgeschlagene Läufe oder Abnahmeanträge samt Aktionsschaltflächen |
| Delivery report | Änderungsumfang, Prüfergebnisse und Abnahmekriterien |
| Properties | Verantwortliche Person, Ausführender, Priorität, Labels, Workflow und Termine |

**Description** dokumentiert die Aufgabenanforderungen, **Code & previews** bündelt verknüpfte PRs, Prüfergebnisse und Vorschau-Links, und **Activity** zeigt standardmäßig Konversationen (wechseln Sie auf **All**, um sämtliche Systemereignisse anzuzeigen). Besitzt die Aufgabe Unteraufgaben, verfolgen Sie den Status jeder Unteraufgabe direkt auf der Detailseite. Für den projektweiten Fortschritt siehe [Projekte verwalten](../project/settings.md#project-overview).

## Ausführungsverlauf

Öffnen Sie den Tab **Runs**, um jede einzelne Agenten-Ausführung – Status, Dauer und Protokoll – sowie oben nach Modell aufgeschlüsselten Token-Verbrauch und geschätzte Kosten einzusehen:

![Agent, Status, Dauer und Ausführungsprotokoll jedes Laufs prüfen](https://static-docs.nocobase.com/v3/studio/task-runs-en-20261225.webp)

Wenn sich Anforderungen im Verlauf der Diskussion weiterentwickeln, fasst der Lead-Agent alle zuletzt bestätigten Regeln in **Current spec** zusammen, die Sie unter **Runs** prüfen und bei der Abnahme als Grundlage heranziehen können.

| Aktion | Zweck |
| --- | --- |
| View transcript | Detaillierte Ausführungsschritte und Ausgabe lesen |
| View full prompt | Exakten Kontext einsehen, der an den Agenten gesendet wurde |
| Stop | Beendigung des aktiven Laufs anfordern (bereits vorgenommene Code-Änderungen werden nicht automatisch rückgängig gemacht) |
| Retry | Neuen Lauf starten, der automatisch mit dem vorherigen Datensatz verknüpft ist |

Bei automatischen Wiederholungen öffnen Sie den Lauf-Datensatz, um Dauer, Ergebnis und Fehlerursache jedes Versuchs einzusehen; die Gesamtdauer umfasst alle Versuche. Für teamweite Ausgaben und Modellverbrauch siehe [Nutzung](../project/usage.md).

## Kommentare und Notizen

- **Comment**: Anforderungen ergänzen, Fragen beantworten oder gezielt einen Agenten mit `@` ansprechen. Kommentare wecken den erwähnten Agenten sowie den Ausführenden der Aufgabe.
- **Note**: Interne Team-Notizen festhalten, ohne einen Agenten auszulösen.
- **Reply**: Eine Diskussion als Thread unter einem bestimmten Kommentar fortführen, um den Zusammenhang zu bewahren.
- **Ask Agent**: Ein Klick auf **Ask Agent** oben rechts öffnet eine private Sitzung mit vorgeladenem Kontext der aktuellen Aufgabe – praktisch, um einen Blocker oder die Auswirkung einer Änderung zunächst für sich zu untersuchen. Posten Sie Ergebnisse als Aufgabenkommentar, sobald das Team sie sehen soll.

```prompt
Wenn ein Lieferant gesperrt wird, müssen bestehende Bestellungen weiterhin einsehbar bleiben und Wareneingänge erlauben. Nur das Anlegen neuer Bestellungen soll blockiert werden. Bitte entsprechend anpassen.
```

Anforderungsänderungen wirken sich auf Planung und Umsetzung aus. Wenn Sie zunächst nur Optionen diskutieren möchten, ohne schon Code zu ändern, schreiben Sie dies klar in Ihren Kommentar.

<span id="answer-blocking-questions"></span>

## Blockierende Fragen beantworten

Benötigt ein Agent eine fachliche Festlegung oder eine externe Abhängigkeit, erscheint die Aufgabe unter **My Tasks › Waiting for you** mit einer Karte **Needs you**, die die konkrete Frage aufführt:

1. Lesen Sie die Karte **Needs you**; klicken Sie bei Bedarf auf **View latest Lead Agent note** für weitere Hintergründe.
2. Klicken Sie auf **Reply** und tragen Sie Ihre fachliche Entscheidung oder den fehlenden Kontext im Thread ein.
3. Nach dem Absenden setzt der Lead-Agent die Entwicklung automatisch auf Basis Ihrer Antwort fort.

![Eine blockierte Aufgabe listet klar die fachliche Frage auf, die auf die Antwort der verantwortlichen Person wartet](https://static-docs.nocobase.com/studio-en-req-blocked-20261111-normal-2x.webp)

```prompt
Alle Bestellungen bei Lieferanten der Stufe C erfordern unabhängig vom Betrag die Freigabe durch die Einkaufsleitung. Für alle übrigen Lieferanten gilt weiterhin der Betragsschwellenwert.
```

Wenn Sie unsicher sind, welche Option am besten passt, bitten Sie den Agenten zunächst, Alternativen samt Vor- und Nachteilen gegenüberzustellen.

> [!WARNING] Fügen Sie niemals Geheimnisse oder Zugangsdaten in Kommentare ein
> Benötigt eine Aufgabe API-Schlüssel, Datenbankpasswörter oder andere sensible Werte, hinterlegen Sie diese über die **Agent run variables** des Projekts oder die Umgebungskonfiguration – niemals in Kommentaren oder Notizen. Siehe [Projekte verwalten](../project/settings.md).

<span id="run-failures"></span>

## Fehlgeschlagene Läufe behandeln

**Fehlgeschlagene Läufe**: Öffnen Sie **Runs**, um die genaue Fehlerursache zu prüfen (etwa einen vorübergehenden Netzwerkfehler, ein erschöpftes Modellkontingent oder eine Offline-Runtime). Sind automatische Wiederholungen ausgeschöpft, bietet die Entscheidungskarte oben Aktionen zum Wiederholen, Neuzuweisen oder Beenden weiterer Versuche. Stellen Sie externe Abhängigkeiten oder die Runtime wieder her, bevor Sie erneut starten; wann immer möglich versucht der Lead-Agent zudem, den fehlgeschlagenen Schritt einem anderen geeigneten Agenten zuzuweisen.

**Limit für kommentarausgelöste Läufe**: Standardmäßig erlaubt jede Aufgabe bis zu 20 durch Kommentare ausgelöste Agenten-Läufe innerhalb von 24 Stunden (Administratoren können diesen Wert unter [Agenten](../configure/agents.md) anpassen). Ist das Limit erreicht, pausiert Studio automatische Auslösungen und benachrichtigt die verantwortliche Person. Prüfen Sie, ob der Agent in einer Schleife dieselbe Korrektur wiederholt; sobald es weitergehen soll, setzen Sie die Aufgabe auf der Aufgabenseite fort oder posten Sie eine neue, konkrete Anweisung.

## Übergaben und Stoppen von Läufen

**Übergabe der Zuständigkeit**: Wird Ihnen die Zuständigkeit für eine Aufgabe übergeben, pausiert die Agenten-Ausführung automatisch bis zu Ihrer Rückmeldung:

- **Accept**: Übernehmen Sie die Zuständigkeit und beantworten Sie weiterhin Fragen oder führen Sie die Abnahme durch.
- **Decline**: Geben Sie die Aufgabe an die vorherige verantwortliche Person zurück (ist deren Konto deaktiviert, behalten Sie die Zuständigkeit und die Aufgabe bleibt pausiert).

**Anfragen für persönliche Runtimes**: Löst ein anderes Teammitglied Arbeit an Ihrer Aufgabe aus, die Ihre persönliche Runtime erfordert, bittet Studio Sie zuerst um Bestätigung. Der Lauf startet nur nach Ihrer Zustimmung auf Ihrem Rechner; bei Ablehnung wird die Ausführung abgebrochen. Details zu Sichtbarkeit und Geltungsbereich persönlicher Runtimes finden Sie unter [Runtimes](../configure/runtimes.md).

**Aktiven Lauf stoppen**: Ein Klick auf **Stop** in **Runs** unterbricht die laufende Ausführung. Prüfen Sie zunächst die bereits geleistete Arbeit und eventuelle Teiländerungen und teilen Sie dem Agenten dann per Kommentar mit, wie er weitermachen soll.
