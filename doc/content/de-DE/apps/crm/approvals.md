---
title: "Freigaben"
description: "Beantragen Sie Freigaben für Rabatte, Zahlungsbedingungen und andere Sonderkonditionen an einem Deal und bearbeiten Sie die bei Ihnen eingegangenen Freigabeanfragen."
---

Wenn ein Kunde etwas außerhalb Ihrer Standards verlangt – etwa einen höheren Rabatt oder längere Zahlungsziele –, beantragen Sie eine Freigabe, bevor Sie eine Zusage machen. Die freigebende Person entscheidet mithilfe einer Prüfung, die die KI vorbereitet.

![Der Reiter To approve in der Freigabeliste](https://static-docs.nocobase.com/v3/apps/crm/approvals.webp)

## Eine Freigabe beantragen

Wählen Sie auf dem Reiter **Approvals** des Deals oder über **New approval** auf der Seite **Approvals** aus, wofür Sie eine Freigabe benötigen, und beschreiben Sie die gewünschten Konditionen sowie den Grund auf Kundenseite. Nur die für einen Deal zuständige Person kann dafür eine Freigabe beantragen. Sie können die Anfrage zunächst über **Save draft** als Entwurf speichern und erst einreichen, wenn alles bereit ist.

Eine freigebende Person wählen Sie nicht manuell aus: Die Anfrage geht an alle Sales Manager, und jede Person in dieser Rolle kann entscheiden.

Der Agent für die [Deal-Nachverfolgung](opportunity-follow-up.md#opportunity-card) listet ebenfalls auf, welche Freigaben für einen Deal erforderlich sind; mit **Accept and submit** reichen Sie sie direkt ein.

Einmal eingereicht, lässt sich eine Anfrage nicht mehr bearbeiten, sondern nur noch zurückziehen; nach dem Zurückziehen können Sie sie ändern und erneut einreichen. Eine bereits freigegebene oder abgelehnte Anfrage kann nicht erneut eingereicht werden – legen Sie für einen neuen Antrag eine neue Anfrage an.

## Anfragen bearbeiten

Die Anzahl der Anfragen, die auf Ihre Entscheidung warten, erscheint im Menü neben **Approvals**. Die Seite verfügt über vier Reiter:

| Reiter | Inhalt |
| --- | --- |
| **All** | Alle Freigaben, die für Sie sichtbar sind |
| **My requests** | Die von Ihnen erstellten Anfragen und Entwürfe |
| **To approve** | Anfragen, die auf Ihre Entscheidung warten |
| **Decided by me** | Anfragen, über die Sie entschieden haben |

Die letzten beiden Reiter werden nur freigebenden Personen angezeigt.

Öffnen Sie eine Anfrage und wählen Sie **Approve** oder **Reject**. Beim Freigeben ist ein Kommentar optional; beim Ablehnen begründen Sie Ihre Entscheidung, damit die antragstellende Person weiß, was angepasst werden muss. Die Entscheidung ist endgültig, und die antragstellende Person wird benachrichtigt. Der **Approval review Agent** (siehe [Freigabeprüfung](approval-review.md)) schlägt direkt an der Anfrage eine Entscheidung vor und entwirft einen Kommentar – Sie können diesen unverändert übernehmen oder eigenständig entscheiden.

<span id="who-can-approve"></span>
## Wer freigeben darf

Jede Person mit der Rolle **Sales manager** ist freigabeberechtigt. Die Administration weist diese Rolle unter **System settings › Users** zu; siehe [Rollen und Berechtigungen](roles-and-permissions.md#add-members-and-assign-roles). Solange niemand diese Rolle hat, können keine Anfragen eingereicht werden.

Über eine eigene Anfrage eines Sales Managers entscheiden die übrigen Sales Manager; nur wenn es keinen anderen Sales Manager gibt, entscheidet die Person selbst.

Unter **System settings › Approvals** kann die Administration die Deal-Freigabe deaktivieren oder eine hängengebliebene Anfrage entsperren. Nach dem Deaktivieren können keine neuen Anfragen mehr eingereicht werden; bereits laufende Anfragen werden weiterhin abgeschlossen.

## Freigabekriterien

Was eine Freigabe erfordert, ist in einem Skill festgelegt. Der integrierte Skill bringt Beispielkriterien mit: Rabatte über 10 %, andere Zahlungsbedingungen als Vollzahlung innerhalb von 30 Tagen, vom Standard abweichende Vertragsbedingungen sowie Zusagen zu Go-live-Terminen oder individuellen Funktionen. Passen Sie diese Regeln an die Richtlinien Ihres Unternehmens an; siehe [Freigabekriterien](approval-review.md#approval-standards).
