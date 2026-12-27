---
title: "Geschäftseinstellungen"
description: "Richten Sie NocoSupport in den System settings ein – darunter Tags, Zuweisungsregeln, Eingangsbestätigungen für neue Tickets und Regeln für Anhänge – und finden Sie alle weiteren Einstellungen."
---

Öffnen Sie die **System settings** über das Zahnradsymbol neben Ihrem Avatar oben rechts. Standardmäßig können Supervisoren die Einstellungen anpassen, die direkt zu NocoSupport gehören:

| Seite | Inhalt |
| --- | --- |
| **Service catalog** | Arbeitszeiten jedes Services sowie die Zielwerte für jede Priorität; siehe [Services und SLA](services-and-sla.md) |
| **Tags** | Ticket-Kategorien; siehe unten |
| **Assignment rules** | Wer neue Tickets automatisch zugewiesen bekommt; siehe unten |
| **Ticket rules** | Wann ein Ticket, das auf den Kunden wartet, geschlossen wird und wie lange ein abgeschlossenes Ticket wieder geöffnet werden kann; siehe [Ticketregeln](ticket-rules.md) |
| **Connections** | Kundenportal, E-Mail, Webformular, Chat-Plattformen, API-Zugriff sowie die Plattformen für Aufgaben und externe Quellen des Agenten; siehe [Kanäle und Gruppenzuordnung](channels.md) |
| **Ticket push** | Neue und überfällige Tickets in Gruppen Ihres Teams senden; siehe [Ticket push](ticket-push.md) |

<span id="tags"></span>
## Tags

Tags kategorisieren Tickets und beschreiben zugleich die Art der Anfrage, etwa „Bug“, „Question“ oder „Account issue“. Jeder Tag besitzt **Name**, **Color** und **Description**, lässt sich deaktivieren und per Drag-and-drop neu anordnen. Die Liste zeigt an, wie viele Tickets dem jeweiligen Tag zugeordnet sind.

