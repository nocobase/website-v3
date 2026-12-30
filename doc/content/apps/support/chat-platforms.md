---
title: "Chat platforms"
description: "Connect Slack, Discord, Microsoft Teams, Lark / Feishu, WhatsApp and WeChat customer service to NocoSupport: customers ask in their usual groups and chats, support agents reply on the ticket, and each platform has its own reply limits."
---

Many business customers are used to reaching you in a shared chat group. Once you connect a chat platform, customers keep asking in the group or chat as before, their messages become tickets, support agents reply on the ticket, and the reply goes back to the original group or chat.

## Connect a platform

In the **Ticket channels** group of **System settings › Connections**, choose a platform, follow the steps on the page to create an app or bot on the platform, then fill in its credentials and save. Each platform needs different credentials:

| Platform | What you fill in |
| --- | --- |
| **Slack** | A bot token and an app-level token |
| **Discord** | A bot token, and the role IDs of your staff |
| **Microsoft Teams** | The app ID, the tenant and a client secret |
| **Lark / Feishu** | The App ID and App Secret, and the edition (Feishu or Lark) |
| **WhatsApp** | The phone number ID, an access token, the App Secret, and the WhatsApp Business account ID used to read message templates |
| **WeChat customer service** (through WeCom) | The corp ID, the app's secret, and the callback token and so on |

Credentials are stored encrypted with the [encryption keys](deploy-from-source.md#configure-before-going-live). The connection page shows the connection status (not connected, connecting, connected or connection failed) and the latest runs. For platforms that need a callback address, the page gives the address to enter on the platform.

Once connected, the platform appears under **Support › Channels** in the sidebar. A new group or customer must first be [bound to a company](channels.md#bind-groups-and-chats) before its messages become tickets.

## How customers ask

| Platform | How to start a ticket |
| --- | --- |
| **Slack**, **Discord** | @mention the bot in a channel bound to a company |
| **Microsoft Teams** | @mention the bot in a channel bound to a company; only channels are supported |
| **Lark / Feishu** | In a topic group, each new topic is a ticket; in a chat group, @mention the bot |
| **WhatsApp** | The customer messages your number directly; further messages continue the same ticket |
| **WeChat customer service** | The customer sends a message through WeChat customer service |

When someone speaks in a group, the system looks for a contact with that name at the company, and creates a new contact if none is found. The ticket is recorded under the person who actually asked.

![The Lark / Feishu group list, showing the company each group is bound to and its tickets, with one group waiting to be bound](https://static-docs.nocobase.com/v3/apps/support/channels-feishu.webp)

## Reply limits

Some platforms limit when a business can reply. The reply box shows whether you can still reply and how many messages you can still send, and explains why when a reply cannot be delivered.

### WhatsApp

You can reply freely within 24 hours of the customer's last message. After 24 hours, **Reply** in the reply box is replaced by **Send a template**, and you can send only UTILITY message templates approved in Meta's dashboard. Templates sync every hour, and you can also click **Sync now** in the WhatsApp settings. Meta charges by template category.

A Meta app has only one callback address, so do not share one app with another system (such as NocoCRM).

### WeChat customer service

You cannot reply 48 hours after the customer's last message, and you can send at most 5 replies before the customer writes again.

### Lark / Feishu

Only Lark / Feishu replies can carry attachments. When a reply on another platform has attachments that cannot be sent, a note is added under the reply.

## Acknowledgements

Each chat platform's settings have **Preset replies**: fixed messages the bot sends customers at certain times. Each one has versions in 12 languages and is sent in the customer's language, or in English when the language cannot be told:

| Message | When it is sent |
| --- | --- |
| **New ticket confirmation** | When **Send the new ticket confirmation** is on, sent when a new ticket is created, with `{{number}}` replaced by the ticket number |
| **Not yet recognised** | Sent to someone who writes for the first time and is not yet bound to a company |
| **Attachments not sent** | Added under a reply when its attachments cannot be sent |

## Disconnect

Disconnecting deletes the stored credentials; customers and existing tickets are kept. While disconnected, customer messages are not received and ticket replies cannot be sent, and you need to enter the credentials again to reconnect.

When a group has been disbanded, **Remove** it from the group list in the sidebar: waiting messages and replies not yet sent are discarded, and the tickets and their timelines are kept.
