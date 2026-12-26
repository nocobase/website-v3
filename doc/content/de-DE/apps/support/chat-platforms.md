---
title: "Chat-Plattformen"
description: "Verbinden Sie Slack, Discord, Microsoft Teams, Lark / Feishu, WhatsApp und WeChat customer service mit NocoSupport: Kundinnen und Kunden stellen ihre Fragen in den gewohnten Gruppen und Chats, Ihr Support-Team antwortet im Ticket, und für jede Plattform gelten eigene Antwortregeln."
---

Viele Geschäftskunden sind es gewohnt, sich in einer gemeinsamen Chat-Gruppe an Sie zu wenden. Sobald eine Chat-Plattform verbunden ist, schreiben Kundinnen und Kunden wie gewohnt in ihrer Gruppe oder ihrem Chat: Ihre Nachrichten werden zu Tickets, Ihr Support-Team antwortet direkt im Ticket, und die Antwort landet wieder in der ursprünglichen Gruppe bzw. im ursprünglichen Chat.

## Plattform verbinden

Wählen Sie in der Gruppe **Ticket channels** unter **System settings › Connections** eine Plattform aus, folgen Sie den Schritten auf der Seite zum Erstellen einer App oder eines Bots auf der jeweiligen Plattform, tragen Sie anschließend die Zugangsdaten ein und speichern Sie. Jede Plattform benötigt unterschiedliche Zugangsdaten:

| Plattform | Erforderliche Angaben |
| --- | --- |
| **Slack** | Bot-Token und App-Level-Token |
| **Discord** | Bot-Token sowie die Rollen-IDs Ihres Teams |
| **Microsoft Teams** | App-ID, Tenant und Client Secret |
| **Lark / Feishu** | App-ID, App Secret und Edition (Feishu oder Lark) |
| **WhatsApp** | Phone Number ID, Access Token, App Secret sowie die WhatsApp-Business-Account-ID zum Abrufen von Nachrichtenvorlagen |
| **WeChat customer service** (über WeCom) | Corp ID, App Secret, Callback-Token usw. |

Die Zugangsdaten werden mit den [Verschlüsselungsschlüsseln](deploy-from-source.md#configure-before-going-live) verschlüsselt gespeichert. Die Verbindungsseite zeigt den aktuellen Verbindungsstatus (nicht verbunden, Verbindung wird hergestellt, verbunden oder Verbindung fehlgeschlagen) sowie die letzten Ausführungen. Bei Plattformen, die eine Callback-Adresse verlangen, zeigt die Seite direkt die Adresse an, die Sie auf der Plattform hinterlegen müssen.

Nach dem Verbinden erscheint die Plattform in der Seitenleiste unter **Support › Channels**. Eine neue Gruppe oder Kundin bzw. ein neuer Kunde muss zuerst [an eine Firma gebunden](channels.md#bind-groups-and-chats) werden, bevor eingehende Nachrichten zu Tickets werden.

## Wie Kundinnen und Kunden Anfragen stellen

| Plattform | So wird ein Ticket erstellt |
| --- | --- |
| **Slack**, **Discord** | Den Bot in einem an eine Firma gebundenen Kanal mit @ erwähnen |
| **Microsoft Teams** | Den Bot in einem an eine Firma gebundenen Kanal mit @ erwähnen; unterstützt werden ausschließlich Kanäle |
| **Lark / Feishu** | In einer Themengruppe erzeugt jedes neue Thema ein Ticket; in einer Chat-Gruppe den Bot mit @ erwähnen |
| **WhatsApp** | Die Kundschaft schreibt direkt an Ihre Nummer; weitere Nachrichten setzen dasselbe Ticket fort |
| **WeChat customer service** | Die Kundschaft sendet eine Nachricht über den WeChat-Kundenservice |

Schreibt jemand in einer Gruppe, sucht das System nach einem Kontakt mit diesem Namen bei der Firma und legt einen neuen Kontakt an, falls keiner gefunden wird. Das Ticket wird unter der Person erfasst, die tatsächlich gefragt hat.

![Die Gruppenliste von Lark / Feishu mit der jeweils zugeordneten Firma und den zugehörigen Tickets sowie einer Gruppe, die noch auf ihre Bindung wartet](https://static-docs.nocobase.com/v3/apps/support/channels-feishu.webp)

## Antwortbeschränkungen

Einige Plattformen beschränken, wann ein Unternehmen antworten darf. Das Antwortfeld zeigt an, ob noch geantwortet werden kann und wie viele Nachrichten noch zulässig sind, und nennt den Grund, wenn eine Antwort nicht zugestellt werden kann.

<span id="whatsapp"></span>
### WhatsApp

Innerhalb von 24 Stunden nach der letzten Kundennachricht können Sie frei antworten. Nach Ablauf der 24 Stunden wird **Reply** im Antwortfeld durch **Send a template** ersetzt, und Sie können ausschließlich Nachrichtenvorlagen der Kategorie `UTILITY` senden, die im Meta-Dashboard freigegeben wurden. Vorlagen werden stündlich synchronisiert; in den WhatsApp-Einstellungen können Sie die Synchronisierung auch sofort über **Sync now** auslösen. Meta berechnet Gebühren nach Vorlagenkategorie.

Eine Meta-App besitzt nur eine einzige Callback-Adresse – teilen Sie dieselbe App daher nicht mit einem anderen System (wie NocoCRM).

<span id="wechat-customer-service"></span>
### WeChat customer service

48 Stunden nach der letzten Kundennachricht ist keine Antwort mehr möglich; außerdem können höchstens 5 Antworten gesendet werden, bevor die Kundschaft erneut schreibt.

<span id="lark--feishu"></span>
### Lark / Feishu

Nur Antworten über Lark / Feishu können Anhänge übertragen. Enthält eine Antwort auf einer anderen Plattform Anhänge, die nicht gesendet werden können, wird unterhalb der Antwort ein entsprechender Hinweis angefügt.

## Eingangsbestätigungen

Die Einstellungen jeder Chat-Plattform enthalten **Preset replies**: feste Nachrichten, die der Bot zu bestimmten Anlässen an die Kundschaft sendet. Jede Vorlage liegt in 12 Sprachen vor und wird in der jeweiligen Kundensprache gesendet – oder auf Englisch, wenn sich die Sprache nicht erkennen lässt:

| Nachricht | Zeitpunkt des Versands |
| --- | --- |
| **New ticket confirmation** | Wird bei aktiviertem **Send the new ticket confirmation** versendet, sobald ein neues Ticket entsteht; `{{number}}` wird durch die Ticketnummer ersetzt |
| **Not yet recognised** | Wird an Personen gesendet, die zum ersten Mal schreiben und noch keiner Firma zugeordnet sind |
| **Attachments not sent** | Wird unter einer Antwort angefügt, wenn deren Anhänge nicht übertragen werden können |

## Verbindung trennen

Beim Trennen werden die gespeicherten Zugangsdaten gelöscht; Kundendaten und bestehende Tickets bleiben erhalten. Während die Verbindung getrennt ist, gehen keine Kundennachrichten ein und es können keine Ticket-Antworten versendet werden. Für eine erneute Verbindung müssen die Zugangsdaten wieder eingegeben werden.

Wurde eine Gruppe aufgelöst, entfernen Sie sie über **Remove** aus der Gruppenliste in der Seitenleiste: Wartende Nachrichten und noch nicht gesendete Antworten werden verworfen, während die Tickets samt ihrer Zeitleiste erhalten bleiben.
