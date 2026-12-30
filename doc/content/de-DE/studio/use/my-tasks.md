---
title: Meine Aufgaben
metaDescription: Sortieren Sie Aufgaben in Meine Aufgaben danach, wer gerade am Zug ist, wechseln Sie zwischen vier Ansichten inklusive Agenten-Warteschlange und bleiben Sie über Posteingang und Beobachtete Aufgaben auf dem Laufenden.
---

**My Tasks** bündelt alle Aufgaben, für die Sie verantwortlich sind, die Sie ausführen oder denen Sie folgen, an einem Ort und gruppiert sie danach, wer gerade am Zug ist – so konzentrieren Sie sich sofort auf Entscheidungen, Rückmeldungen und Abnahmen und behalten zugleich die Warteschlange und laufende Arbeit des Agenten-Teams im Blick.

![Gruppierte Aufgabenliste links mit direkter Bearbeitung im Detailbereich rechts](https://static-docs.nocobase.com/studio-en-my-issues-20261111-normal-2x.webp)

## Aufgabengruppen

Aufgaben werden automatisch nach aktuellem Stand und wartender Partei gruppiert:

| Gruppe | Was hier erscheint |
| --- | --- |
| Following | Aufgaben, denen Sie folgen, samt neuer Aktivität von Teammitgliedern |
| Waiting for you | Punkte, die Ihre Entscheidung erfordern, älteste zuerst |
| In progress | Aufgaben, die aktiv bei Agenten oder Teammitgliedern vorankommen |
| Waiting for others | Aufgaben, die auf Antwort oder Abnahme einer anderen verantwortlichen Person warten |
| Backlog | Noch nicht gestartete Aufgaben |
| Done | In den letzten sieben Tagen abgeschlossene Aufgaben (standardmäßig eingeklappt) |

Jede Aufgabe erscheint nur in einer Gruppe. Abgebrochene Aufgaben sind standardmäßig ausgeblendet und lassen sich über den Statusfilter finden. Die Zähler-Badge in der Seitenleiste zeigt die Anzahl der Aufgaben und Aufgabenpläne an, die aktuell Ihre Aufmerksamkeit erfordern – nicht Ihre Gesamtzahl an Aufgaben.

**Waiting for you** sammelt alles, was auf Sie wartet, mit klaren Hinweisen zur jeweils nächsten Aktion:

| Hinweis | Nächster Schritt |
| --- | --- |
| Needs your acceptance | [Lieferbericht prüfen und mergen](accept.md) |
| Needs your reply | [Blockierende Frage beantworten](follow-progress.md#answer-blocking-questions) |
| Run failed | [Fehlerursache prüfen und über Wiederholung entscheiden](follow-progress.md#run-failures) |
| Plan awaiting confirmation | Planentwurf prüfen und freigeben oder Anpassungen anfordern |
| Ownership handoff | Übergabe annehmen oder ablehnen |

Nachdem Sie einen Punkt erledigt haben, bleibt er kurz an Ort und Stelle, damit Sie die Aktion rückgängig machen oder direkt zum nächsten Eintrag weitergehen können. In der Professional- und Enterprise-Edition mit Mehrrollen-Workflows filtern Sie über **My role** nach Aufgaben, in denen Sie Requester oder Development Owner sind. Siehe [Mehrrollen-Workflow](multi-role-workflow.md#requester).

<span id="agent-queue"></span>
<span id="views"></span>

## Ansichten wechseln

Sowohl **My Tasks** als auch **Development › Tasks** bieten vier Ansichten, und Studio merkt sich Ihre letzte Auswahl:

- **Split**: Liste und Details nebeneinander – ideal, um Ihre Warteschlange Punkt für Punkt abzuarbeiten. Befindet sich eine übergeordnete Aufgabe noch in **Backlog**, während eine Unteraufgabe bereits gestartet ist, hebt **Split** diese aktive Unteraufgabe direkt unter **In progress** mit einem Link zur übergeordneten Aufgabe hervor.
- **Table**: Klappt übergeordnete und untergeordnete Aufgaben als Baum neben zentralen Eigenschaften auf – ideal, um Struktur und Fortschritt gebündelt zu prüfen.
- **Board**: Ordnet Karten nach Statusspalten; ziehen Sie Karten per Drag-and-drop, um den Status zu ändern.
- **Agent queue**: Gruppiert laufende, eingereihte, auf Antwort wartende und noch nicht gestartete Aufgaben nach Ausführungs-Agent.

![Laufende, eingereihte und wartende Aufgaben nach Agent geordnet anzeigen](https://static-docs.nocobase.com/studio-en-agent-queue-20261111-normal-2x.webp)

Klappen Sie eine beliebige eingereihte Aufgabe in **Agent queue** auf, um den Wartegrund zu sehen. Um Aufgaben über andere Teammitglieder hinweg einzusehen, öffnen Sie **Development › Tasks** und wechseln Sie auf **Agent queue** (angezeigt werden nur Aufgaben, für die Sie Zugriffsberechtigung haben). Warten Aufgaben häufig auf freie Plätze, bitten Sie eine Administratorin oder einen Administrator, Kapazität und Parallelitätsgrenzen unter [Runtimes](../configure/runtimes.md) zu prüfen; wird ein bestimmter Agent kaum ausgewählt, prüfen Sie dessen Fähigkeitsbeschreibung und Aktivierungsstatus unter [Agenten](../configure/agents.md).

## Aufgaben filtern

Grenzen Sie Aufgaben mithilfe der Suchleiste sowie Filtern für Projekt, Status, Priorität, Label und **My role** schnell ein. Das Filtern nach Requester oder Development Owner findet auch passende Unteraufgaben direkt mit.

Wenn der Cursor nicht in einem Textfeld steht, bewegen Sie sich per Tastenkombination noch schneller:

| Tastenkombination | Aktion |
| --- | --- |
| <kbd>J</kbd> / <kbd>K</kbd> oder Pfeiltasten | Zur nächsten / vorherigen Aufgabe wechseln |
| <kbd>S</kbd> | Ausgewählter Aufgabe folgen oder nicht mehr folgen |
| <kbd>/</kbd> | Suche fokussieren |
| <kbd>C</kbd> | Neue Aufgabe erstellen |

<span id="inbox"></span>

## Posteingang

Klicken Sie auf das Posteingangssymbol oben rechts, um Teamkommentare, Erwähnungen, Zuweisungen und Systembenachrichtigungen an einer Stelle zu prüfen. Jeder der drei Haupteinstiegspunkte hat einen klaren Schwerpunkt:

| Einstiegspunkt | Was hierher gehört |
| --- | --- |
| My Tasks | Abnahmen, blockierende Fragen, fehlgeschlagene Läufe und Zuständigkeitsübergaben |
| My Sessions | Antworten von Agenten, Sitzungsfragen und Berechtigungsabfragen |
| Inbox | Teamkommentare, Erwähnungen, Zuweisungen, Systembenachrichtigungen und ausstehende Entscheidungen |

![Benachrichtigungen lesen und zugehörige Aufgaben aus dem Posteingang öffnen](https://static-docs.nocobase.com/studio-en-inbox-20261111-normal-2x.webp)

Der Posteingang bietet drei Ansichten:

- **All**: Sämtliche Meldungen gemeinsam mit Entscheidungen, die auf Sie warten.
- **Decisions**: Einträge, die Ihr Handeln erfordern. Requester können **All types** auf **Requester decisions** umstellen, um [Anforderungen zu bestätigen, Fragen zu beantworten und Lieferungen abzunehmen](multi-role-workflow.md#requester) – alles an einem Ort.
- **Notifications**: Informative Aktualisierungen und Systemmeldungen.

Auch im Posteingang navigieren Sie mit <kbd>J</kbd> / <kbd>K</kbd>. Das Markieren als gelesen oder Löschen einer Nachricht wirkt sich ausschließlich auf Ihren eigenen Posteingang aus – es schließt die zugrunde liegende Aufgabe nicht ab.

## Aufgaben folgen

Klicken Sie auf das Sternsymbol oben rechts in einer beliebigen sichtbaren Aufgabe (oder drücken Sie <kbd>S</kbd>), um sie Ihrer Gruppe **Following** hinzuzufügen (bis zu 100 Aufgaben). So behalten Sie den Fortschritt ganz oben in **My Tasks** im Blick, auch wenn Sie nicht die verantwortliche Person sind.

Um Benachrichtigungen bei neuen Kommentaren oder Statusänderungen zu erhalten, aktivieren Sie die Benachrichtigungsabos in den Aufgabeneigenschaften. Persönliche Benachrichtigungskanäle (Ton, Desktop-Meldungen und Mobile Push) richten Sie unter **Account settings › Notifications** ein (siehe [Mitglieder und Rollen](../admin/members-and-roles.md)); Hinweise zur serverseitigen Einrichtung und Fehlerbehebung von Browser-Push finden Sie unter [Benachrichtigungen](../admin/notifications.md).
