---
title: "Aufgaben"
description: "Planen Sie Anrufe, Meetings und andere Aufgaben in NocoCRM, behalten Sie sie als Liste oder im Kalender im Blick, erhalten Sie Erinnerungen und halten Sie das Ergebnis fest."
---

Eine Aufgabe (in der Oberfläche **Tasks**) ist eine Aktivität, die ein Teammitglied erledigen muss: ein Anruf, ein Meeting, eine Demo oder ein Angebot. Eine Aufgabe lässt sich mit einem Lead, einer Firma oder einem Deal verknüpfen, und nach dem Abschluss halten Sie das Ergebnis fest.

![Die Aufgabenliste, gruppiert nach Overdue, Today sowie Tomorrow and later](https://static-docs.nocobase.com/v3/apps/crm/tasks.webp)

## Eine Aufgabe planen

Eine Aufgabe, die Sie auf dem Reiter **Tasks** eines Datensatzes anlegen, wird automatisch mit diesem Datensatz verknüpft. Eine mit einem Deal verknüpfte Aufgabe erscheint auch an der zugehörigen Firma. Eine Aufgabe kann jedoch nicht gleichzeitig mit einem Lead und mit einer Firma oder einem Deal verknüpft sein. **Participants** sind teilnehmende Kolleginnen und Kollegen aus Ihrem Team – keine Personen auf Kundenseite.

Eine Aufgabe mit Uhrzeit erinnert die zuständige Person und alle Teilnehmenden vor Beginn, standardmäßig 30 Minuten vorher; die Administration kann diese Vorlaufzeit unter [Fristen](settings.md#time-limits) anpassen. Für Aufgaben, die nur ein Datum ohne Uhrzeit haben, wird keine Erinnerung versendet. Eine Aufgabe gilt als überfällig, sobald ihre Uhrzeit in der Geschäftszeitzone verstrichen ist.

<span id="complete-a-task"></span>
## Eine Aufgabe abschließen

Wenn Sie eine Aufgabe abschließen, füllen Sie das Feld **Result** aus: wie das Gespräch verlief, was der Kunde gesagt hat und was vereinbart wurde. Mit **AI organise** lassen sich lose Stichpunkte in ein strukturiertes Ergebnis umwandeln. Ist die Aufgabe mit einem Lead oder einem Deal verknüpft, können Sie eine Option aktivieren, damit der passende Nachfass-Agent den Datensatz direkt nach dem Speichern prüft.

Wenn Sie eine Aufgabe abbrechen, werden alle Teilnehmenden benachrichtigt. Eine abgeschlossene oder abgebrochene Aufgabe kann jederzeit wieder geöffnet werden.

## Was als Kontakt zählt

Eine abgeschlossene Aufgabe, ein Kommentar sowie ein Austausch per E-Mail oder WhatsApp gelten als Kontakt mit dem Kunden: Ein neuer Lead wechselt dadurch auf **Working**, und die Zählung der Tage seit dem letzten Kontakt bei Leads, Deals und Firmen beginnt von vorn. Das bloße Planen einer Aufgabe zählt nicht als Kontakt. Dokumentieren Sie bereits stattgefundene Anrufe oder Meetings daher als Kommentar oder abgeschlossene Aufgabe.

## Mit KI vorbereiten

Der Agent für die Aufgabenvorbereitung bereitet Aufgaben für Sie vor: die zu besprechenden Punkte, sinnvolle Fragen, die beteiligten Personen, benötigte Unterlagen sowie mögliche Risiken. Weitere Informationen finden Sie unter [Aufgabenvorbereitung](task-preparation.md).
