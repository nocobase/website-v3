---
title: "Business configuration"
description: "NocoSupport's business configuration in System settings: the service catalog, tags, assignment rules, connections and ticket push, plus acknowledgements for new tickets and the rules for attachments."
---

NocoSupport's own settings are all under **System settings › Business configuration**, and by default only supervisors can change them:

| Page | What it holds |
| --- | --- |
| **Service catalog** | Each service's working hours and its targets for each priority; see [Services and SLA](services-and-sla.md) |
| **Tags** | Ticket categories; see below |
| **Assignment rules** | Who new tickets go to automatically; see below |
| **Connections** | The customer portal, email, the web form, chat platforms, API access, and the platforms used for tasks and for the Agent to read; see [Channels and group binding](channels.md) |
| **Ticket push** | Push new and overdue tickets to your team's groups; see [Ticket push](ticket-push.md) |

Other pages in System settings:

| Category | Pages |
| --- | --- |
| Workflows & automation | **Workflow management**: the ticket, task and approval workflows and their parameters; see [Workflows](workflows.md) |
| AI | **Models**, **Skills**, **Usage** and **Evaluations**; see [The Agent page](agents.md) and [Evaluations](evaluations.md) |
| Accounts & permissions | **Users**, **Roles & permissions**; see [Roles and permissions](roles-and-permissions.md) |
| Communications | **Notifications**: notification channels, notification types and delivery records; see [Inbox](inbox.md) |
| System | **Plugins** and **Database Explorer** (browse the data tables read-only) |

## Tags

Tags categorize tickets, and also express the request type, such as "Bug", "Question" or "Account issue". Each tag has a **Name**, a **Color** and a **Description**; it can be disabled, and you can drag tags to reorder them. The list shows how many tickets each tag has.

[Ticket triage](triage-and-grouping.md#ticket-triage) picks only from existing, enabled tags, so the clearer the names and descriptions of your tags, the better triage works. Tags are also used to filter the ticket list, as conditions in assignment rules, and in the breakdown in Insights.

## Assignment rules

When a new ticket has no owner, it is assigned automatically by the assignment rules. The rules apply only to tickets created without an owner, including tickets submitted in the customer portal.

Each rule has:

- **Conditions**: **Service**, **Tags** (has any of these tags), **Channel** and **Priority**, plus **Only at these times** (days of the week, from what time to what time, and a time zone; a "to" before "from" spans midnight, for example 22:00–08:00). Leave all conditions empty to match any ticket.
- **Assign to**: **One person**, **Take turns within a group**, or **Whoever has the fewest open tickets (pending and paused)**.

The system checks enabled rules in order, and the first rule that matches decides who gets the ticket. The people a rule picks must be enabled colleagues; anyone unsuitable is skipped, and when no one is suitable, the ticket is not assigned. Drag rules to change their order.

The **Auto-assignment** switch on the page turns auto-assignment off as a whole; tickets already assigned are not affected.

## Acknowledgements

Once a new ticket is created, the customer can get an automatic acknowledgement saying the ticket was received and giving its number. Acknowledgements are turned on in each channel's settings:

| Channel | Where to turn it on |
| --- | --- |
| Email | **Send an acknowledgement for new tickets** in the support mailbox's settings |
| Web form | **Acknowledgement** in the web form's settings |
| Chat platforms | **Send the new ticket confirmation** in each platform's settings |

The acknowledgement comes preset in 12 languages and is sent in the customer's language, with `{{number}}` replaced by the ticket number. You can change the text in any language; after changing one, click **Translate to other languages** to have the Agent translate it into the other 11 languages, then check and save (this needs the Agent to be on). Languages you have not changed are updated to the new version's text when NocoSupport is upgraded.

For how the customer's language is worked out, see [Translation](translation.md#the-language-of-acknowledgements).

## Attachments

Both customers and your team can upload attachments on tickets. The rules for attachments are fixed: each file is at most 20 MB, each record holds at most 10 files, and executable files such as programs and scripts cannot be uploaded. Files uploaded but not attached to any record are deleted automatically after 24 hours.

The **Attachments** tab in a company's details lists the attachments in that company's tickets.
