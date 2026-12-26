---
title: "Kanäle und Gruppenzuordnung"
description: "Überblick über die Ticket-Kanäle in NocoSupport: die Gruppen auf der Seite Connections, wie Nachrichten aus jedem Kanal zu Tickets werden und Antworten zurückfließen sowie wie Sie Chat-Gruppen und Chats an Kundenfirmen binden."
---

Ihre Kundschaft erreicht Sie über die folgenden Kanäle. Jede Nachricht landet auf der Zeitleiste des Tickets, und jede Antwort geht auf demselben Weg zurück, über den die Anfrage eingegangen ist:

| Kanal | Wie Kundinnen und Kunden Anfragen einreichen | Details |
| --- | --- | --- |
| Customer portal | Im Portal anmelden, um Tickets zu erstellen und zu antworten | [Kundenportal](customer-portal.md) |
| E-Mail | Eine E-Mail an Ihr Support-Postfach senden | [E-Mail](mail.md) |
| Webformular | Anfrage über die öffentliche Formularseite absenden | [Webformular](web-form.md) |
| Slack, Discord, Microsoft Teams | Den Bot in einem gemeinsamen Kanal mit @ erwähnen | [Chat-Plattformen](chat-platforms.md) |
| Lark / Feishu | Ein neues Thema in einer Themengruppe starten oder den Bot in einer Chat-Gruppe mit @ erwähnen | [Chat-Plattformen](chat-platforms.md#lark--feishu) |
| WhatsApp | Eine Nachricht an Ihre Nummer senden | [Chat-Plattformen](chat-platforms.md#whatsapp) |
| WeChat customer service | Eine Nachricht über den WeChat-Kundenservice von WeCom senden | [Chat-Plattformen](chat-platforms.md#wechat-customer-service) |
| API | Das eigene System der Kundschaft ruft die API auf | [API-Zugang](api.md) |

Support-Mitarbeitende können Tickets außerdem manuell erfassen, etwa um ein Telefonat zu dokumentieren.

## Die Seite Connections

Alle Kanäle werden unter **System settings › Connections** eingerichtet. Die Seite ist nach Einsatzzweck gegliedert:

| Gruppe | Inhalt |
| --- | --- |
| **Ticket channels** | Kanäle, über die Kundinnen und Kunden Tickets einreichen können: Kundenportal, E-Mail, Webformular, alle Chat-Plattformen und API-Zugang |
| **Ticket push** | Bots, die neue und überfällige Tickets in die Gruppen Ihres Teams weiterleiten; siehe [Ticket push](ticket-push.md) |
| **Tasks** | GitHub, Linear, Jira und NocoBase Studio zum Erstellen oder Verfolgen externer Issues; siehe [Externe Issues verfolgen](tasks-and-approvals.md#follow-external-issues) |
| **Agent reading** | Quellen, auf die der Agent nur lesend zugreifen darf, etwa GitHub-Repositories |

Klicken Sie auf eine Karte, um die Seite der jeweiligen Verbindung zu öffnen: Oben befinden sich Status und Aktivierungsschalter, darunter die Tabs für die Verbindung selbst, die einzelnen Funktionen (wie Chats und Benachrichtigungen) sowie die bisherigen Ausführungen. Das Einrichten von Verbindungen erfordert Supervisor-Berechtigungen.

![Die Seite Connections mit Kundenportal, E-Mail, Webformular, allen Chat-Plattformen und API-Zugang](https://static-docs.nocobase.com/v3/apps/support/connections.webp)

## Kanäle in der Seitenleiste

Unter **Support › Channels** in der Seitenleiste erledigen Sie das Tagesgeschäft der einzelnen Kanäle:

- **Mail**: E-Mails, deren Absender das System nicht eindeutig zuordnen kann, warten hier auf eine Entscheidung des Support-Teams; siehe [E-Mail](mail.md#waiting-mail).
- **Web form**: Über das Formular eingegangene Anfragen warten hier auf die Bestätigung durch das Support-Team; siehe [Webformular](web-form.md).
- **Discord**, **Slack**, **Teams**, **WhatsApp**, **Feishu / Lark**, **WeChat**: die Gruppen und Chats der jeweiligen Plattform sowie Gruppen, die noch gebunden werden müssen. Eine Plattform erscheint erst, sobald sie verbunden ist oder bereits Gruppen vorhanden sind.

**Mail** und **Web form** werden ebenfalls nur angezeigt, wenn sie genutzt werden.

<span id="bind-groups-and-chats"></span>
## Gruppen und Chats binden

Eine Gruppe oder ein Chat auf einer Chat-Plattform muss zunächst an eine Firma **gebunden** werden, bevor Nachrichten daraus zu Tickets dieser Firma werden. Sobald der Bot einer neuen Gruppe hinzugefügt wird oder eine neue Kundin bzw. ein neuer Kunde schreibt, erscheint der Eintrag in der Plattformliste in der Seitenleiste mit dem Status **Not bound**, und berechtigte Personen werden benachrichtigt (**Group waits to be bound**).

Wählen Sie die Gruppe in der Liste aus und klicken Sie auf **Bind**:

1. Wählen Sie die Firma aus.
2. Wählen Sie optional einen **Default contact**.
3. Nach dem Speichern werden Nachrichten, die während der Wartezeit auf die Bindung eingegangen sind, in Tickets umgewandelt, und alle weiteren Nachrichten wie gewohnt verarbeitet.

Schreibt jemand zum ersten Mal in der Gruppe, sucht das System nach einem Kontakt mit diesem Namen bei der Firma und legt einen neuen Kontakt an, falls keiner vorhanden ist. Diese Zuordnungen lassen sich in den Kontaktdetails unter **Channels** anpassen; siehe [Firmen und Kontakte](customers.md#contacts).

Gruppen in der Liste haben den Status **Not bound**, **External** (an eine Kundenfirma gebunden) oder **Internal** (eigene Gruppen Ihres Teams). Über **Change binding**, **Unbind** oder **Remove** können Sie eine Zuordnung ändern, aufheben oder eine nicht mehr benötigte Gruppe entfernen.

Das Binden von Gruppen gehört zum Tagesgeschäft; die entsprechende Berechtigung lässt sich Support-Mitarbeitenden separat erteilen, ohne dass sie Verbindungen konfigurieren dürfen – siehe [Rollen und Berechtigungen](roles-and-permissions.md).

## Wohin Antworten gesendet werden

Jede Antwort geht über denselben Kanal zurück, über den das Ticket eingegangen ist: E-Mail-Antworten landen im ursprünglichen E-Mail-Verlauf, Chat-Antworten in der ursprünglichen Gruppe bzw. im ursprünglichen Chat, und Antworten auf Portal- oder API-Tickets erscheinen im Portal bzw. über die API. Bei zusammengeführten Tickets können Sie auswählen, über den Kanal welches Tickets die Antwort versendet wird; siehe [Tickets zusammenführen](ticket-page.md#merge-tickets).

Kann eine Antwort nicht zugestellt werden – etwa weil das Antwortfenster der Plattform abgelaufen ist, die Gruppe entfernt oder das Postfach deaktiviert wurde –, erklärt das Antwortfeld den Grund, und die antwortende Person wird benachrichtigt (**Reply not delivered**).

## Eingangsbestätigungen

Für neue Tickets kann automatisch eine Eingangsbestätigung versendet werden, die den Eingang bestätigt und die Ticketnummer nennt. Für E-Mail aktivieren Sie diese Option in den Einstellungen des Support-Postfachs, für das Webformular und jede Chat-Plattform in deren jeweiligen Einstellungen; siehe [Eingangsbestätigungen](settings.md#acknowledgements).
