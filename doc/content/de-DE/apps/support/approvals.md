---
title: "Freigaben"
description: "Bitten Sie einen Supervisor um Freigabe für Erstattungen, Rabatte, Serviceverlängerungen oder andere Ausnahmen, bevor Sie diese gegenüber Kundinnen und Kunden zusagen, und bearbeiten Sie an Sie gerichtete Freigabeanfragen."
---

Wenn Kundinnen oder Kunden etwas verlangen, das Sie nicht eigenständig entscheiden können – etwa eine Erstattung oder einen Rabatt –, beantragen Sie vorab eine Freigabe, bevor Sie eine Zusage machen. Ein Supervisor trifft die Entscheidung, und das Ergebnis wird direkt am Ticket festgehalten.

![Die Freigabeliste mit den Anfragen, die auf eine Entscheidung warten](https://static-docs.nocobase.com/v3/apps/support/approvals.webp)

## Freigabe beantragen

Klicken Sie im rechten Bereich des Tickets unter **Approvals** auf **New approval**. Alternativ können Sie eine Freigabe direkt auf der Seite **Approvals** anlegen und das zugehörige Ticket dort auswählen.

1. Wählen Sie den Gegenstand der Anfrage aus: **Refund**, **Discount**, **Service extension**, **Out-of-scope support** oder **Other**.
2. Beschreiben Sie, was Sie beantragen und warum. Fügen Sie bei Bedarf einen Betrag (**Amount**) sowie unterstützende Dateien hinzu.
3. Klicken Sie auf **Submit for approval** oder speichern Sie die Anfrage mit **Save draft**, um sie später einzureichen.

Eine freigebende Person wählen Sie nicht manuell aus: Alle Supervisoren werden benachrichtigt, und jeder von ihnen kann die Entscheidung treffen.

Solange eine Freigabe aussteht, lässt sie sich nicht mehr ändern – Sie können sie jedoch über **Withdraw** zurückziehen. Eine zurückgezogene Freigabe kann nicht erneut eingereicht werden; legen Sie bei Bedarf eine neue Anfrage an. Jede Freigabe gehört fest zu einem einzelnen Ticket, das nachträglich nicht geändert werden kann.

Der Agent beantragt niemals selbst eine Freigabe. Wenn Kundinnen oder Kunden eine Erstattung oder einen Rabatt verlangen, übergibt er das Ticket an ein Mitglied des Support-Teams.

## Freigaben bearbeiten

Die Zahl neben **Approvals** im Menü zeigt an, wie viele Anfragen auf Ihre Entscheidung warten. Die Seite bietet drei Ansichten: **Assigned to me**, **Created by me** und **All**. Standardmäßig können nur Supervisoren die Ansicht **All** öffnen.

Öffnen Sie eine Freigabe und wählen Sie eine Aktion:

- **Approve**: Ein Kommentar ist optional.
- **Reject**: Geben Sie eine Begründung an.
- **Return**: Beschreiben Sie, was geändert werden soll. Die antragstellende Person überarbeitet die Freigabe und reicht sie erneut ein.

Die antragstellende Person wird über die Entscheidung benachrichtigt, und auf der Zeitleiste des Tickets wird ein entsprechender Eintrag hinzugefügt.

> [!NOTE]
> Die Freigabe dokumentiert lediglich die Entscheidung. Sie löst weder eine Erstattung noch einen Rabatt aus: Die zuständige Person setzt die Maßnahme anschließend selbst um und antwortet der Kundin bzw. dem Kunden.

Sie können eine Freigabe in jeder Phase kommentieren. Kommentare unterstützen keine Dateianhänge; Dateien fügt die antragstellende Person beim Bearbeiten eines Entwurfs oder einer zurückgegebenen Freigabe hinzu.

## Status

| Status | Bedeutung |
| --- | --- |
| **Draft** | Noch nicht eingereicht. Nur die antragstellende Person kann den Entwurf sehen, bearbeiten oder löschen; Supervisoren und Administratoren können ihn nicht öffnen |
| **Pending** | Wartet auf die Entscheidung eines Supervisors |
| **Returned** | Zur Überarbeitung und erneuten Einreichung an die antragstellende Person zurückgegeben |
| **Approved**, **Rejected** | Entschieden |
| **Withdrawn** | Von der antragstellenden Person zurückgezogen |
| **Terminated** | Durch die Administration beendet |

Nur Entwürfe lassen sich löschen. Ein Ticket, zu dem eine Freigabe existiert – selbst im Status Entwurf –, kann nicht gelöscht werden.

## Wer freigeben darf

Jede Person mit der Rolle **Supervisor** ist freigabeberechtigt. Administratoren weisen diese Rolle unter **System settings › Users** zu; siehe [Rollen und Berechtigungen](roles-and-permissions.md#assign-roles). Solange niemand diese Rolle besitzt, können keine Freigaben eingereicht werden.

Auch ein Supervisor kann eine Freigabe beantragen. Die Anfrage geht an alle Supervisoren – einschließlich der antragstellenden Person selbst.

<span id="pause-approvals-and-resolve-stuck-ones"></span>
## Freigaben pausieren und blockierte Anfragen lösen

Beide Aktionen stehen Administratoren unter **System settings › Approvals** zur Verfügung:

- **Freigaben pausieren**: Deaktivieren Sie **Business approval** in der Liste der Abläufe. Es können keine neuen Freigaben mehr eingereicht werden, während bereits laufende Anfragen normal abgeschlossen werden.
- **Blockierte Freigaben lösen**: **Needs attention** zählt Anfragen, die nicht weiterlaufen können – etwa weil keine freigebende Person mehr vorhanden ist. Weisen Sie jemandem die Rolle **Supervisor** zu oder öffnen Sie die betroffene Anfrage unter **Items** und wählen Sie im Menü **Terminate**.
