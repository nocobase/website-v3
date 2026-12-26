---
title: "Triage und ähnliche Tickets"
description: "Die Ticket-Triage von NocoSupport vergibt Tags und setzt die Priorität für neue Tickets; die Suche nach demselben Problem gruppiert Tickets mit derselben Ursache zur Bestätigung oder Korrektur durch Ihr Team."
---

Wenn ein neues Ticket eingeht, führt der Agent drei Schritte nacheinander aus: **Ticket triage**, **Find the same problem** und die [Ticket-Untersuchung](investigation.md). Die ersten beiden Schritte versehen das Ticket unmittelbar nach dem Eingang mit Tags, Priorität und ähnlichen Tickets, damit Support-Mitarbeitende beim Öffnen nicht erst bei null anfangen müssen.

<span id="ticket-triage"></span>
## Ticket-Triage

Die Ticket-Triage liest Titel und Inhalt des Tickets, wählt passende Tags aus den unter **System settings › Tags** vorhandenen Tags aus und legt die Priorität fest. Mit der Priorität werden automatisch auch die zugehörigen SLA-Ziele übernommen.

- Triage-Ergebnisse werden direkt wirksam. Auf der Zeitleiste erscheint ein Eintrag, der mit „Ticket triage“ beginnt und die Begründung angibt.
- Die Triage überschreibt keine Tags oder Prioritäten, die ein Mitglied des Support-Teams manuell geändert hat; ein manuell geänderter Wert wird für dieses Ticket auch nicht erneut vorgeschlagen.
- Wenn die Kundin oder der Kunde bereits eine Auswirkung angegeben hat, kann die Triage die Priorität nur erhöhen, niemals herabsetzen.
- Schreibt die Kundin oder der Kunde erneut, prüft die Triage die noch nicht manuell bestätigten Felder unter Berücksichtigung der neuen Angaben noch einmal.

Die Triage verwendet ausschließlich vorhandene Tags und legt niemals neue an. Für bessere Triage-Ergebnisse pflegen Sie klar abgegrenzte Tags und beschreiben Ihre Produkte sowie Editionen im Feld **Background** auf der [Agent-Seite](agents.md#basics).

<span id="find-the-same-problem"></span>
## Dasselbe Problem finden

Im Anschluss an die Triage durchsucht der Agent die Tickets der letzten 30 Tage nach weiteren Tickets, die dasselbe Problem melden:

- **Eindeutige Treffer** werden direkt gruppiert. Jedes Ticket der Gruppe erscheint im rechten Bereich der übrigen Tickets unter **Similar tickets** mit dem Hinweis **The tickets that report it**.
- **Unsichere Treffer** werden als **Possibly related** aufgeführt, damit jemand aus dem Team sie prüfen und bestätigen kann.

Jede Gruppe besitzt eine Beschreibung der gemeinsamen Symptome ihrer Tickets; ändert sich die Zusammensetzung der Gruppe, wird die Beschreibung automatisch neu verfasst.

Im Bereich **Similar tickets** eines Tickets können Support-Mitarbeitende:

- ein Ticket als **Not the same problem** markieren oder das aktuelle Ticket aus der Gruppe herausnehmen;
- bei potenziell verwandten Tickets (**Possibly related**) entweder **Same problem** oder **Not the same problem** bestätigen;
- über **Look again** eine erneute Suche starten.

Menschliche Entscheidungen merkt sich das System: Ein Ticket, das als nicht dasselbe Problem markiert wurde, wird derselben Gruppe nicht erneut zugeordnet.

Gruppen sind für alle sichtbar, die Zugriff auf die jeweiligen Tickets haben; jede Person sieht jedoch nur die Tickets, die sie einsehen darf. Auch **Top issues** unter [Insights](insights.md#top-issues) werden auf Basis dieser Gruppen gezählt.

![Ähnliche Tickets im rechten Bereich eines Tickets mit einem potenziell verwandten Ticket samt Begründung](https://static-docs.nocobase.com/v3/apps/support/similar.webp)

## Akzeptanz

Auf der Agent-Seite zeigen die Karten für **Ticket triage** und **Find the same problem in other tickets** ihre jeweilige Akzeptanz an: wie viele Änderungen die Triage vorgenommen hat und wie viele davon korrigiert wurden sowie wie oft Tickets gruppiert und wie viele Zuordnungen als nicht dasselbe Problem markiert wurden. Fallen die Werte niedrig aus, prüfen Sie Ihre Tags und die Hintergrundinformationen oder testen Sie das Verhalten anhand realer Fälle unter [Evaluations](evaluations.md).
