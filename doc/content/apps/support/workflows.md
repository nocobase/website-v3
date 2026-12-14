---
title: "Workflows"
description: "NocoSupport's Workflow management: the diagrams of the ticket handling, task and approval workflows, their adjustable parameters (the reopening period, the reminder and automatic closing for tickets waiting on the customer, and approvers), and their executions."
---

How tickets, tasks and approvals move between statuses is decided by workflows. See them in **System settings › Workflows & automation › Workflow management**: the list shows how many times each workflow has run and when it last ran. Open a workflow to see its diagram, parameters and executions.

![The ticket handling workflow's diagram and executions](/assets/apps/support/workflows.png)

## The three workflows

| Workflow | Description | Adjustable parameters |
| --- | --- | --- |
| **Ticket handling** | How a ticket moves from open and paused to done, and the period after it is done during which it can reopen | Reopening, Waiting for the customer |
| **Task handling** | How a task moves from not done to done, and reopens | None |
| **Approval process** | How an approval moves from draft and pending to approved, rejected or withdrawn | Approvers |

The diagram marks which status changes the customer triggers (such as a customer reply or the customer confirming it is resolved) and which the system makes by itself (such as a time arriving, or a number of days without a reply). A person can change a ticket to any status; changing it to Postponed requires choosing a time. Click a line in the diagram to open the matching parameters.

## Ticket handling parameters

**Reopening**

- **Days after a ticket ends that it can be reopened**: 1 to 90 days, 7 by default. Within this period, a customer reply to a resolved ticket reopens it. After the period, new customer messages no longer reopen the ticket; an email, for example, goes to waiting mail, where a support agent decides whether to add it to the original ticket or create a new one. Once saved, it applies at once to every done ticket.

**Waiting for the customer**

When a ticket stays waiting on the customer too long:

- **Enabled**: on by default.
- **Remind the owner after**: how many days before the ticket's owner is reminded (**Customer has not replied**), 1 to 60 days, 3 by default.
- **Close after**: how many days before the ticket is closed automatically, 2 to 90 days, 7 by default. It must be more than the days before the reminder.

Days are calendar days, counted from when the ticket starts waiting on the customer; a status change in between restarts the count.

## Approval process parameters

**Approvers**: for each approval matter (refund, discount, service extension, out-of-scope support, other), choose people or roles:

- When there is one, they approve directly;
- When there are several, the requester chooses among them;
- When none is set, the requester chooses the approver.

A new installation has supervisors approve by default. Changes apply only to approvals created afterwards.

## Executions

The bottom of a workflow's page lists the records it has handled, which you can filter by status. Open a record to go through each of its transitions step by step: from what status to what status, who triggered it, and the parameter values in use at the time.

Viewing workflows and changing their parameters needs supervisor permissions by default.
