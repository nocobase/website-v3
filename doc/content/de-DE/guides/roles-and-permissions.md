---
title: Rollen und Berechtigungen
metaDescription: Melden Sie sich nacheinander mit allen drei Konten an und prüfen Sie das Verhalten gegen die Berechtigungsmatrix des Design-Dokuments – damit Mitarbeiter nur eigene Daten sehen, Schaltflächen der Rolle folgen und auch die API unbefugte Aufrufe ablehnt.
deprecated: true
---

In diesem Kapitel prüfen Sie jeden Punkt anhand der Berechtigungsmatrix in Abschnitt 6 des [Design-Dokuments](https://github.com/nocobase/docs-examples-v3/blob/main/apps/itam-lite/docs/design.md), indem Sie die Konten wechseln und gefundene Lücken vom Agenten beheben lassen.

## 1. Mit jedem Konto prüfen

Melden Sie sich nacheinander als Alice (Employee), Ben (IT support) und Cathy (Asset manager) an und vergleichen Sie die Ergebnisse mit dieser Tabelle:

| Prüfpunkt | Erwartet | Tatsächlich |
| --- | --- | --- |
| **Device requests** von Alice | Nur die eigenen Anträge von Alice | Alice sieht die Anträge aller Benutzer |
| **Devices** von Alice | Nur die Alice zugewiesenen Geräte | Alice sieht alle Geräte |
| Ben öffnet einen Antrag mit Status „Pending approval“ | Kein **Approve** und kein **Reject** | **Approve** wird angezeigt; beim Klick erscheint die Meldung, dass Ben keine Berechtigung hat |
| Cathy öffnet einen Antrag mit Status „Ready to issue“ | Kein **Issue** | **Issue** wird angezeigt; beim Klick erscheint die Meldung, dass Cathy keine Berechtigung hat |
| Der Systemadministrator öffnet die Rolle Employee in **Permission management** | Jede Geschäftsoperation samt Datenbereich | Nur Seitenzugriff |

![Der IT-Support sieht die Schaltfläche Approve und wird beim Klick abgewiesen](https://static-docs.nocobase.com/20261030-itam-lite-roles-it-support-approve-denied.webp)

Wenn Ben auf **Approve** klickt, wird die Aktion abgewiesen – die serverseitige Berechtigungsprüfung greift also bereits korrekt.

## 2. Änderungen anfordern

```prompt
Korrigiere die Berechtigungen gemäß der Berechtigungsmatrix in docs/design.md:
1. Mitarbeiter dürfen nur ihre eigenen Anträge sehen und zurückziehen sowie im Verzeichnis nur die ihnen zugewiesenen Geräte einsehen.
2. Die Antragsdetails zeigen nur die Aktionen an, die die aktuelle Rolle ausführen darf.
3. Jede Aktion und jeder Datenbereich für Geräte und Geräteanträge muss in Permission management konfigurierbar sein.
```

Wie der Agent das Problem behoben hat:

| Problem | Lösung |
| --- | --- |
| Mitarbeiter sehen alles | Ein neuer Seed beschränkt für die Rolle Employee das Ansehen und Zurückziehen auf „Von mir eingereichte Anträge“ und die Geräte auf „Mir zugewiesene Geräte“; er ändert die Rolle nur, solange sie noch ihren Ausgangszustand hat |
| Schaltflächen folgen nicht der Rolle | Die API für Antragsdetails liefert zurück, welche Aktionen die aktuelle Rolle ausführen darf, und die Oberfläche blendet nur Schaltflächen ein, die sowohl Workflow als auch Rolle erlauben |
| Geschäftsoperationen fehlen in Permission management | Registriert die beiden Gruppen von Geschäftsoperationen sowie die Einstellungen der Workflow-Verwaltung im Berechtigungseditor |
| Unbefugte API-Aufrufe | Neue Berechtigungstests, die die API direkt mit den drei regulären Konten aufrufen und alle obigen Abnahmepunkte abdecken |

Der Agent spielt den Seed über `pnpm nocobase db apply` in die aktive Datenbank ein.

## 3. Erneut prüfen

Alice sieht jetzt nur noch die drei selbst eingereichten Anträge und die beiden ihr zugewiesenen Geräte; öffnet Ben einen Antrag mit ausstehender Freigabe, erscheint lediglich der Hinweis, dass für diesen Antrag aktuell keine Aktion von ihm erforderlich ist. Sendet Alice eine Genehmigungsanfrage direkt an die API ohne die Oberfläche, wird diese weiterhin abgelehnt.

![Mitarbeiter sehen nur ihre eigenen Anträge](https://static-docs.nocobase.com/20261030-itam-lite-roles-employee-own-requests.webp)

Bearbeitet der Systemadministrator unter **System settings › Permission management** die Rolle Employee, listet **Business operations** nun jede Operation samt Datenbereich auf – und beide lassen sich ab sofort dort anpassen.

![Geschäftsoperationen und Datenbereiche einer Rolle](https://static-docs.nocobase.com/20261030-itam-lite-roles-business-operations.webp)

Wie Berechtigungen deklariert, geprüft und verifiziert werden, lesen Sie unter [Authentifizierung, Berechtigungen und Datenbereiche](../core/developing-apps/authentication-and-permissions.md); Informationen zur Verwaltungsseite bietet [Berechtigungsverwaltung](../core/using-plugins/authorization/permissions.md).

**Fertig, wenn**: das, was jedes der drei Konten sehen und tun kann, der Berechtigungsmatrix entspricht; in den Berechtigungstests jeder unbefugte API-Aufruf eines regulären Kontos abgewiesen wird; **Permission management** alle Geschäftsoperationen und Datenbereiche anzeigt und anpassbar macht.
