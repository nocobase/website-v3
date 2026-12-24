---
title: Ticket rules
description: Set when a ticket waiting on the customer is closed by itself, and for how long a finished ticket can be reopened.
---

Two things happen to tickets by themselves: one that waits on the customer too long is closed, and a finished one reopens when the customer replies soon enough. Set the number of days for both in **System settings › Ticket rules**. By default only supervisors can open it.

![The Ticket rules page, with the settings for waiting for the customer and for reopening](https://static-docs.nocobase.com/v3/apps/support/ticket-rules.webp)

## Waiting for the customer

When a ticket stays in Waiting on customer, NocoSupport first reminds its owner, then closes it:

| Setting | What it does | Range | Default |
| --- | --- | --- | --- |
| **Enabled** | Turns the reminder and the closing on or off together | | On |
| **Remind the owner after** | Notifies the ticket's owner (**Customer has not replied**) | 1 to 60 days | 3 days |
| **Close after** | Closes the ticket; must be more days than the reminder | 2 to 90 days | 7 days |

These are calendar days, counted from when the ticket starts waiting on the customer. Any status change restarts the count.

## Reopening

**Days after a ticket ends that it can be reopened** is 1 to 90 days, 7 by default. Within this period, a customer's reply to a resolved ticket reopens it.

After it, a new message no longer reopens the ticket. An email, for example, goes to [waiting mail](mail.md#waiting-mail), where a support agent adds it to the original ticket or creates a new one.

## When a change takes effect

A change applies only to tickets created after you save it. Existing tickets keep the numbers they were created with.
