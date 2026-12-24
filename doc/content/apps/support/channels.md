---
title: "Channels and group binding"
description: "An overview of NocoSupport's ticket channels: the groups on the Connections page, how each channel becomes tickets and how replies go back, and binding chat groups and chats to customer companies."
---

Customers can reach you through these channels. Every message lands on the ticket's timeline, and a reply goes back the way the message came:

| Channel | How customers submit | Details |
| --- | --- | --- |
| Customer portal | Sign in to the portal to submit and reply | [Customer portal](customer-portal.md) |
| Email | Send an email to your support mailbox | [Email](mail.md) |
| Web form | Submit on the public form page | [Web form](web-form.md) |
| Slack, Discord, Microsoft Teams | @mention the bot in a channel shared with you | [Chat platforms](chat-platforms.md) |
| Lark / Feishu | Start a new topic in a topic group, or @mention the bot in a chat group | [Chat platforms](chat-platforms.md#lark--feishu) |
| WhatsApp | Send a message to your number | [Chat platforms](chat-platforms.md#whatsapp) |
| WeChat customer service | Send a message through WeCom's WeChat customer service | [Chat platforms](chat-platforms.md#wechat-customer-service) |
| API | The customer's own system calls the API | [API access](api.md) |

Support agents can also enter tickets by hand, for example to record a phone call.

## The Connections page

Every channel is set up in **System settings › Connections**. The page is grouped by purpose:

| Group | What it holds |
| --- | --- |
| **Ticket channels** | Where customers can submit tickets from: the customer portal, email, the web form, each chat platform and API access |
| **Ticket push** | Bots that push new and overdue tickets to your team's groups; see [Ticket push](ticket-push.md) |
| **Tasks** | GitHub, Linear, Jira and NocoBase Studio, for creating or following external issues; see [Follow external issues](tasks-and-approvals.md#follow-external-issues) |
| **Agent reading** | Material the Agent may only read, such as GitHub repositories |

Click a card to open that connection's page: the status and the enable switch are at the top, and the tabs below are the connection itself, each of its features (such as chats and notifications), and its runs. Setting up connections needs supervisor permissions.

![The Connections page, listing the customer portal, email, the web form, each chat platform and API access](https://static-docs.nocobase.com/v3/apps/support/connections.webp)

## Channels in the sidebar

Under **Support › Channels** in the sidebar is the day-to-day work of the channels:

- **Mail**: emails the system cannot tell the sender of wait for a support agent; see [Email](mail.md#waiting-mail).
- **Web form**: requests submitted through the form wait for a support agent to confirm them; see [Web form](web-form.md).
- **Discord**, **Slack**, **Teams**, **WhatsApp**, **Feishu / Lark**, **WeChat**: each platform's groups and chats, and the groups waiting to be bound. A platform shows only once it is connected or already has groups.

Mail and Web form also show only when they are in use.

## Bind groups and chats

A group or chat on a chat platform must be **bound** to a company before its messages become that company's tickets. When the bot is added to a new group, or a new customer sends a message, it appears in the list for that platform in the sidebar, marked **Not bound**, and the people with permission are notified (**Group waits to be bound**).

Select the group in the list and click **Bind**:

1. Choose the company.
2. Optionally, choose a **Default contact**.
3. After you save, the messages received while the group waited to be bound become tickets, and later messages are handled as usual.

When someone speaks in the group for the first time, the system looks for a contact with that name at the company, and creates a new contact if none is found. You can change these matches in **Channels** in the contact's details; see [Companies and contacts](customers.md#contacts).

Groups in the list are **Not bound**, **External** (bound to a customer company) or **Internal** (your team's own groups). You can **Change binding**, **Unbind**, or **Remove** a group you no longer need.

Binding groups is day-to-day work, and the permission can be given to support agents on its own, without the permission to set up connections; see [Roles and permissions](roles-and-permissions.md).

## Where replies go

A reply goes back through the channel the ticket came from: email replies go back to the original email thread, chat replies to the original group or chat, and for portal and API tickets the reply shows in the portal and through the API. For a merged ticket, you can choose which ticket's channel the reply goes out through; see [Merge tickets](ticket-page.md#merge-tickets).

When a reply cannot be delivered, for example because the platform's reply window has passed, the group was removed or the mailbox was disabled, the reply box explains why and the person who replied is notified (**Reply not delivered**).

## Acknowledgements

A new ticket can get an automatic acknowledgement that tells the customer the ticket was received and gives its number. For email, turn it on in the support mailbox's settings; for the web form and each chat platform, in their own settings; see [Acknowledgements](settings.md#acknowledgements).
