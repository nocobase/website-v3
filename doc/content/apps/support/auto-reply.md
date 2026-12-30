---
title: "Auto-reply"
description: NocoSupport's auto-reply answers the questions the knowledge base can answer when a customer writes, and hands the rest to your team. It runs on trial first, and can send directly only once the share of replies used as they were meets the bar.
---

**Automatic reply** faces the customer: when a customer sends a message, the Agent decides whether it can answer directly. If it can, it prepares a reply; if not, it hands the ticket to a support agent and says why. It has three levels:

| Level | What it does |
| --- | --- |
| **Off** | The default. No automatic replies |
| **On trial** | Only drafts replies, which a support agent confirms before they are sent |
| **Send directly** | Replies to the customer directly. It can be turned on only after meeting the bar on trial |

Choose the level on the **Automatic reply** card on the [Agent page](agents.md#capabilities).

## What it answers

Auto-reply handles only these:

- answers backed by material;
- pleasantries, such as a customer saying thank you;
- asking the customer for missing information, once per ticket.

Everything else goes to a support agent, for example when the customer asks for a person, the customer is unhappy, the matter involves fees, contracts or security, it is not a support question, the customer keeps asking the same thing, the knowledge base cannot answer, or an approval is needed. When it hands over to a person, it writes the reason on the ticket and notifies the owner (**Agent hands over**).

Auto-reply reads only the **Help center** (while the help center is open) and [external documents](knowledge.md#external-documents). It does not read internal articles or the background on the Agent page, so everything it writes to customers comes from public material.

Once a support agent has replied on a ticket in person, that ticket gets no more automatic replies; the same applies once the customer asks for a person.

## On trial

On trial, the reply the Agent prepares appears on the ticket as an **Automatic reply · On trial** card. A support agent can use and send it, edit it and send it, or reject it, as with [reply drafts](summary-and-drafts.md#draft-a-reply). The card also says whether, if sending directly were on, this reply would have been sent automatically, or left for a person for a reason such as having no backing material or the customer having been asked once already.

![A reply prepared by auto-reply on trial above the reply box, with the help center article it refers to](https://static-docs.nocobase.com/v3/apps/support/reply-draft.webp)

## Turn on sending directly

Sending directly must meet the bar first. The **Sending directly** column shows where things stand:

- **Replies decided**: how many recent trial replies a support agent has used or changed; by default it looks at least at 30;
- **Sent as drafted**: the share of those sent as they were; by default at least 90%.

You can adjust both numbers: 20 to 500 replies, and 70% to 100%. Only once the bar is met can you choose **Send directly**.

Once it is on, each reply is checked again before it is sent, and when the bar is no longer met it falls back to on trial automatically. Replies with no backing material, or that would ask the customer a second time, are left for a person even when sending directly is on.

**Sender name** is the name that replies sent directly show on the ticket timeline; by default it shows "Agent".

## After it is sent

Replies sent directly appear on the ticket timeline. When a support agent thinks a reply is wrong, they can choose **Mark as wrong** in that message's actions, and it counts in the sending-directly figures.

The **without problems** rate on the Automatic reply card counts how many of the replies sent directly were not marked as wrong, along with how many were sent, marked as wrong and handed over to a person.
