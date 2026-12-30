---
title: "Working on a ticket"
description: On a NocoSupport ticket page, read the timeline, reply to the customer, write internal notes, see the summary and similar tickets, and merge tickets.
---

When you open a ticket, the ticket list is on the left, the timeline and reply box are in the middle, and the ticket's properties and related items are on the right. In a narrow window the right pane is collapsed; click **Details** in the top bar to open it.

![A ticket: the timeline and summary in the middle, and the properties, customer, similar tickets and SLA on the right](https://static-docs.nocobase.com/v3/apps/support/ticket-page.webp)

## Timeline

The timeline lists everything that happened on the ticket in order: the customer's messages, your team's replies, internal notes and activity (such as a status change, a new owner or a linked task). Choose **Only messages with the customer** to show only the customer's messages and the replies. You can copy a link to any message and send it to a colleague to take them straight to it.

Only your team sees internal notes. Only the author can edit or delete a note, and a deleted note leaves a line on the timeline.

When a customer writes in another language, click the translate icon next to the message to translate it into your language. The original stays as it is; see [Translation](translation.md).

## Summary

When [ticket summary](summary-and-drafts.md#ticket-summary) is on, the ticket's summary shows at the bottom of the timeline, above the reply box: what the customer wants and who the ticket is waiting on, with a last sentence that starts with "Next:" and names the one thing to do next. The summary is regenerated when the timeline changes, and you can also click **Regenerate summary**.

## Replies and notes

The reply box has two modes:

- **Reply**: the customer sees it. It goes back through the channel the ticket came from, for example the original email thread or chat group.
- **Internal note**: only your team sees it. Use it to record what you checked, or to ask a colleague for help.

The send button can just **Reply**, or **Reply & Waiting on customer**, **Reply & resolve** or **Reply & close** to reply and change the status in one step.

Next to the reply box are two AI entries:

- **Draft a reply**: the Agent writes a draft from the knowledge base, internal notes and the investigation's findings. You can **Use and send** it, **Edit** it and then send it, or **Reject** it; see [Draft a reply](summary-and-drafts.md#draft-a-reply).
- **Ticket assistant**: ask the Agent questions about this ticket, and have it look things up, write notes or draft tasks; see [Ticket assistant](ticket-assistant.md).

When a customer writes in another language, the reply box can translate what you write into the customer's language. Check the translation before you send.

Some channels limit sending. For example, after the 24-hour window WhatsApp allows only template messages, and WeChat customer service allows no replies 48 hours after the customer's last message. When a reply cannot be delivered, the reply box explains why, and you can write a note instead or reach the customer another way; see [Chat platforms](chat-platforms.md).

## Right pane

| Section | What it shows |
| --- | --- |
| Properties | Status, priority, tags, owner, participants, service, SLA, and any tickets merged into this one |
| Customer | The company, the contact and the service this ticket uses. Click **Choose service** to use another service; when the service has expired, the SLA still follows it |
| Similar tickets | **The tickets that report it** and **Possibly related** tickets found by [Find the same problem](triage-and-grouping.md#find-the-same-problem) |
| Tasks | Linked tasks and external issues: create a task, link an existing task, or add an item on GitHub, Linear, Jira or NocoBase Studio **From an integration**; see [Tasks and external issues](tasks-and-approvals.md) |
| Approvals | The approvals on this ticket. You can create a **New approval**, for example for a refund or a service extension; see [Approvals](approvals.md) |

The SLA shows how much time is left or how long it is overdue, and whether the first response, next response and resolution were each met; see [Services and SLA](services-and-sla.md).

## Merge tickets

When the same customer opens two tickets for the same matter, you can merge one into the other: choose **Merge ticket** in the ticket's actions menu, then choose the target ticket. Both tickets must belong to the same company and the same contact.

After the merge:

- The merged ticket is closed automatically and becomes read-only; you can only add notes to it. Its earlier messages stay on it.
- Emails or group messages the customer later sends on the original ticket go to the target ticket.
- When you reply on the target ticket, the reply goes by default to the channel where the customer last wrote. You can choose which ticket's channel it goes out through in **Send to**.
- When the customer sends a message to the merged ticket from the portal or through the API, it is refused, and they are told which ticket it was merged into.

By default, both support agents and supervisors can merge tickets.

## Similar tickets

[Find the same problem](triage-and-grouping.md#find-the-same-problem) groups tickets that report the same problem, and each ticket in a group appears under **Similar tickets** in the right pane of the others. Find the cause once, and you can reply to every affected customer.

If a ticket was grouped wrongly, you can mark it **Not the same problem**, or take this ticket out of the group. For **Possibly related** tickets, you can confirm whether they are the same problem. The top issues in [Insights](insights.md) are counted by these groups too.
