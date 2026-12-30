---
title: "Rollen und Berechtigungen"
description: "Was die beiden Rollen von NocoSupport, Agent und Supervisor, dürfen, wie Sie Teammitgliedern Rollen zuweisen, wie sich Kundenportalkonten von Mitarbeiterkonten unterscheiden und wie Sie Konten deaktivieren oder löschen."
---

NocoSupport bringt zwei Geschäftsrollen mit: **Agent** bearbeitet Tickets und Kunden, während **Supervisor** zusätzlich die Einstellungen, die **Agent**-Seite und **Insights** verwalten kann. Neue Mitglieder erhalten nicht automatisch eine Rolle – eine Administratorin oder ein Administrator weist sie ausdrücklich zu.

## Die beiden Rollen

| Berechtigung | Agent | Supervisor |
| --- | --- | --- |
| Alle Tickets ansehen, anlegen und bearbeiten; antworten, Notizen schreiben, Tickets zusammenführen | ✓ | ✓ |
| Tickets an andere zuweisen | | ✓ |
| Tickets löschen (nur von Mitarbeitenden angelegte Tickets ohne Freigaben) | | ✓ |
| Firmen und Kontakte ansehen, anlegen und bearbeiten; Kontakten Zugang zum Kundenportal gewähren | ✓ | ✓ |
| Firmen und Kontakte löschen | | ✓ |
| Von einer Firma gebuchte Services einsehen | ✓ | ✓ |
| Von einer Firma gebuchte Services hinzufügen, ändern und löschen | | ✓ |
| Aufgaben erstellen; eigene oder selbst erstellte Aufgaben bearbeiten | ✓ | ✓ |
| Alle Aufgaben bearbeiten und löschen | | ✓ |
| Freigaben anfordern; eigene Entwürfe löschen | ✓ | ✓ |
| Alle Freigaben einsehen und entscheiden | | ✓ |
| Wartende E-Mails und Formularanfragen bearbeiten | ✓ | ✓ |
| Wissensdatenbank lesen und Änderungen vorschlagen | ✓ | ✓ |
| Wissensdatenbank bearbeiten und verwalten sowie **External documents** und das **Help center** verwalten | | ✓ |
| [**Insights**](insights.md), die [**Agent**-Seite](agents.md) sowie das Ausführen von Evaluierungen | | ✓ |
| [**System settings**](settings.md): Servicekatalog, Tags, Zuweisungsregeln, Verbindungen, **Ticket push** | | ✓ |
| [Ticketregeln](ticket-rules.md) | | ✓ |

Das Verknüpfen von Chatgruppen gehört zum Tagesgeschäft und kann der Rolle **Agent** gezielt allein erteilt werden, ohne ihr die Berechtigung zum Einrichten von Verbindungen zu geben.

<span id="assign-roles"></span>
## Rollen zuweisen

In NocoSupport gibt es keine Selbstregistrierung. Administratoren legen Konten unter **System settings › Users** an oder versenden Einladungen und weisen jeder Person die Rolle **Agent** oder **Supervisor** zu. Mitarbeiter- und Kundenkonten werden dort auf getrennten Tabs aufgelistet. Eine Person kann mehrere Rollen gleichzeitig haben; ihre Berechtigungen addieren sich.

Um die Berechtigungen einer Rolle zu ändern oder eine neue Rolle anzulegen, öffnen Sie **System settings › Roles & permissions**. Der Rolleneditor listet die Aktionen und Datenbereiche für jedes Geschäftsobjekt (Tickets, Firmen, Aufgaben usw.) sowie die Seiten auf, die jede Rolle öffnen darf.

> [!NOTE]
> Weisen Sie Geschäftsrollen nicht „allen angemeldeten Benutzern“ zu und erweitern Sie nicht die integrierte Basisrolle der Plattform. Das Abwählen einer Berechtigung in einer Rolle hebt dieselbe Berechtigung nicht auf, wenn sie über eine andere Rolle erteilt wird.

## Kundenkonten

Kundenkontakte melden sich am [Kundenportal](customer-portal.md) an. Ihr Team richtet deren Konten direkt am jeweiligen Kontakt ein; sie besitzen keinerlei Mitarbeiterberechtigungen. Kunden sehen ausschließlich ihre eigenen Tickets – sowie die Tickets ihrer Kolleginnen und Kollegen, sofern bei ihrer Firma **Share tickets** aktiviert ist. Ein Kundenkonto kann keine internen Teamseiten öffnen, und ein Mitarbeiterkonto sieht beim Öffnen des Portals lediglich den Hinweis „This page is for customers“.

Ein Kundenportalkonto lässt sich nicht löschen; Sie können lediglich **Portal sign-in** am Kontakt deaktivieren.

## Mitarbeiterkonten deaktivieren und löschen

Wenn eine Person das Team verlässt, deaktivieren Sie ihr Konto unter **System settings › Users**.

Um ein Konto zu löschen, wählen Sie **Delete** im Zeilenmenü. Das Löschen wird abgelehnt, solange der Person noch Vorgänge zugeordnet sind – etwa offene Tickets, unerledigte Aufgaben, Firmen, Kontakte oder ausstehende Freigaben. Übergeben Sie diese zuvor an jemand anderen.
