---
title: "Ticket push"
description: Push NocoSupport's new tickets, tickets past their SLA and unclaimed tickets to your team's channels and groups on Slack, Discord or Lark / Feishu.
---

**Ticket push** posts the tickets that need your team's attention to your own chat channels, such as the on-call group. Unlike the [chat platform](chat-platforms.md) channels, pushed messages are for your team to see, not for customers.

## Events that are pushed

| Event | When it is pushed |
| --- | --- |
| **New ticket** | When a ticket is created |
| **SLA breached** | When a ticket that is not done breaches one of its targets |
| **Unassigned** | When a ticket that is not done still has no owner a set number of minutes after it was created; 5 to 1,440 minutes, 60 by default |

The pushed message carries the ticket's title and key details, and a button that opens the ticket.

![Ticket push rules, pushing SLA breached, new ticket and unassigned events to a Slack channel](/assets/apps/support/ticket-push.png)

## Prepare a bot

Pushes are sent by a bot; Discord, Lark / Feishu and Slack bots are supported. Connect the bot in the **Ticket push** group of **System settings › Business configuration › Connections**, and turn on its **Notifications** feature on the connection page (on by default). The same bot can serve both as a [ticket channel](chat-platforms.md) and for pushes.

The bot must first be invited into the channel or group to push to, and have permission to send messages.

## Set up push rules

Add rules in **System settings › Business configuration › Ticket push**:

1. Choose the **Event**; for Unassigned, also fill in the number of minutes.
2. Choose the bot, and the channel (Discord, Slack) or group (Lark / Feishu) it posts to.
3. Save.

Each rule can be enabled or disabled on its own, and you can send a test message to check that it arrives. There can be only one rule for the same event and the same channel. When a bot's connection is deleted, its rules are deleted with it.

By default, only supervisors can manage ticket push.
