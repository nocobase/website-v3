---
title: "Rollen und Berechtigungen"
description: "Die integrierten Rollen in NocoCRM, was jede Rolle sehen und tun darf und wie Administratoren Rollen zuweisen und anpassen."
---

Was eine Person in NocoCRM sehen und tun darf, hängt von ihren Rollen ab. Eine Person kann mehrere Rollen gleichzeitig haben; deren Berechtigungen addieren sich.

## Integrierte Rollen

| Rolle | Datensätze | Vertriebsfunktionen |
| --- | --- | --- |
| **Salesperson** | Sieht alle Datensätze, erstellt Datensätze und bearbeitet eigene Datensätze. Kann nur eigene Freigabe-Entwürfe und zurückgezogene Anträge löschen. | **Send WhatsApp messages** |
| **Sales manager** | Sieht und bearbeitet alle Datensätze. Löscht selbst erstellte Datensätze. | **Assign records to others**, **Decide approvals**, **Export records**, **Send WhatsApp messages** |
| **System administrator** | Alles, einschließlich sämtlicher Einstellungen. | Alle |

**Datensätze** umfasst das Anzeigen, Erstellen, Bearbeiten und Löschen von Leads, Deals, Firmen, Kontakten, Aufgaben und Freigaben; **Vertriebsfunktionen** (**Sales capabilities**) sind Berechtigungen, die getrennt von den Datensatzrechten vergeben werden.

Beide Vertriebsrollen können sämtliche CRM-Seiten sowie E-Mail und WhatsApp öffnen, nicht jedoch die **System settings**. Eine Person ohne Vertriebsrolle kann sich zwar anmelden, sieht aber keine CRM-Daten.

Unabhängig von der Rolle werden die Analysen von **Approval review** nur den zuständigen Freigebenden angezeigt und die Ergebnisse von **Task preparation** nur der verantwortlichen Person sowie den Teilnehmenden der jeweiligen Aufgabe.

<span id="add-members-and-assign-roles"></span>
## Mitglieder hinzufügen und Rollen zuweisen

1. Öffnen Sie **System settings › Users** und wählen Sie **New user**, oder klicken Sie auf **Invite users**, um einen 7 Tage gültigen Einladungslink zu versenden.
2. Wählen Sie im Benutzerformular die gewünschten Rollen für die Person aus.

Eine Selbstregistrierung ist nicht möglich. Personen, die noch CRM-Datensätze besitzen, erstellt haben oder freigeben müssen, lassen sich nicht löschen – deaktivieren Sie stattdessen deren Konto.

![Die Seite Users mit dem Demo-Team und den zugewiesenen Rollen](https://static-docs.nocobase.com/v3/apps/crm/users.webp)

## Berechtigungen einer Rolle anpassen

Öffnen Sie **System settings › Roles & permissions** und wählen Sie eine Rolle aus. Unter **Page access** legen Sie fest, welche Seiten geöffnet werden dürfen. Unter **Business operations** bestimmen Sie, was die Rolle mit **Leads**, **Opportunities**, **Companies**, **Contacts**, **Tasks** und **Approvals** tun darf: **View**, **Create**, **Edit** und **Delete**. Dabei lassen sich **View**, **Edit** und **Delete** jeweils auf **All Records**, **Records I Own** oder **Records I Created** beschränken. Ebenfalls dort finden Sie unter **Sales capabilities** die vier oben aufgeführten Vertriebsfunktionen.

Änderungen werden sofort wirksam.

![Die Seite Roles & permissions mit ausgewählter Rolle Salesperson](https://static-docs.nocobase.com/v3/apps/crm/roles.webp)

Über **Permission check** sehen Sie, was eine bestimmte Person tun darf und warum.

Die Vertriebsrollen werden nur einmalig bei der Installation von NocoCRM angelegt. Sie können sie anpassen oder löschen; eine gelöschte Rolle wird nicht automatisch neu erstellt.

## Verantwortliche und Freigebende

- Verantwortliche Person eines neuen Datensatzes ist zunächst die Person, die ihn erstellt hat. Um eine andere Person als verantwortlich zuzuweisen, benötigen Sie die Berechtigung **Assign records to others**, und die ausgewählte Person muss ein aktiviertes Vertriebsmitglied sein.
- Alle Personen mit der Rolle **Sales manager** sind freigabeberechtigt, und jede einzelne davon kann entscheiden; siehe [Wer darf freigeben](approvals.md#who-can-approve). Administratoren ohne die Rolle **Sales manager** werden nicht zur Freigabe aufgefordert.