Die [Ticket-Triage](triage-and-grouping.md#ticket-triage) wählt ausschließlich aus vorhandenen, aktivierten Tags aus. Je klarer Namen und Beschreibungen Ihrer Tags formuliert sind, desto zuverlässiger arbeitet die Triage. Darüber hinaus dienen Tags zum Filtern der Ticketliste, als Bedingungen in Zuweisungsregeln und für die Aufschlüsselung in **Insights**.

<span id="assignment-rules"></span>
## Zuweisungsregeln

Wenn ein neues Ticket keinen Bearbeiter hat, wird es anhand der Zuweisungsregeln automatisch zugewiesen. Die Regeln greifen ausschließlich bei Tickets, die ohne Bearbeiter angelegt werden – einschließlich der über das Kundenportal eingereichten Tickets.

Jede Regel besteht aus:

- **Conditions**: **Service**, **Tags** (enthält mindestens einen dieser Tags), **Channel** und **Priority** sowie **Only at these times** (Wochentage, Uhrzeit von–bis und Zeitzone; liegt „bis“ vor „von“, erstreckt sich der Zeitraum über Mitternacht, zum Beispiel 22:00–08:00). Bleiben alle Bedingungen leer, passt die Regel auf jedes Ticket.
- **Assign to**: **One person**, **Take turns within a group** oder **Whoever has the fewest open tickets (pending and paused)**.

Das System prüft aktivierte Regeln der Reihe nach; die erste zutreffende Regel bestimmt, wer das Ticket erhält. Die ausgewählten Personen müssen aktive Kolleginnen oder Kollegen sein. Ungeeignete Personen werden übersprungen; ist niemand geeignet, bleibt das Ticket unzugewiesen. Per Drag-and-drop ändern Sie die Reihenfolge der Regeln.

Mit dem Schalter **Auto-assignment** auf dieser Seite deaktivieren Sie die automatische Zuweisung insgesamt; bereits zugewiesene Tickets bleiben davon unberührt.

<span id="acknowledgements"></span>
## Eingangsbestätigungen

Sobald ein neues Ticket erstellt wurde, kann die Kundin oder der Kunde eine automatische Eingangsbestätigung erhalten, die den Eingang bestätigt und die Ticketnummer nennt. Eingangsbestätigungen werden jeweils in den Einstellungen des Kanals aktiviert:

| Kanal | Wo Sie die Bestätigung einschalten |
| --- | --- |
| E-Mail | **Send an acknowledgement for new tickets** in den Einstellungen des Support-Postfachs |
| Webformular | **Acknowledgement** in den Einstellungen des Webformulars |
| Chat-Plattformen | **Send the new ticket confirmation** in den Einstellungen der jeweiligen Plattform |

Die Eingangsbestätigung ist in 12 Sprachen voreingestellt und wird in der Sprache der Kundin bzw. des Kunden versendet, wobei `{{number}}` durch die Ticketnummer ersetzt wird. Sie können den Text in jeder Sprache anpassen. Klicken Sie nach einer Änderung auf **Translate to other languages**, damit der Agent den Text in die übrigen 11 Sprachen übersetzt, prüfen Sie das Ergebnis und speichern Sie (dafür muss der Agent aktiviert sein). Sprachen, die Sie nicht geändert haben, werden bei einem Upgrade von NocoSupport auf den Text der neuen Version aktualisiert.

Wie die Sprache der Kundin oder des Kunden ermittelt wird, erfahren Sie unter [Übersetzung](translation.md#the-language-of-acknowledgements).

## Anhänge

Sowohl Kunden als auch Ihr Team können Anhänge an Tickets hochladen. Die Regeln für Anhänge sind fest vorgegeben: Jede Datei darf höchstens 20 MB groß sein, ein Datensatz fasst maximal 10 Dateien, und ausführbare Dateien wie Programme oder Skripte lassen sich nicht hochladen. Dateien, die hochgeladen, aber keinem Datensatz angehängt wurden, werden nach 24 Stunden automatisch gelöscht.

Der Tab **Attachments** in den Details einer Firma listet alle Anhänge aus den Tickets dieser Firma auf.

## Wo sich die weiteren Einstellungen befinden

Für diese Bereiche sind Administratorrechte erforderlich, sofern auf der jeweils verlinkten Seite nichts anderes angegeben ist:

| Einstellungen | Zweck |
| --- | --- |
| **AI** | Modelldienste, Skills, Nutzung und Evaluierungen; siehe [Die Agent-Seite](agents.md) und [Evaluierungen](evaluations.md) |
| **Users**, **Roles & permissions** | Benutzerkonten und Berechtigungen der einzelnen Rollen; siehe [Rollen und Berechtigungen](roles-and-permissions.md) |
| **Authentication** | Wie sich Personen anmelden |
| **API keys** | Schlüssel für Aufrufe der anwendungseigenen API. Für Kundensysteme verwenden Sie stattdessen [API-Zugriff](api.md) |
| **Notifications** | Benachrichtigungskanäle, Vorlagen und Versandprotokoll; siehe [Posteingang](inbox.md#choose-the-channels-you-receive-on) |
| **Approvals** | Freigaben pausieren und feststeckende Freigaben auflösen; siehe [Freigaben](approvals.md#pause-approvals-and-resolve-stuck-ones) |
| **Schedules** | Geplante Aufgaben wie Erinnerungen und Dokumentensynchronisierung sowie deren Ergebnisse |
| **File storage** | Speicherort hochgeladener Dateien |
| **Database** | Datentabellen schreibgeschützt durchsuchen |
| **Appearance** | Name, Logo und Browser-Tab-Icon der Anwendung, Standardsprache und Theme, Stil der Seitenleiste sowie Position des Eintrags für die **System settings** |
| **Plugins** | Die von der Anwendung genutzten Plugins |
