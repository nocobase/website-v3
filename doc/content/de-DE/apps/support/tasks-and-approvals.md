---
title: "Aufgaben und externe Issues"
description: "Lagern Sie Zuarbeiten von Kollegen zu einem Ticket in Aufgaben aus und lassen Sie Aufgaben automatisch Issues in GitHub, Linear, Jira und NocoBase Studio verfolgen."
---

Ein Ticket erfordert oft Zuarbeit von Personen, die nicht direkt am Ticket arbeiten – zum Beispiel die Bitte an die Entwicklung, einen Fehler zu bestätigen. Halten Sie solche Zuarbeiten als **Aufgabe** fest und verknüpfen Sie sie mit dem Ticket. Für Entscheidungen, die eine Führungskraft erfordern, etwa eine Rückerstattung, nutzen Sie [Freigaben](approvals.md).

## Aufgaben

Die Nummer einer Aufgabe beginnt mit T-. Eine Aufgabe hat einen Titel, eine Beschreibung, einen Verantwortlichen, eine Fälligkeit sowie verknüpfte Tickets, und ihr Status ist **Not done** oder **Done**. Sie können Aufgaben kommentieren und Kollegen mit @erwähnen.

- **Erstellen**: Erstellen Sie eine Aufgabe im Bereich **Tasks** rechts am Ticket – sie wird automatisch mit dem Ticket verknüpft. Alternativ erstellen Sie sie unter **Tasks** in der Seitenleiste und verknüpfen anschließend Tickets. Eine Aufgabe kann mit mehreren Tickets verknüpft sein.
- **Bestehende Aufgabe verknüpfen**: Wählen Sie im Bereich **Tasks** des Tickets **Link existing task**.
- **Externes Issue verfolgen**: Wählen Sie **From an integration**, um einen Eintrag in GitHub, Linear, Jira oder NocoBase Studio zu verknüpfen oder anzulegen; siehe [Externe Issues verfolgen](#follow-external-issues) weiter unten.

**Tasks** in der Seitenleiste bietet drei Ansichten: **My tasks**, **Not done** und **Done**. Sie werden benachrichtigt, sobald Ihnen eine Aufgabe zugewiesen wird oder Sie jemand in einer Aufgabe mit @erwähnt.

Sobald eine Aufgabe erledigt ist, erscheint ein Eintrag in der Zeitleiste jedes verknüpften Tickets und der Ticket-Verantwortliche erhält eine Benachrichtigung (**Task on your ticket completed**). In der Ticketliste sind Tickets mit einer offenen verknüpften Aufgabe markiert, und der nächste Schritt in der [Ticket-Zusammenfassung](summary-and-drafts.md#ticket-summary) erinnert Sie ebenfalls daran, nachzufassen.

Standardmäßig können Support-Mitarbeitende Aufgaben erstellen und Aufgaben bearbeiten, die sie selbst erstellt haben oder verantworten; Supervisors können alle Aufgaben bearbeiten und löschen.

![Die Aufgabenliste mit meinen Aufgaben samt Fälligkeiten und verknüpften Tickets](https://static-docs.nocobase.com/v3/apps/support/tasks.webp)

<span id="follow-external-issues"></span>
## Externe Issues verfolgen

Ein vom Kunden gemeldeter Fehler muss häufig von der Entwicklung in GitHub, Linear, Jira oder NocoBase Studio behoben werden. Eine Aufgabe kann einen Eintrag auf diesen Plattformen **verfolgen**: Wird der Eintrag dort geschlossen, gilt die Aufgabe automatisch als erledigt und der Ticket-Verantwortliche wird benachrichtigt – so weiß er sofort, dass er dem Kunden antworten kann.

<span id="connect-a-platform"></span>
### Eine Plattform verbinden

Verbinden Sie Plattformen in der Gruppe **Tasks** unter **System settings › Connections**:

| Plattform | Was verfolgt werden kann | Erforderliche Angaben |
| --- | --- | --- |
| **GitHub** | Issues und Pull Requests | Ein Zugriffstoken |
| **Linear** | Issues | Ein API-Schlüssel |
| **Jira** | Work Items | Website-Adresse, Konto-E-Mail und API-Token |
| **NocoBase Studio** | Issues | Serveradresse (einschließlich Anwendungspfad) und ein API-Schlüssel |

GitHub, Linear und Jira lassen sich mit einem Webhook einrichten, sodass Änderungen auf der Plattform sofort synchronisiert werden. Es funktioniert aber auch ohne Webhook: Das System fragt die Einträge regelmäßig nach Zeitplan ab, höchstens alle fünf Minuten pro Eintrag. NocoBase Studio nutzt ausschließlich zeitgesteuerte Abfragen.

Bei einer GitHub-Verbindung können Sie zusätzlich **Repositories the agent may read** festlegen. Die [Ticket-Recherche](investigation.md) nutzt diese Freigabe, um Issues, Pull Requests, Releases und Code zu durchsuchen; siehe [Ticket-Recherche](investigation.md#github).

### Einen Eintrag erstellen oder verknüpfen

Wählen Sie im Bereich **Tasks** rechts am Ticket **From an integration**:

- **Link an existing item**: Fügen Sie den Link eines Issues oder Pull Requests ein. Bei GitHub heißt die Option **Link an issue or pull request**.
- **New issue**: Wählen Sie die Plattform sowie Repository, Team oder Projekt aus, geben Sie Titel und Beschreibung ein und legen Sie optional eine zuständige Person auf der Plattform fest oder hängen Sie Dateien an (GitHub unterstützt keine Anhänge). Repository bzw. Projekt wählen Sie jedes Mal neu aus; es gibt keine Voreinstellung.

Das System erstellt eine Aufgabe, die den Eintrag verfolgt, und verknüpft sie mit dem aktuellen Ticket. Jeder externe Eintrag kann nur von einer einzigen Aufgabe verfolgt werden; melden mehrere Tickets denselben Fehler, verknüpfen Sie diese eine Aufgabe mit allen betroffenen Tickets. Der [Ticket-Assistent](ticket-assistant.md) kann außerdem ein Issue für Sie entwerfen, das Sie vor dem Erstellen prüfen.

### Was die Plattform bestimmt

- **Von der Plattform vorgegeben**: Titel, Beschreibung und Status der Aufgabe. Wird der Eintrag auf der Plattform geschlossen, wird die Aufgabe automatisch als erledigt markiert; wird er wieder geöffnet, öffnet sich auch die Aufgabe erneut. Diese Felder lassen sich in NocoSupport nicht ändern.
- **Bleibt in NocoSupport**: Verantwortlicher, Fälligkeit und verknüpfte Tickets.

Eine externe Aufgabe hat keine eigene Detailseite; beim Öffnen erscheint ein Dialog mit dem Inhalt und einem Link zur Plattform. Die Diskussion findet direkt auf der Plattform statt. Neue Kommentare von dort werden als interne Notizen an den noch nicht abgeschlossenen verknüpften Tickets festgehalten.

Ist die Aufgabe erledigt, wird wie bei einer regulären Aufgabe ein Eintrag in der Zeitleiste jedes verknüpften Tickets hinzugefügt und der Ticket-Verantwortliche benachrichtigt.

### Wenn die Synchronisierung fehlschlägt

- **Der Eintrag lässt sich nicht mehr lesen** (er wurde gelöscht oder das Token hat den Zugriff verloren): Die Zeile der Aufgabe zeigt eine Warnung, und der Aufgaben-Verantwortliche wird einmalig benachrichtigt (**Task lost its issue**). Das System versucht weiterhin, den Eintrag abzurufen.
- **Die Verbindung selbst schlägt fehl** (das Token ist abgelaufen, ein Rate-Limit wurde erreicht oder die Plattform ist nicht erreichbar): Der Fehler erscheint auf der Verbindungsseite, die Aufgaben bleiben unverändert, und die Synchronisierung läuft von selbst weiter, sobald die Verbindung wiederhergestellt ist.

Beim Trennen einer Verbindung werden das Token und das Webhook-Secret gelöscht. Aufgaben, die Einträge verfolgt haben, behalten den zuletzt abgerufenen Stand; sobald Sie dieselbe Verbindung erneut herstellen, wird die Synchronisierung fortgesetzt.

<span id="what-is-sent-out"></span>
### Was nach außen gesendet wird

Übertragen wird ausschließlich das, was Sie ausdrücklich absenden: Beim Erstellen eines Issues werden Titel, Beschreibung und die angehängten Dateien der Aufgabe gesendet. Ticket-Inhalte werden nicht an diese Plattformen übermittelt, und NocoSupport schreibt dort keine Kommentare. Wenn die Ticket-Recherche GitHub durchsucht, sendet sie ausschließlich die Suchbegriffe, die das Modell aus dem Ticket ableitet – und nur an die Repositories, die Sie zum Lesen freigegeben haben.

## Wenn ein Ticket auf eine Aufgabe wartet

NocoSupport kennt keinen eigenen Status „wartet intern“: Das Ticket bleibt im Status Open, während die Markierung in der Liste und der nächste Schritt in der Zusammenfassung Sie daran erinnern, worauf es wartet. Der Eintrag in der Zeitleiste und die Benachrichtigung informieren Sie, sobald Sie weitermachen können.
