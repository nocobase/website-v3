---
title: Lead follow-up
description: The Lead follow-up agent reviews leads and suggests the next step. It also proposes how to merge duplicate leads.
---

The Lead follow-up agent reads everything on a lead: its fields, tasks, comments, emails, WhatsApp messages and related records. Then it suggests the next step. It never changes anything on its own. The suggestion appears as a card in the lead's timeline and waits in the owner's [To decide](inbox.md) page.

![A Lead follow-up card waiting for a decision in a lead's timeline](https://static-docs.nocobase.com/v3/apps/crm/lead-detail.webp)

## When it runs

| Trigger | Description |
| --- | --- |
| **A lead is created** | Created through a form, AI capture or the Sales Expert. Imports and demo data do not trigger it. |
| **The daily check** | New leads not contacted in time, stalled leads, and nurturing leads due for review |
| **A task is completed** | A task on the lead is completed |
| **The customer writes** | The customer's email is synced to the lead's timeline, or 30 minutes pass after the customer's last WhatsApp message |
| **The company changes** | Someone changes the lead's company name or website |
| **Leads are merged** | Duplicate leads have been merged |

The days come from [Time limits](settings.md#time-limits). Leads in the [lead pool](leads.md#the-lead-pool) are not followed up until someone claims them. To start a follow-up yourself, click **Run Lead follow-up** at the top of the lead. For the switches and the daily check's rules, see [Managing the agents](agents.md#automatic-triggers).

## Lead card

| Part | Content |
| --- | --- |
| Verdict | **Follow up**, **Nurture**, **Convert** or **Invalid** |
| **Grade** | Grade A, B or C. The grade stays the same unless a new fact changes it. |
| **Why** and **Reasons** | What the verdict is based on |
| **Edition** | The edition to recommend, based on your [business guidance](agents.md#business-guidance) |
| **Next step** | A task or an email: what to do, **To prepare**, **To ask**, and an **Email draft** when the next step is an email |
| **Since last time** | What has changed since the last follow-up |
| Trigger | Why this run started, for example no contact in 7 days |

Before following up, the Lead follow-up agent may use its model to look the company up on the web: who it is, what has changed lately, and whether it uses your products. It never looks up individuals. For the models that can search, see [Web search](agents.md#web-search). The card shows **Looked the company up on the web**; expand it to read the results and their sources. In **Found on the web** and **Suggested field updates**, tick the values you want written in.

For the general way to handle a card, see [Handle suggestions](agents.md#handle-suggestions). In addition:

- When the next step is an email, you can edit the draft and send it from your mailbox, or send it yourself. Nothing is sent until you click **Send email**.
- Accepting a conversion opens the conversion dialog; see [Leads](leads.md#convert-a-lead).

## Merge duplicate leads

When you merge duplicate leads, the Lead follow-up agent proposes the merge; see [Duplicate leads and merging](leads.md#duplicate-leads-and-merging). Creating a lead from pasted text is done by the [Form capture](form-capture.md#new-lead) agent.

## Adjust the follow-up

- Change how long before a lead counts as "stalled" or "due" in [Time limits](settings.md#time-limits).
- Write what you sell and at what price in the [business guidance](agents.md#business-guidance).
- The method itself is in the `lead-follow-up` skill; see [Skills](agents.md#skills).
