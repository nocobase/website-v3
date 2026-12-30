---
title: "Ticket push"
description: "Leiten Sie neue Tickets, Tickets mit verletztem SLA und noch nicht zugewiesene Tickets aus NocoSupport automatisch in die Kanäle und Gruppen Ihres Teams auf Slack, Discord oder Lark / Feishu weiter."
---

**Ticket push** sendet Tickets, die Aufmerksamkeit Ihres Teams erfordern, direkt in Ihre internen Chat-Kanäle – zum Beispiel in den Bereitschaftskanal. Anders als die Kanäle der [Chat-Plattformen](chat-platforms.md) sind diese Push-Nachrichten ausschließlich für Ihr Team bestimmt, nicht für die Kundschaft.

## Weitergeleitete Ereignisse

| Ereignis | Zeitpunkt der Weiterleitung |
| --- | --- |
| **New ticket** | Sobald ein neues Ticket erstellt wird |
| **SLA breached** | Sobald ein noch offenes Ticket eines seiner SLA-Ziele überschreitet |
| **Unassigned** | Sobald ein noch offenes Ticket nach einer festgelegten Anzahl von Minuten seit Erstellung noch keine zuständige Person hat (5 bis 1.440 Minuten, standardmäßig 60) |

Die Push-Nachricht enthält den Tickettitel, die wichtigsten Eckdaten sowie eine Schaltfläche zum direkten Öffnen des Tickets.

![Ticket-Push-Regeln, die SLA-Verletzungen, neue Tickets und nicht zugewiesene Tickets an einen Slack-Kanal senden](https://static-docs.nocobase.com/v3/apps/support/ticket-push.webp)

## Bot vorbereiten

Der Versand erfolgt über einen Bot; unterstützt werden Bots für Discord, Lark / Feishu und Slack. Verbinden Sie den Bot in der Gruppe **Ticket push** unter **System settings › Connections** und aktivieren Sie auf der Verbindungsseite die Funktion **Notifications** (standardmäßig aktiviert). Derselbe Bot kann sowohl als [Ticket-Kanal](chat-platforms.md) als auch für Benachrichtigungen dienen.

Der Bot muss zuvor in den Zielkanal bzw. die Zielgruppe eingeladen werden und die Berechtigung zum Senden von Nachrichten besitzen.

## Push-Regeln einrichten

Legen Sie Regeln unter **System settings › Ticket push** an:

1. Wählen Sie das **Event** aus; geben Sie bei **Unassigned** zusätzlich die Minutenanzahl an.
2. Wählen Sie den Bot sowie den Kanal (Discord, Slack) bzw. die Gruppe (Lark / Feishu) aus, in den gepostet werden soll.
3. Speichern Sie die Regel.

Jede Regel lässt sich einzeln aktivieren oder deaktivieren, und Sie können eine Testnachricht senden, um die Zustellung zu prüfen. Für dieselbe Kombination aus Ereignis und Kanal darf es jeweils nur eine Regel geben. Wird die Verbindung eines Bots gelöscht, werden auch seine zugehörigen Regeln entfernt.

Standardmäßig dürfen nur Supervisoren **Ticket push** verwalten.
