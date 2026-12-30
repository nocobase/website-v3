---
title: "Tickets and statuses"
description: NocoSupport's ticket views, filters and sorting, the five ticket statuses and how tickets move between them, and priority, channel and auto-assignment.
---

Tickets are the center of NocoSupport: a question a customer sends from any channel becomes a ticket, and everything after it, the messages, notes, tasks and approvals, hangs on that ticket. To work on a ticket, see [Working on a ticket](ticket-page.md).

![The ticket list with a ticket open on the right, its timeline showing triage changes, an investigation note and the summary](https://static-docs.nocobase.com/v3/apps/support/tickets.webp)

## Ticket views

There are two ticket lists under the **Support** group in the sidebar:

- **My tickets**: tickets you own or take part in. The **My role** column shows **Owner** or **Participant**. You can switch between **Not done**, **Done** and **All**.
- **All tickets**: expands to **Unassigned** and **Awaiting reply**; **Breached** and **At risk** under **SLA risk**; and **Open**, **Waiting on customer**, **Postponed**, **Resolved** and **Closed** under **Status** (collapsed by default). The view switcher above the list also offers **Not done**, **My tickets** and **All tickets**.

**Tags** at the bottom of the sidebar lists tickets by tag, and is collapsed by default.

You can search the list by keyword, and filter it by **Status**, **Priority**, **Owner**, **Company**, **Service**, **Tags**, **Channel** and **Created**. The sort options are **Needs attention first**, **Recently updated**, **Newest first**, **Highest priority first** and **SLA due soonest**.

Each row shows the ticket's number, title, customer, SLA and owner. Tickets where the customer is waiting for your reply are marked **Awaiting reply**, and tickets with an unfinished linked task or approval are marked too. The SLA shows only the largest unit of time, such as "9 days overdue".

> [!NOTE]
> When you search by number, the ticket with exactly that number comes first. You can also search tickets directly from any page by pressing ⌘K (Ctrl+K on Windows).

## Statuses

A ticket has five fixed statuses:

| Status | Meaning | What the customer sees in the portal |
| --- | --- | --- |
| **Open** | It is the support team's turn | In progress |
| **Waiting on customer** | Waiting for the customer to reply or provide information; it goes back to Open as soon as the customer replies | Waiting for you |
| **Postponed** | Set aside for now; it goes back to Open by itself at the **Postpone until** time | In progress |
| **Resolved** | The problem is solved; a customer reply within the reopening period reopens it | Resolved |
| **Closed** | The ticket is finished and does not reopen | Closed |

To postpone a ticket, choose the **Postpone until** time. You can add a **Reason** that only your team sees.

Statuses change mainly through these actions:

- When you reply, choose **Reply & Waiting on customer**, **Reply & resolve** or **Reply & close** to reply and change the status in one step.
- When the customer replies while the ticket is waiting on them, the ticket goes back to Open by itself.
- The customer clicks **Mark as resolved** in the portal.
- When a resolved ticket gets a customer reply within the reopening period, it reopens by itself.
- When a ticket waits on the customer too long, the system first reminds the owner, then closes it by itself.

The reopening period and the days before the reminder and before automatic closing are set in [Ticket rules](ticket-rules.md). They are 7, 3 and 7 days by default.

## Priority

Priority is **Urgent**, **High**, **Normal** or **Low**, and is Normal by default. The priority decides which of the service's targets the ticket's SLA uses; see [Services and SLA](services-and-sla.md).

When customers submit a ticket in the portal (or create one through the API), they can choose an **Impact**: **Only me**, **Some of my colleagues**, **Our business has stopped** or **Not sure**. The system sets the initial priority from the mapping in **Priority by impact**. By default, Only me and Not sure map to Normal, Some of my colleagues to High, and Our business has stopped to Urgent. [Ticket triage](triage-and-grouping.md) may raise the priority afterwards, but never lowers it below the priority the customer's chosen impact maps to.

## Channel

Each ticket records its **Channel**: **Entered by staff**, **Customer portal**, **Email**, **Web form**, **Discord**, **Slack**, **Microsoft Teams**, **WhatsApp**, **Lark / Feishu**, **WeChat** or **API**. Replies go back through the channel the ticket came from; see [Channels and group binding](channels.md).

Only tickets entered by staff that have no approvals can be deleted, and by default only supervisors can delete them. When other tickets are no longer needed, set them to Closed.

## Owner and participants

- **Owner**: the person responsible for the ticket. When a ticket has no owner, any support agent can click **Claim** on it. Supervisors can assign tickets to others.
- **Participants**: people who work on the ticket together. When you reply or write a note on a ticket someone else owns, you become a participant automatically; you can also add or remove participants by hand. Someone who becomes the owner is removed from the participants.

Support agents can work on every ticket, not only the ones they own.

## Auto-assignment

A ticket created without an owner is assigned automatically by **System settings › Assignment rules**: enabled rules are checked in order, and the first rule that matches decides who gets it.

- **Conditions**: service, tag, channel, priority, and the time when the rule applies (days of the week and hours, which can span midnight).
- **Method**: one person, taking turns within a group, or whoever has the fewest open tickets.

The **Auto-assignment** switch on the page turns auto-assignment off as a whole; it is on by default. See [Business configuration](settings.md#assignment-rules).
